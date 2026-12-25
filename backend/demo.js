import { Router } from 'express';
import { q, tx, check } from './db.js';
import { limit, token, hash } from './auth.js';
import { kinds, transient } from './repository.js';
import { resources } from './resources.js';
import { seed } from '../shared/simulation.js';
import { analyze } from './investigation.js';

export const demo = Router();
demo.use(limit(100, 60000, 'demo'), async (req, res, next) => {
  const now = Date.now(),
    prior = req.headers.cookie
      ?.split('; ')
      .find((c) => c.startsWith('sim='))
      ?.slice(4);
  let key = hash(prior || '');
  let [row] = await q(
    'select payload from simulations where digest=$1 and expires>$2',
    key,
    now,
  );
  if (!row || req.path === '/reset') {
    const raw = token();
    row = { payload: await seed(kinds, analyze) };
    await tx(async (sql) => {
      await sql(
        'delete from simulations where expires<=$1 or digest=$2',
        now,
        key,
      );
      key = hash(raw);
      await sql(
        'insert into simulations values($1,$2,$3)',
        key,
        now + 1800000,
        JSON.stringify(row.payload),
      );
      await sql(
        'delete from simulations where digest in (select digest from simulations order by expires desc offset 64)',
      );
    });
    res.cookie('sim', raw, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/demo',
      maxAge: 1800000,
    });
  }
  req.repo = {
    state: async () => row.payload,
    write: (fn) =>
      tx(async (sql) => {
        const [latest] = await sql(
          'select payload from simulations where digest=$1 and expires>$2 for update',
          key,
          Date.now(),
        );
        check(latest, 409, 'Simulation expired. Reload to reset.');
        const repo = transient(latest.payload),
          value = await repo.write(fn);
        const payload = JSON.stringify(await repo.state());
        check(
          Buffer.byteLength(payload) < 512000,
          429,
          'Simulation full. Reset to continue.',
        );
        await sql(
          'update simulations set payload=$2 where digest=$1',
          key,
          payload,
        );
        return value;
      }),
  };
  req.user = { id: 'demo' };
  req.demo = true;
  req.space = { memory: true };
  next();
});
demo.post('/reset', (_, res) => res.json({ ok: true }));
demo.use(resources);

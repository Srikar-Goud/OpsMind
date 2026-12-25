import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, copyFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
test('Private API rejects anonymous access and persists the investigation lifecycle', async (t) => {
  const tmp = await mkdtemp(path.resolve('test-results-'));
  const base = 'http://127.0.0.1:19187/api/';
  let child;
  async function stop() {
    if (child && child.exitCode === null) {
      child.kill();
      await once(child, 'exit');
    }
  }
  t.after(async () => {
    await stop();
    await rm(tmp, { force: true, recursive: true });
  });
  for (const name of ['index', 'store', 'memory', 'ai', 'seed'])
    await copyFile('server/' + name + '.js', tmp + '/' + name + '.js');
  // Replace only Clerk's identity provider in this temporary test process.
  await writeFile(
    tmp + '/identity.mjs',
    `import {registerHooks} from 'node:module';
 registerHooks({resolve(name,context,next){if(name==='@clerk/express')return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent("export const clerkMiddleware=()=> (req,res,next)=>next();export const getAuth=req=>({userId:req.headers.authorization?.slice(7)})")};return next(name,context)}})`,
  );
  async function start(fake) {
    child = spawn(
      process.execPath,
      [...(fake ? ['--import', './identity.mjs'] : []), 'index.js'],
      {
        cwd: tmp,
        env: {
          PORT: '19187',
          ...(fake
            ? {
                VITE_CLERK_PUBLISHABLE_KEY: 'test',
                CLERK_SECRET_KEY: 'test',
                CLERK_USER_IDS: 'trusted',
              }
            : {}),
        },
        stdio: ['ignore', 'pipe', 'inherit'],
      },
    );
    await once(child.stdout, 'data', { signal: AbortSignal.timeout(30000) });
  }
  const call = (route, data, who = 'trusted') =>
    fetch(base + route, {
      method: data ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + who,
        'Content-Type': 'application/json',
      },
      body: data ? JSON.stringify(data) : undefined,
    });
  await start(false);
  assert.equal((await call('health')).status, 503);
  await stop();
  await start(true);
  assert.equal((await fetch(base + 'incidents')).status, 401);
  assert.equal((await call('incidents', null, 'other')).status, 403);
  assert.equal(
    (
      await fetch(base + 'health', {
        headers: { Origin: 'https://invalid.example' },
      })
    ).status,
    403,
  );
  const incident = {
    id: 'TEST-51',
    severity: 'P1',
    service: 'payments-api',
    description: 'Payment requests returned 502 after deployment',
    logs: 'connection acquisition timeout',
  };
  assert.equal((await call('incidents', incident)).status, 201);
  assert.equal((await call('incidents', incident)).status, 409);
  const result = await (await call('incidents/TEST-51/investigate', {})).json();
  assert.equal(
    result.investigation.suggestions[0].evidence[0].incidentId,
    'INC-001',
  );
  assert.equal(
    (
      await call('incidents/TEST-51/resolve', {
        rootCause: 'capacity',
        resolution: 'verified change',
        outcome: 'stable',
        lesson: 'check pool',
      })
    ).status,
    200,
  );
  await stop();
  await start(true);
  const saved = (await (await call('incidents')).json())[0];
  assert.equal(saved.status, 'resolved');
  assert.equal(saved.investigationResult.runId, result.investigation.runId);
  assert.equal((await call('memory/sync', {})).status, 400);
});

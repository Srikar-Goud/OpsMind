import { library } from '../shared/library.js';
import { Router } from 'express';
import { z } from 'zod';
import { q } from './db.js';
export const learning = Router();
learning.get('/', async (req, res) =>
  res.json(
    await q(
      'select lesson,saved,completed,note,viewed from learning where uid=$1',
      req.user.id,
    ),
  ),
);
learning.post('/', async (req, res) => {
  const { lesson, saved, completed, note, view } = z
    .object({
      lesson: z.enum(library.map((c) => c.id)),
      saved: z.boolean().optional(),
      completed: z.boolean().optional(),
      note: z.string().max(3000).optional(),
      view: z.literal(true).optional(),
    })
    .strict()
    .parse(req.body);
  const [row] = await q(
    `insert into learning(uid,lesson,saved,completed,note,viewed)
values($1,$2,coalesce($3,false),coalesce($4,false),coalesce($5,''),coalesce($6::bigint,0))
on conflict(uid,lesson) do update set saved=coalesce($3,learning.saved),completed=coalesce($4,learning.completed),note=coalesce($5,learning.note),viewed=coalesce($6,learning.viewed)
returning lesson,saved,completed,note,viewed`,
    req.user.id,
    lesson,
    saved,
    completed,
    note,
    view ? Date.now() : null,
  );
  res.json(row);
});

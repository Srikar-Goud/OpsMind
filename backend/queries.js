import { Router } from 'express';
import { z } from 'zod';
import { q, check } from './db.js';
export const reports = Router();
const search = z.object({
  page: z.coerce.number().int().min(0).max(100000).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  term: z.string().trim().max(160).default(''),
  service: z.string().max(160).default(''),
  owner: z.string().max(160).default(''),
  status: z.string().max(24).default(''),
  severity: z.string().max(3).default(''),
  sort: z.enum(['Oldest', 'Newest', 'Severity']).default('Newest'),
  days: z.coerce.number().int().min(0).max(3650).default(0),
});
reports.get('/incidents', async (req, res) => {
  const filters = search.parse(req.query),
    { page, limit, sort, term, days } = filters;
  let order = {
    Oldest: 'created asc,id',
    Newest: 'created desc,id',
    Severity: "data->>'severity',created desc,id",
  }[sort];
  const params = [req.space.id, days ? Date.now() - days * 86400000 : 0];
  let where = "wid=$1 and kind='incident' and created >=$2";
  for (const field of ['status', 'severity', 'owner', 'service'])
    if (filters[field])
      where += " and data->>'" + field + "'=$" + params.push(filters[field]);
  if (term) {
    const key = '$' + params.push(term);
    const vector = "to_tsvector('simple',data)";
    const query = "plainto_tsquery('simple'," + key + ')';
    const exact = "strpos(lower(id||' '||data::text),lower(" + key + '))>0';
    where += ' and (' + exact + ' or ' + vector + ' @@ ' + query + ')';
    if (sort === 'Newest')
      order =
        '(' +
        exact +
        ') desc,ts_rank(' +
        vector +
        ',' +
        query +
        ') desc,' +
        order;
  }
  const rows = await q(
    'select id,data,created,count(*) over() as total from records where ' +
      where +
      ' order by ' +
      order +
      ' limit $' +
      params.push(limit) +
      ' offset $' +
      params.push(limit * page),
    ...params,
  );
  res.json({
    page,
    total: Number(
      rows[0]?.total ??
        (page
          ? (
              await q(
                'select count(*) n from records where ' + where,
                ...params.slice(0, -2),
              )
            )[0].n
          : 0),
    ),
    items: rows.map((r) => ({
      ...r.data,
      id: r.id,
      created: Number(r.created),
    })),
  });
});
reports.get('/analytics', async (req, res) => {
  const { days } = search.parse(req.query);
  const [result] = await q(
    `with cases as (
 select created,data->>'service' service,data->>'status' status,data->>'severity' severity,
 data->>'rootCause' cause,(data->>'acknowledgedAt')::bigint ack,(data->>'resolvedAt')::bigint resolved
 from records where wid=$1 and kind='incident' and created>=$2
 ), groups as (
 select k,label,count(*) n from cases cross join lateral (values
 ('services',service),('severity',severity),('causes',case when status='resolved' then cause end),
 ('trend',to_char(to_timestamp(created/1000) at time zone 'UTC','YYYY-MM-DD')),
 ('resolutions',case when status='resolved' then to_char(to_timestamp(resolved/1000) at time zone 'UTC','YYYY-MM-DD') end)) as g(k,label)
 where label is not null group by k,label
 )
 select count(*)::int total,count(*) filter(where status!='resolved')::int active,
 count(*) filter(where status!='resolved' and severity='P1')::int critical,
 count(*) filter(where status='resolved')::int resolved,
 round(avg(ack-created)/60000)::int mtta,round(avg(resolved-created) filter(where status='resolved')/60000)::int mttr,
 (select json_agg(groups) from groups) as categories from cases`,
    req.space.id,
    days ? Date.now() - days * 86400000 : 0,
  );
  res.json(result);
});
reports.post('/read', async (req, res) => {
  const ids = z.array(z.string().max(100)).min(1).max(100).parse(req.body.ids);
  await q(
    "insert into notification_reads(wid,uid,event) select wid,$2,id from records where wid=$1 and kind='event' and id=any($3::text[]) on conflict do nothing",
    req.space.id,
    req.user.id,
    ids,
  );
  res.json({ ok: true });
});
reports.get('/export', async (req, res) => {
  check(req.space.role === 'owner', 403);
  const rows = await q(
    "select kind,id,created,data from records where wid=$1 and kind!='delivery' order by created,id",
    req.space.id,
  );
  res
    .attachment('opsmind-workspace.json')
    .json({ version: 1, workspace: req.space.name, records: rows });
});

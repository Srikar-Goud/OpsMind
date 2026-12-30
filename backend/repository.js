import { q, tx, add, check, uid } from './db.js';
export const kinds = [
  'incident',
  'run',
  'service',
  'runbook',
  'event',
  'decision',
  'version',
  'completion',
  'delivery',
];
export function repository(wid) {
  return {
    async state(focus) {
      const result = {};
      for (const k of kinds) {
        const rows = await q(
          'select id,data,created from records where wid=$1 and kind=$2 order by created desc,id limit 501',
          wid,
          k,
        );
        if (rows.length > 500) result.limited = true;
        result[k] = rows
          .slice(0, 500)
          .map((r) => ({ ...r.data, id: r.id, created: Number(r.created) }));
      }
      if (focus) {
        const related = await q(
          "select kind,id,data,created from records where wid=$1 and ((kind='incident' and id=$2) or (kind in ('event','run','decision','completion') and data->>'incidentId'=$2)) order by created desc,id",
          wid,
          focus,
        );
        for (const k of [
          'incident',
          'event',
          'run',
          'decision',
          'completion',
        ]) {
          const extra = related.filter((r) => r.kind === k);
          const keys = new Set(extra.map((r) => r.id));
          result[k] = [
            ...extra.map((r) => ({
              ...r.data,
              id: r.id,
              created: Number(r.created),
            })),
            ...result[k].filter((r) => !keys.has(r.id)),
          ].sort((a, b) => b.created - a.created);
        }
      }
      result.members = await q(
        'select id,name,role from members join users on uid=id where wid=$1',
        wid,
      );
      result.connected = !!(await q('select wid from hooks where wid=$1', wid))
        .length;
      return result;
    },
    write: (fn) =>
      tx(async (sql) => {
        await sql('select id from spaces where id=$1 for update', wid);
        return fn({
          serviceId: async (name) => {
            const rows = await sql(
              "select id from records where wid=$1 and kind='service' and data->>'name'=$2",
              wid,
              name,
            );
            return rows.length === 1 ? rows[0].id : null;
          },
          rename: async (id, name) => {
            const duplicates = await sql(
              "select id from records where wid=$1 and kind='service' and data->>'name'=$2 and id<>$3",
              wid,
              name,
              id,
            );
            check(!duplicates.length, 409, 'Service name already exists.');
            await sql(
              `update records set data=data||jsonb_build_object('serviceId',$2::text,'service',$3::text,'revision',(data->>'revision')::int+1)
 where wid=$1 and kind in ('runbook','incident') and ((data->>'serviceId'=$2 and data->>'service' is distinct from $3) or (data->>'serviceId' is null and data->>'service'=$3))`,
              wid,
              id,
              name,
            );
          },
          get: async (k, id) =>
            (
              await sql(
                'select data from records where wid=$1 and kind=$2 and id=$3',
                wid,
                k,
                id,
              )
            )[0]?.data,
          add: (k, d, id) => add(sql, wid, k, d, id),
          update: (k, id, d) =>
            sql(
              'update records set data=$4 where wid=$1 and kind=$2 and id=$3',
              wid,
              k,
              id,
              JSON.stringify(d),
            ),
        });
      }),
  };
}
export function transient(state) {
  return {
    state: async () => state,
    write: async (fn) => {
      const draft = structuredClone(state);
      const result = await fn({
        serviceId: async (name) =>
          draft.service.find((s) => s.name === name)?.id || null,
        rename: async (id, name) => {
          check(
            !draft.service.some((s) => s.name === name && s.id !== id),
            409,
            'Service name already exists.',
          );
          for (const row of [...draft.incident, ...draft.runbook]) {
            if (
              (row.serviceId === id && row.service !== name) ||
              (!row.serviceId && row.service === name)
            ) {
              row.service = name;
              row.serviceId = id;
              row.revision++;
            }
          }
        },
        get: async (k, id) => draft[k].find((v) => v.id === id),
        add: async (k, d, id = uid()) => {
          check(draft[k].length < 80, 429, 'Reset the demo to continue.');
          check(!draft[k].some((v) => v.id === id), 409, 'ID already exists.');
          const value = { ...d, id, created: Date.now() };
          draft[k].unshift(value);
          return value;
        },
        update: (k, id, d) => {
          const v = draft[k].find((i) => i.id === id);
          Object.assign(v, d);
        },
      });
      state = draft;
      return result;
    },
  };
}

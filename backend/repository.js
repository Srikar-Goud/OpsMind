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
    async state() {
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

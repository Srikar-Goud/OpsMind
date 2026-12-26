import { seed } from '../../shared/simulation';
import { recall } from '../../shared/recall';
import { fallback, validate } from '../../shared/advice';
import { transitions } from '../../shared/domain';
const kinds = [
  'incident',
  'run',
  'event',
  'decision',
  'service',
  'runbook',
  'version',
  'completion',
  'delivery',
];
const base = () => ({ created: Date.now(), id: crypto.randomUUID() });
function analyze(item, history) {
  const records = recall(item, history, { memory: true }, true);
  return {
    ...base(),
    ...validate(fallback(records), records),
    incidentId: item.id,
    mode: 'Simulated · local rules',
    records,
  };
}
let state;
export async function simulate(path, b) {
  if (!state || path === '/demo/reset') {
    state =
      (path !== '/demo/reset' &&
        JSON.parse(sessionStorage.simulation || 'null')) ||
      (await seed(kinds, analyze));
  }
  if (path === '/demo/state') return structuredClone(state);
  const action = path.split('/')[2],
    id = b.id || crypto.randomUUID();
  const item = state.incident.find((i) => i.id === id);
  const event = { ...base(), actor: 'demo', action, incidentId: item?.id };
  const serviceId = state.service.find((i) => i.name === b.service)?.id;
  switch (action) {
    case 'reset':
      break;
    case 'incident':
      if (item) throw Error('Choose another incident ID.');
      state.incident.unshift({
        ...base(),
        ...b,
        serviceId,
        id,
        status: 'open',
        revision: 1,
      });
      event.incidentId = id;
      event.action = 'Created incident';
      break;
    case 'change':
      if (
        !item ||
        item.revision !== b.revision ||
        (b.status && !transitions[item.status].includes(b.status))
      )
        throw Error('Refresh the incident.');
      Object.assign(item, b, { revision: item.revision + 1 });
      if (!b.status) item.serviceId = serviceId;
      if (b.status === 'resolved') item.resolvedAt = Date.now();
      if (b.status === 'acknowledged') item.acknowledgedAt = Date.now();
      event.action = b.status ? 'Moved to ' + b.status : 'Edited incident';
      event.status = b.status;
      break;
    case 'investigate': {
      const run = analyze(item, state.incident);
      state.run.unshift(run);
      event.runId = run.id;
      event.action = 'Investigated';
      break;
    }
    case 'decision':
      state.decision.unshift({
        ...base(),
        ...b,
        incidentId: state.run.find((r) => r.id === b.runId)?.incidentId,
      });
      break;
    case 'service':
    case 'runbook': {
      const old = state[action].find((i) => i.id === id);
      if (old && action === 'runbook')
        state.version.unshift({ ...old, bookId: id });
      const next = {
        ...base(),
        ...b,
        id,
        serviceId,
        revision: (old?.revision || 0) + 1,
      };
      if (old) Object.assign(old, next);
      else state[action].unshift(next);
      if (action === 'service')
        for (const x of [...state.incident, ...state.runbook])
          if (x.serviceId === id) x.service = b.name;
      break;
    }
    case 'complete':
      state.completion.unshift({ ...base(), ...b, actor: 'demo' });
      break;
    default:
      throw Error('Available only in a connected workspace.');
  }
  if (action !== 'reset') state.event.unshift(event);
  // Keep raw logs and free-form input out of persistent browser storage.
  sessionStorage.simulation = JSON.stringify(state, (key, value) =>
    key === 'logs'
      ? ''
      : key === 'excerpt'
        ? String(value).replace(
            /Logs: [\s\S]*?\nInvestigation:/,
            'Logs: omitted\nInvestigation:',
          )
        : value,
  );
  return { id };
}
export const sampleState = () => seed(kinds, analyze);

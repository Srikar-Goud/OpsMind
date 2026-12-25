import { investigate } from './ai.js';
import { recall } from '../shared/recall.js';
import { uid, allowedAI } from './db.js';
export const redact = (s) =>
  s
    .replace(
      /(?:bearer|password|token|secret|api[-_ ]?key|authorization|cookie)\s*[:= ]+[^\n]+|[\w-]{28,}|\S+@\S+/gi,
      '[removed]',
    )
    .slice(0, 500);
export async function analyze(incident, history, space, simulation = false) {
  const { service, description } = incident;
  const records = recall(incident, history, space, simulation);
  const result = await investigate(
    { service: redact(service), description: redact(description) },
    records,
    null,
    !simulation && space.ai && allowedAI(space.id),
  );
  return {
    ...result.investigation,
    incidentId: incident.id,
    id: uid(),
    created: Date.now(),
    records,
    mode: simulation ? 'Simulated · local rules' : result.aiMode,
    warning: result.warning,
  };
}

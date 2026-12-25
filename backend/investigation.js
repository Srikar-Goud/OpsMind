import { investigate } from './ai.js';
import { experienceText } from './seed.js';
import { uid, allowedAI } from './db.js';
const terms = (s) => new Set(s.toLowerCase().match(/[a-z0-9-]{4,}/g) || []);
export const redact = (s) =>
  s
    .replace(
      /(?:bearer|password|token|secret|api[-_ ]?key|authorization|cookie)\s*[:= ]+[^\n]+|[\w-]{28,}|\S+@\S+/gi,
      '[removed]',
    )
    .slice(0, 500);
export async function analyze(incident, history, space, simulation = false) {
  const { service, description, logs } = incident;
  const signals = terms([service, description, logs].join(' '));
  const records = (space.memory ? history : [])
    .filter(
      (i) =>
        i.status === 'resolved' &&
        i.retrieval !== 'Exclude' &&
        i.id !== incident.id,
    )
    .map((i) => {
      const excerpt = experienceText(i).slice(0, 3000),
        words = terms(excerpt);
      const matched = [...signals].filter((v) => words.has(v));
      return {
        incidentId: i.id,
        source: simulation ? 'Synthetic' : 'Workspace',
        timestamp: i.resolvedAt,
        summary: i.description,
        service: i.service,
        rootCause: i.rootCause,
        historicalResolution: i.resolution,
        excerpt,
        matched,
        score:
          matched.length +
          ((
            incident.serviceId && i.serviceId
              ? i.serviceId === incident.serviceId
              : i.service === service
          )
            ? 4
            : 0),
      };
    })
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((r, i) => ({ ...r, evidenceId: 'ev-' + (i + 1) }));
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

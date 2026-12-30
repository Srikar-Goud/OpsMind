import { experienceText } from './seed.js';
const terms = (s) => new Set(s.toLowerCase().match(/[a-z0-9-]{4,}/g) || []);
export function recall(incident, history, space, simulation) {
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
  return records;
}

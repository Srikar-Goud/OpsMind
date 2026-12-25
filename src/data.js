import { seedIncidents, experienceText } from '../server/seed';
export function samples() {
  return structuredClone(seedIncidents).reverse();
}
export const simulation = {
  service: 'payments-api',
  severity: 'P1',
  deployment: 'v3.5.0',
  description: 'Payment requests return 502 after release',
  logs: 'connection acquisition timeout; pool active=20 max=20',
};
export function recall(items, target) {
  const terms = new Set(
    (target.service + ' ' + target.description + ' ' + target.logs)
      .toLowerCase()
      .match(/[a-z0-9-]{3,}/g),
  );
  const records = items
    .filter((i) => i.status === 'resolved' && i.id !== target.id)
    .map((i) => {
      const excerpt = experienceText(i),
        words = new Set(excerpt.toLowerCase().match(/[a-z0-9-]{3,}/g)),
        matched = [...terms].filter((w) => words.has(w));
      return {
        incidentId: i.id,
        service: i.service,
        severity: i.severity,
        linked: true,
        source: 'Demo memory',
        rootCause: i.rootCause,
        historicalResolution: i.resolution,
        excerpt,
        matched,
        score: matched.length + (target.service === i.service ? 5 : 0),
      };
    })
    .filter((i) => i.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((i, index) => ({
      ...i,
      evidenceId: 'ev-' + (index + 1),
      relevance:
        'Shared ' +
        (i.service === target.service ? 'service ' + i.service + ' and ' : '') +
        'signals: ' +
        i.matched.slice(0, 6).join(', ') +
        '. Compare the original logs before applying the fix.',
    }));
  const match = records[0],
    check =
      'Compare the current logs with a healthy deployment and confirm the failure mechanism.';
  return {
    schemaVersion: 2,
    aiMode: 'Simulated analysis',
    summary: match
      ? 'A similar failure was resolved in ' +
        match.service +
        '. Treat its cause as a hypothesis.'
      : 'No matching resolution found. Start with recent changes.',
    recall: { mode: 'Demo memory', records },
    reflection: {
      text: match
        ? 'Compare the recorded outcome with the current failure before repeating a fix.'
        : 'No comparable history.',
    },
    suggestions: [
      [
        'cause',
        match?.rootCause || 'Cause undetermined',
        match?.relevance || 'Insufficient evidence.',
      ],
      ['step', 'Check the failing request path', check],
      [
        'action',
        'Review the previous fix with the on-call engineer',
        match?.historicalResolution ||
          'Record a verified fix when the service recovers.',
      ],
    ].map(([kind, title, reasoning], i) => ({
      id: kind,
      kind,
      title,
      reasoning,
      verification: check,
      confidence: 'low',
      confidenceBasis: 'Browser simulation without live telemetry',
      evidence: match && i !== 1 ? [match] : [],
    })),
  };
}
export async function request(token, path, body) {
  const response = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + (await token()),
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('Workspace API unavailable. Check the local API server.');
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Request failed');
  return result;
}

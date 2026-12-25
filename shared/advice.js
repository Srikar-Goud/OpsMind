const kinds = ['cause', 'step', 'action'];
const levels = ['low', 'medium', 'high'];
const filled = (value) => typeof value === 'string' && value.trim().length > 0;

export function validate(answer, records) {
  // Only structured references can establish provenance.
  if (!Array.isArray(answer?.suggestions) || answer.suggestions.length > 12)
    throw new Error('Invalid count');
  const prose = [
    answer?.summary,
    ...(answer?.suggestions || []).flatMap((item) => [
      item.title,
      item.reasoning,
      item.verification,
      item.confidenceBasis,
      ...item.evidence.map((ref) => ref.relevance),
    ]),
  ];
  if (
    prose.some(
      (value) =>
        !filled(value) ||
        value.length > 1600 ||
        /\b(?:inc|ev)-[a-z0-9_-]+\b/i.test(value),
    )
  )
    throw new Error('Inline reference');
  if (
    !filled(answer?.summary) ||
    !Array.isArray(answer.suggestions) ||
    !kinds.every((kind) =>
      answer.suggestions.some((item) => item?.kind === kind),
    )
  ) {
    throw new Error('Incomplete investigation');
  }
  const suggestions = answer.suggestions.map((item, index) => {
    if (
      !kinds.includes(item.kind) ||
      !levels.includes(item.confidence) ||
      ![
        item.title,
        item.reasoning,
        item.confidenceBasis,
        item.verification,
      ].every(filled) ||
      !Array.isArray(item.evidence)
    )
      throw new Error('Invalid suggestion');
    const citations = new Map();
    for (const ref of item.evidence) {
      const record = records.find((row) => row.evidenceId === ref.evidenceId);
      if (!record || !filled(ref.relevance))
        throw new Error('Invalid evidence reference');
      citations.set(record.evidenceId, { ...record, relevance: ref.relevance });
    }
    const {
      kind,
      title,
      reasoning,
      confidence,
      confidenceBasis,
      verification,
    } = item;
    return {
      kind,
      title,
      reasoning,
      confidence,
      confidenceBasis,
      verification,
      id: 'rec-' + (index + 1),
      evidence: [...citations.values()],
    };
  });
  return { summary: answer.summary, suggestions };
}

export function fallback(records) {
  const first = records.find(
    (record) =>
      record.rootCause && !/\b(?:inc|ev)-[a-z0-9_-]+\b/i.test(record.rootCause),
  );
  const verification =
    'Compare current logs and dependency metrics with the last healthy release.';
  const relevance =
    'Recall returned this previous cause for the current incident query. Check for the same failure signal.';
  const base = {
    confidence: 'low',
    confidenceBasis: 'Current telemetry still requires verification.',
    verification,
    evidence: [],
  };
  return {
    summary:
      'Investigate the reported symptoms for this incident and verify the cause before remediation.',
    suggestions: [
      {
        ...base,
        kind: 'cause',
        title: first?.rootCause || 'Cause undetermined',
        reasoning: first
          ? relevance
          : 'No verified historical cause is available.',
        evidence: first ? [{ evidenceId: first.evidenceId, relevance }] : [],
      },
      {
        ...base,
        kind: 'step',
        title: verification,
        reasoning: 'Establish when the failure began.',
      },
      {
        ...base,
        kind: 'action',
        title: 'Review the telemetry before selecting a remediation.',
        reasoning: 'An engineer must confirm the failure mechanism.',
      },
    ],
  };
}


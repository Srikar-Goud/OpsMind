import { demo } from './mode.js';
import { experienceText } from './seed.js';

async function bounded(operation, label) {
  let timer;
  try {
    return await Promise.race([operation, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(label + ' timed out')), 8000);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

function terms(value = '') {
  return new Set(
    value.toLowerCase().match(/[a-z0-9-]{3,}/g) || []
  );
}

function localRecall(incidents, query, currentId) {
  const queryTerms = terms(query);

  return incidents
    .filter(item => item.status === 'resolved' && item.id !== currentId)
    .map(item => {
      const text = experienceText(item);
      const itemTerms = terms(text);
      const matched = [...queryTerms].filter(term => itemTerms.has(term));

      return {
        incident: item,
        text,
        score: matched.length,
        matched
      };
    })
    .filter(item => item.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

export function hindsightConfigured() {
  return !demo && Boolean(
    process.env.HINDSIGHT_API_KEY &&
    process.env.HINDSIGHT_BANK_ID
  );
}

async function client() {
  const { HindsightClient } = await import(
    '@vectorize-io/hindsight-client'
  );

  return new HindsightClient({
    baseUrl:
      process.env.HINDSIGHT_BASE_URL ||
      'https://api.hindsight.vectorize.io',
    apiKey: process.env.HINDSIGHT_API_KEY
  });
}

export async function recallMemory(incidents, query, currentId) {
  if (!hindsightConfigured()) {
    return {
      mode: demo ? 'local-demo' : 'local',
      memories: localRecall(incidents, query, currentId),
      warning: 'Using local incident history.'
    };
  }

  try {
    const result = await client().then(api =>
      bounded(
        api.recall(
          process.env.HINDSIGHT_BANK_ID,
          query,
          { maxTokens: 2048 }
        ),
        'Hindsight recall'
      )
    );

    const memories = (result.results || [])
      .map(item => {
        const text = item.text || item.content;
        const metadata = item.metadata || item.document?.metadata || item.source?.metadata || {};
        const declared = metadata.incidentId || metadata.incident_id;
        if (typeof text !== 'string' || !text.trim() || typeof declared !== 'string') return null;
        const id = declared.trim().toUpperCase();
        const local = incidents.find(record => record.id === id && record.status === 'resolved');
        if (!local || id === currentId || !item.id) return null;

        return {
          factId: item.id,
          documentId: item.document_id || null,
          incident: local,
          text,
          score: null,
          matched: []
        };
      }).filter(Boolean).slice(0, 3);

    return {
      mode: 'hindsight',
      memories,
      warning: null
    };
  } catch {
    return {
      mode: 'unavailable',
      memories: [],
      warning:
        `Hindsight recall was unavailable.`
    };
  }
}

export async function reflectMemory(query) {
  if (!hindsightConfigured()) {
    return {
      mode: demo ? 'local-demo' : 'local',
      text:
        'Hindsight reflection is unavailable because live Hindsight credentials are not configured.',
      basedOn: [],
      warning: null
    };
  }

  try {
    const api = await client();

    const result = await bounded(
      api.reflect(
        process.env.HINDSIGHT_BANK_ID,
        query
      ),
      'Hindsight reflection'
    );

    return {
      mode: 'hindsight',
      text:
        result.text ||
        result.response ||
        result.content ||
        '',
      basedOn:
        result.based_on ||
        result.basedOn ||
        result.sources ||
        [],
      warning: null
    };
  } catch {
    return {
      mode: 'unavailable',
      text: '',
      basedOn: [],
      warning:
        `Hindsight reflection was unavailable.`
    };
  }
}

export async function retainExperience(incident) {
  if (!hindsightConfigured()) {
    return {
      mode: demo ? 'local-demo' : 'local',
      retained: false,
      warning:
        'Saved locally. Add Hindsight credentials to retain this experience in Hindsight Cloud.'
    };
  }

  try {
    const api = await client();

    const response = await bounded(
      api.retain(
        process.env.HINDSIGHT_BANK_ID,
        experienceText(incident),
        {
          metadata: {
            incidentId: incident.id,
            service: incident.service,
            severity: incident.severity
          },
          documentId: incident.id
        }
      ),
      'Hindsight retain'
    );

    if (!response?.success || response.async || response.items_count !== 1) throw new Error('Retention unconfirmed');
    return {
      mode: 'hindsight',
      retained: true
    };
  } catch {
    return {
      mode: 'unavailable',
      retained: false,
      warning:
        `Hindsight retain failed.`
    };
  }
}

export async function syncToHindsight(incidents) {
  if (!hindsightConfigured()) {
    throw new Error(
      'Add HINDSIGHT_API_KEY and HINDSIGHT_BANK_ID before syncing.'
    );
  }

  const api = await client();



  const resolved = incidents.filter(
    item => item.status === 'resolved'
  );

  if (!resolved.length) {
    return 0;
  }

  const response = await bounded(
    api.retainBatch(
      process.env.HINDSIGHT_BANK_ID,
      resolved.map(incident => ({
        content: experienceText(incident),
        document_id: incident.id,
        metadata: {
          incidentId: incident.id,
          service: incident.service,
          severity: incident.severity
        }
      })),
      { async: true }
    ),
    'Hindsight batch retain'
  );

  if (!response?.success || response.items_count !== resolved.length) throw new Error('Sync unconfirmed');
  return response.items_count;
}
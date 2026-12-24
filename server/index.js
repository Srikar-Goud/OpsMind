import { randomUUID } from 'node:crypto';
import 'dotenv/config';
import express from 'express';
import { demo } from './mode.js';
import { fileURLToPath } from 'node:url';

import {
  listIncidents,
  updateIncidents
} from './store.js';

import {
  recallMemory,
  reflectMemory,
  retainExperience,
  syncToHindsight,
  hindsightConfigured
} from './memory.js';

import { investigate } from './ai.js';

const app = express();

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!['localhost', '127.0.0.1', '[::1]'].includes(req.hostname) ||
      (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)) {
    return res.sendStatus(403);
  }
  next();
});

app.use(
  express.json({
    limit: '200kb'
  })
);

const required = [
  'id',
  'service',
  'severity',
  'description'
];

const find = (items, id) =>
  items.find(item => item.id === id);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,

    memory: hindsightConfigured()
      ? 'hindsight'
      : demo ? 'local-demo' : 'local',

    demo,
    ai: demo ? 'local-demo' : process.env.AI_PROVIDER || 'local'
  });
});

app.get(
  '/api/incidents',
  async (_req, res) => {
    res.json(await listIncidents());
  }
);

app.post(
  '/api/incidents',
  async (req, res) => {
    const missing = required.filter(
      key =>
        typeof req.body?.[key] !== 'string' || !req.body[key].trim()
    );

    if (missing.length) {
      return res.status(400).json({
        error:
          `Missing required fields: ${missing.join(', ')}`
      });
    }

    const id = req.body.id.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(id) ||
        !['P1', 'P2', 'P3'].includes(req.body.severity) ||
        ['deployment', 'logs'].some(key => key in req.body && typeof req.body[key] !== 'string')) {
      return res.status(400).json({ error: 'Invalid incident ID, severity or details.' });
    }

    const incident = {
      id,

      service:
        req.body.service.trim(),

      severity:
        req.body.severity,

      deployment:
        req.body.deployment || '',

      description:
        req.body.description.trim(),

      logs:
        req.body.logs || '',

      status: 'open',

      memoryUsed: false,

      createdAt:
        new Date().toISOString()
    };

    const created = await updateIncidents(items => {
      if (find(items, id)) return false;
      items.unshift(incident);
      return true;
    });
    if (!created) return res.status(409).json({ error: 'Incident ID already exists.' });

    res.status(201).json(incident);
  }
);

app.post(
  '/api/incidents/:id/investigate',
  async (req, res) => {
    const incidents =
      await listIncidents();

    const incident =
      find(incidents, req.params.id);

    if (!incident) {
      return res.status(404).json({
        error: 'Incident not found.'
      });
    }

    const query = [
      incident.service,
      incident.severity,
      incident.description,
      incident.logs,
      incident.deployment
    ]
      .filter(Boolean)
      .join(' ');

    // STEP 1: Hindsight Recall
    const memory =
      await recallMemory(
        incidents,
        query,
        incident.id
      );

    // STEP 2: Hindsight Reflection
    const reflectionQuery = `
Current production incident:

${JSON.stringify(
  { service: incident.service, description: incident.description, logs: incident.logs, deployment: incident.deployment },
  null,
  2
)}

Analyze accumulated production incident experience
and identify:

- recurring symptoms
- recurring root causes
- successful fixes
- failed troubleshooting attempts
- patterns that may apply to the current incident

Explain what historical lessons should influence
the investigation.

Treat historical experience as evidence, not proof.
The current incident must still be verified.
`;

    const reflection =
      await reflectMemory(
        reflectionQuery
      );

    const records = memory.memories.map((item, index) => ({
      evidenceId: 'ev-' + (index + 1),
      incidentId: item.incident.id,
      linked: Boolean(find(incidents, item.incident.id)),
      source: memory.mode,
      factId: item.factId || null,
      documentId: item.documentId || null,
      service: item.incident.service || null,
      severity: item.incident.severity || null,
      deployment: item.incident.deployment || null,
      excerpt: item.text.slice(0, 3000),
      rootCause: item.incident.rootCause || null,
      historicalResolution: item.incident.resolution || null,
      matched: item.matched,
      score: item.score
    }));
    const current = { id: incident.id, service: incident.service, severity: incident.severity,
      deployment: incident.deployment, description: incident.description, logs: incident.logs };
    const ai = await investigate(current, records, reflection);
    const reflectionRefs = Array.isArray(reflection.basedOn) ? reflection.basedOn : [];
    const reflectionEvidenceIds = records
      .filter(record => record.factId && reflectionRefs.some(ref => ref?.id === record.factId))
      .map(record => record.evidenceId);
    const investigation = {
      ...ai.investigation, schemaVersion: 2, incidentId: incident.id, runId: randomUUID(),
      investigatedAt: new Date().toISOString(), aiMode: ai.aiMode, warning: ai.warning,
      recall: { mode: memory.mode, warning: memory.warning, records },
      reflection: { mode: reflection.mode, text: reflection.text, warning: reflection.warning,
        sourceCount: reflectionRefs.length, evidenceIds: reflectionEvidenceIds }
    };
    const saved = await updateIncidents(items => {
      const target = find(items, incident.id);
      target.investigationResult = investigation;
      target.memoryUsed = investigation.suggestions.some(item => item.evidence.length);
      return target;
    });
    res.json({ incident: saved, investigation, aiMode: ai.aiMode, warning: ai.warning });

  }
);

app.post(
  '/api/incidents/:id/resolve',
  async (req, res) => {
    const fields = [
      'rootCause',
      'resolution',
      'outcome',
      'lesson'
    ];

    const missing = fields.filter(
      key =>
        typeof req.body?.[key] !== 'string' || !req.body[key].trim()
    );

    if (missing.length) {
      return res.status(400).json({
        error:
          `Complete: ${missing.join(', ')}`
      });
    }

    const incidents =
      await listIncidents();

    const incident =
      find(incidents, req.params.id);

    if (!incident) {
      return res.status(404).json({
        error: 'Incident not found.'
      });
    }

    const saved = await updateIncidents(items => {
      const target = find(items, incident.id);
      if (target.status === 'resolved') return null;
      for (const key of [...fields, 'failedAttempts', 'investigation']) {
        if (typeof req.body[key] === 'string') target[key] = req.body[key];
      }
      target.status = 'resolved';
      target.resolvedAt = new Date().toISOString();
      return target;
    });
    if (!saved) return res.status(409).json({ error: 'Incident already resolved.' });
    const retained = await retainExperience(saved);
    res.json({
      incident: saved,
      retained
    });
  }
);

app.get(
  '/api/memory/search',
  async (req, res) => {
    const incidents =
      await listIncidents();

    const memory =
      await recallMemory(
        incidents,
        String(req.query.q || ''),
        ''
      );

    res.json(memory);
  }
);

app.post(
  '/api/memory/sync',
  async (_req, res) => {
    try {
      const count =
        await syncToHindsight(
          await listIncidents()
        );

      res.json({
        count,
        message:
          `${count} resolved experiences submitted to Hindsight.`
      });
    } catch {
      res.status(400).json({
        error: 'Sync unavailable. Check the sandbox configuration.'
      });
    }
  }
);

app.use(
  (
    error,
    _req,
    res,
    _next // eslint-disable-line no-unused-vars -- Express error handler arity
  ) => {
    if (error.status === 400 || error.status === 413) {
      return res.status(error.status).json({ error: 'Invalid or oversized request.' });
    }

    res.status(500).json({
      error:
        'Unexpected server error.'
    });
  }
);

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
app.use((_req, res, next) => {
  res.set('Content-Security-Policy', "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  next();
});
app.use(express.static(dist));
app.get(['/incidents', '/incidents/:id', '/memory', '/learnings'], (_req, res) =>
  res.sendFile('index.html', { root: dist }));

const PORT =
  process.env.PORT || 8787;

app.listen(
  PORT, '127.0.0.1',
  () =>
    console.log(
      `OpsMind API listening on ${PORT}`
    )
);

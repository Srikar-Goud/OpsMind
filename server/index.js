import { randomUUID } from 'node:crypto';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {clerkMiddleware, getAuth} from '@clerk/express';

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

const origin = process.env.APP_ORIGIN || 'http://localhost:5173';
const publishableKey = process.env.VITE_CLERK_PUBLISHABLE_KEY;
const secretKey = process.env.CLERK_SECRET_KEY;
const users = new Set((process.env.CLERK_USER_IDS || '').split(',').map(v => v.trim()).filter(Boolean));
app.disable('x-powered-by');
app.use('/api', (req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(req.headers.origin && req.headers.origin!==origin) return res.sendStatus(403);
  next();
}, cors({origin,allowedHeaders:['Content-Type','Authorization'], methods:['GET','POST']}));
if (publishableKey && secretKey) {
  app.use('/api',clerkMiddleware({publishableKey,secretKey,authorizedParties:[origin]}),(req,res,next)=>{
    const {userId}=getAuth(req);
    if(!userId || !req.get('Authorization')?.startsWith('Bearer ')) return res.status(401).json({error:'Sign in required.'});
    if(!users.has(userId))return res.status(403).json({error:'This account has no workspace access. Ask the owner to add your Clerk user ID.'});
    next();
  });
} else {
  app.use('/api',(_,res)=>res.status(503).json({error:'Sign-in not configured.'}));
}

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
      : 'local-demo',

    ai:
      process.env.AI_PROVIDER ||
      'local-demo',

    bank:
      process.env.HINDSIGHT_BANK_ID ||
      null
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

    const incidents =
      await listIncidents();

    const id =
      req.body.id.trim().toUpperCase();

    if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(id) || !['P1','P2','P3','P4'].includes(req.body.severity) || ['logs','deployment'].some(k=>req.body[k]!=null && typeof req.body[k]!=='string'))return res.status(400).json({error:'Invalid incident fields.'});
    if (find(incidents, id)) {
      return res.status(409).json({
        error:
          'An incident with that ID already exists.'
      });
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
    const reflectionEvidenceIds = records.filter(record => record.incidentId && reflectionRefs.some(ref => {
      const id = typeof ref === 'string' ? ref : ref?.metadata?.incidentId || ref?.incidentId;
      return id === record.incidentId;
    })).map(record => record.evidenceId);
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
      for (const key of [...fields, 'failedAttempts', 'investigation']) {
        if (typeof req.body[key] === 'string') target[key] = req.body[key];
      }
      target.status = 'resolved';
      target.resolvedAt = new Date().toISOString();
      return target;
    });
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
          `${count} resolved experiences retained in Hindsight.`
      });
    } catch (error) {
      res.status(400).json({
        error: hindsightConfigured() ? "Sync failed. Check Hindsight connectivity." : "Configure Hindsight first."
      });
    }
  }
);

app.use(
  (
    error,
    _req,
    res,
    _next
  ) => {
    console.error("Request failed", error.name);

    res.status(500).json({
      error:
        'Unexpected server error.'
    });
  }
);

const PORT =
  process.env.PORT || 8787;

app.listen(
  PORT,
  () =>
    console.log(
      `OpsMind API listening on ${PORT}`
    )
);
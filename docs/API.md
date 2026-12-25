# HTTP API

Use the same origin as the frontend. All paths below except the health checks have the /api prefix. POST requests use JSON, a maximum 48 KB body, X-Ops with value 1 and same-origin browser requests. The webhook uses bearer authentication instead. Cookies are HttpOnly. Avoid copying them into scripts or support tickets.

| Method and path | Input or result |
|---|---|
| GET /healthz and /readyz at site root | Liveness and a PostgreSQL query, respectively |
| POST /register | name, workspace, email, password. Creates owner membership and session |
| POST /login, /logout | Email and password for login. Empty object for logout |
| GET /me | Current account and authorized spaces |
| POST /account | name, optional revoke flag for other sessions |
| POST /spaces, /join | name for a new space, token to redeem a 24-hour invitation |

## Workspace operations

Prefix each row with /api/w/{workspaceId}. The server verifies membership and role per request. GET /state returns recent records grouped as incident, service, runbook, version, run, event, completion, decision, delivery plus members and integration availability. The limited flag warns about truncation. Simulation uses /api/demo/state and the same operational paths with its own cookie. POST /api/demo/reset discards that simulation.

| POST path | Body |
|---|---|
| /settings | name, memory and ai booleans |
| /invite | role. Returns the invitation code once |
| /member | member user ID and role. Use remove to revoke, owner only |
| /incident | id, service, description, severity. Optional logs, deployment, tags, owner user ID and retrieval (Include or Exclude) |
| /change | id and current revision with full editable fields or next status. Resolution requires rootCause, resolution, lesson and outcome |
| /investigate | Incident id. Returns a new run id |
| /decision | runId, suggestion ID in suggestion, decision (Verified or Rejected) |
| /service | name, health (Unknown, Healthy, Degraded, Offline), dependencies array of service IDs |
| /runbook | name, service name, steps array. Supply id and revision to edit a service or runbook |
| /complete | incidentId, bookId, revision, zero-based step |
| /rotate | Empty object. Admin or owner receives a new webhook bearer secret once |

The normal sequence is open → acknowledged → investigating → mitigated → monitoring → resolved. Mitigated and monitoring incidents may return to investigating. Resolved incidents can reopen. Each edit increments revision. Reload on conflict. Running inference never advances status.

## Inbound webhook

POST /api/hook with Authorization using the Bearer scheme and an Idempotency-Key of up to 160 characters. The key must be unique per workspace and delivery. A valid credential determines the destination. No caller-supplied workspace selector is used. Supply an incident body such as the following.

```json
{"id":"QA-123","service":"payments","severity":"P3","description":"Synthetic latency alert"}
```

Success returns 200. A duplicate delivery or ID returns 409. A failed insert rolls back its delivery marker. Accepted deliveries appear under Integrations. Rejected attempts are not persisted. Other responses include 400 invalid input, 401 missing session or credential, 403 authorization or origin failure, 404 unavailable record, 413 oversized body, 429 throttling and 500 unexpected service error.

## 2.1 additions

Production POST /register also requires cf-turnstile-response. GET /config returns the public site key and whether registration is open. POST /delete-account accepts confirm equal to the email and rejects owners of remaining workspaces. The following paths follow /api/w/:wid.

| Path | Contract |
|---|---|
| GET /incidents | Zero-based page, limit 1–100, term, service, owner, severity, status, days and sort (Newest, Oldest, Severity). Returns items, total and page |
| GET /state?focus=ID | Adds the requested incident and associated history to recent records |
| GET /analytics?days=30 | Totals, response times in minutes and grouped counts by UTC dates, services, causes and severity |
| POST /read | ids array of up to 100 visible event IDs, scoped to current member |
| GET /export | Owner-only workspace records in JSON without credential tables or delivery keys |
| POST /purge-logs | Owner-only, days between 1 and 3650 since resolution |
| POST /delete-workspace | Owner-only, confirm equal to exact workspace name |

The temporary Cloudflare preview accepts only health, configuration and synthetic demo requests.

## Google authentication

GET /api/config includes a boolean google flag. POST /api/auth/google/start accepts intent login, register or link. Registration uses the usual Turnstile field. Linking also requires the existing session and password. The response contains a Google authorization URL. GET /api/auth/google/callback consumes the returned state and authorization code, then redirects to /app or a fixed /login error path. GET /api/me reports googleLinked for the signed-in user.

## Unified additions

- GET /api/learning returns the current account's educational progress. POST /api/learning accepts a known lesson slug and optional saved, completed, note or view fields. The server derives uid from the session. Only true is valid for view.
- POST /api/recovery/request takes email. POST /api/recovery/confirm takes code and password. These endpoints require the recovery configuration in UNIFIED.md.
- Workspace incident create and change accept optional title and a bounded context object alongside description, service and severity. Search uses exact substring or all full-text query terms and keeps the workspace predicate.
- The static Atlas demo uses a local adapter. It cannot access the older server simulation cookie or real membership routes.

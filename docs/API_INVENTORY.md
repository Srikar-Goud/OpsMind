# OpsMind HTTP inventory

This maps the Express mounts in backend/index.js. The static Vercel demo has **zero HTTP API routes**. Its /demo UI uses simulate() and tab storage, including local study progress. No private workspace, Google, registration, mail or provider integration is required. The Vite /api proxy targets the local server on port 8787 during development only. A separate server-backed simulation is described below.

### Conventions

All successful responses are HTTP 200 JSON unless marked. OK means {ok:true}. GET fields are query parameters. POST fields are JSON. A question mark means optional. All /api routes are rate limited (429) and can require a trusted edge header when EDGE_SECRET is configured. Writes except the hook require X-Ops: 1, JSON and a matching Origin when provided (403). Shared errors include malformed input 400, missing session 401, denied membership or permission 403, unknown resource 404, conflict 409, body over 48 KB 413, unexpected error 500 and unavailable database 503. Error bodies normally contain error. The tables give additional outcomes, including common negative cases.

Coverage keys identify representative checks, not every branch. A = test/access.test.js, G = google.test.js and google-browser.test.js, R = recovery.test.js, Q = isolated local synthetic HTTP probe during PR #5 review. Q is a one-off check. Coverage of a shared handler on one mount does not imply parity across both.

### Public, identity and personal records

No server demo equivalents in this table. Health and configuration can also be exposed by the preview edge. Session means authenticated user without a workspace role requirement.

|Method and path|Access|Input|Output and additional statuses|Checks|
|---|---|---|---|---|
|GET /healthz|Public|None|ok, version|Q|
|GET /readyz|Public|None|ok, version or 503|Q|
|GET /api/config|Public|None|google, recovery, siteKey, registration, version|Q|
|POST /api/register|Public if enabled|email, password (12-128), name, workspace, cf-turnstile-response when enabled|Session cookie and OK, 400/403|A Q|
|POST /api/login|Public|email, password|Session cookie and OK, 400 invalid|A|
|POST /api/logout|Optional session|{}|Clear session and OK|Q|
|GET /api/me|Session|None|User identity, google, googleLinked, spaces[{id,name,role,memory,ai}]|A Q|
|POST /api/account|Session|name, revoke?|OK|A origin denial|
|POST /api/spaces|Session|name|id|Q|
|POST /api/join|Session|token|id, 400 invalid/expired|A|
|POST /api/delete-account|Session|confirm (email)|OK, 409 while owner|A|
|POST /api/auth/google/start|Configured, exact origin, session for linking|intent (login/register/link), password for link, challenge if required|url and flow cookie, 403/503|G|
|GET /api/auth/google/callback|Flow cookie and state|state, code or provider error|303 app or login redirect, session on success|G|
|POST /api/recovery/request|Public if enabled|email|OK, disabled 404|R|
|POST /api/recovery/confirm|Public if enabled|code, password|OK, invalid 400, disabled 404|R|
|GET /api/learning|Session|None|Array of {lesson,saved,completed,note,viewed}|A Q|
|POST /api/learning|Session|lesson, saved?, completed?, note? (3000 max), view? (true)|Updated learning row|A Q|
|POST /api/hook|Workspace bearer token, Idempotency-Key|Incident fields below, owner ignored|id, 401/409|A|

### Private workspace only

Prefix every path with **/api/w/:wid**. A session and membership are mandatory. Admin includes owner. No server demo equivalents.

|Method and suffix|Minimum role|Input|Output and additional statuses|Checks|
|---|---|---|---|---|
|POST /invite|Admin, owner to invite admins|role (viewer/responder/admin)|token, 403|A|
|POST /member|Owner|member UUID, role (viewer/responder/admin/remove)|OK, 404 invalid target|A|
|POST /settings|Admin|name, memory, ai|OK, 403 if AI disallowed|A Q|
|POST /delete-workspace|Owner|confirm (workspace name)|OK, 400 mismatch|A|
|POST /purge-logs|Owner|days (1-3650)|count|A|
|GET /incidents|Viewer|page?, limit? (1-100), term?, service?, owner?, status?, severity?, sort? (Oldest/Newest/Severity), days?|page, total, items[]|A Q|
|GET /analytics|Viewer|days?|total, active, critical, resolved, mtta, mttr, categories|A Q|
|GET /export|Owner|None|version, workspace, records|A|
|POST /read|Viewer|ids[]|OK|A|

### Incident and operational resources

Each suffix is mounted at **/api/w/:wid** with session and membership and **/api/demo** with an anonymous simulation cookie, except reset. Server demo state is isolated in simulations, subject to capacity limits and never enables the AI provider. The preview edge only forwards the listed demo operations marked Yes. Rotation is denied there.

Incident input includes id, description, service, severity and optional title, logs, tags, context, retrieval (Include/Exclude), owner and deployment. Artifact updates send id and revision. Investigations produce suggestions. A human records a decision separately. There is no remediation executor.

|Method and suffix|Private minimum|Server demo|Input|Output and additional statuses|Checks|
|---|---|---|---|---|---|
|GET /state|Viewer|Yes|focus?|Incident, service, runbook, run, event, decision and associated collections, members, provider flag, admin-only delivery data|A Q|
|POST /incident|Responder|Yes|Incident input|id, 409 duplicate|A Q|
|POST /change|Responder|Yes|id, revision and editable fields or status. Resolution includes rootCause, resolution, outcome, lesson, failedAttempts?, investigation?|OK, 404/409 stale or invalid transition|A Q|
|POST /investigate|Responder|Yes|id|Run id, 404/409/429|A Q|
|POST /decision|Responder|Yes|runId, suggestion id, decision (Verified/Rejected)|OK, 404|Q|
|POST /service|Responder|Yes|name, health, dependencies[] (max 30), id?, revision?|id, 404/409|A Q|
|POST /runbook|Responder|Yes|name, service, steps[] (1-40), id?, revision?|id, 404/409|A Q|
|POST /complete|Responder|Yes|incidentId, bookId, revision, step (zero based)|OK, invalid reference or revision rejected|A Q|
|POST /rotate|Admin|403|{}|token|A Q denial|
|POST /api/demo/reset (full path)|Unavailable|Yes|{}|OK|Q|

# System design

Workers Static Assets serves Vite with SPA navigation fallback. The full Worker routes API traffic to a separate Express origin. The synthetic preview uses an explicit subset of the older staging demo API. See [deployment](DEPLOYMENT.md) for cutover status. This avoids cross-site cookie and CORS dependencies. The original project stored arrays in JSON. There was no Atlas installation. PostgreSQL provides unique constraints, transactions and row locks for the invariants that matter here. Local PGlite runs the same DDL without an external service.

```mermaid
flowchart LR
  B[React and Router] -->|same origin| C[Cloudflare Worker]
  C -->|authenticated proxy| E[Express]
  E -->|demo cookie| D[Bounded PostgreSQL simulations]
  E -->|session digest| A[Authentication]
  A --> M[Membership and role]
  M --> R[Workspace repository]
  W[Webhook] -->|credential digest| R
  R --> P[(PostgreSQL)]
  R --> I[Investigation]
  I --> L[Local rules]
  I -->|optional filtered request| G[Groq or OpenRouter]
  I --> V[Validate and attach excerpts]
  V --> P
```

## Persistence

See backend/schema.sql and backend/db.js. Users have unique normalized emails. Sessions use a random credential digest, expiry and owning user. Spaces own settings. Membership has a composite workspace and user key plus a reverse lookup index. Invitation digests are deleted on redemption in the same transaction as membership creation. A webhook maps one credential digest to one space.

Records use (wid, kind, id) as a primary key and JSONB for validated per-kind payloads. One index supports recent reads and another supports incident-linked lookup. Incident records carry status, timestamps, revision, service, responder, description, deployment, tags, logs and outcomes. A run embeds its recommendation array, canonical evidence snapshots, retrieval mode and timestamp. Separate decisions preserve reviewer and outcome. Events drive replay, the activity feed and in-app notifications. Service records embed dependency IDs. Runbooks embed steps. Version and completion records preserve the procedure and revision used. Delivery records deduplicate webhook events.

The repository serializes mutations per workspace with a row lock and checks revisions for edits. Calls to AI are outside the lock. The incident revision is rechecked before the run commits. Demo code uses the same handlers against a separate, expiring simulation row. Each update locks the row before applying a local copy. The demo cannot call an AI provider.

## Investigation flow

```mermaid
sequenceDiagram
  participant Person
  participant API
  participant DB
  participant Model
  Person->>API: Request investigation
  API->>DB: Read authorized workspace
  API->>API: Rank resolved history, exclude current and opted-out records
  opt Workspace enabled and provider allowed
    API->>Model: Filtered description, service, match flags and run-local IDs
    Model-->>API: Structured hypotheses or failure
  end
  API->>API: Validate references or use local rules
  API->>DB: Save run, excerpts and event atomically
  Person->>API: Review recommendation or change status separately
```

Local ranking adds four for an exact service match and one per distinct shared term of at least four characters. The top three candidates scoring at least two qualify. Scores measure overlap only. The server joins evidence IDs to real snapshots. An ID is meaningful inside its run. The legacy Hindsight adapter is retained offline. Its previous shared bank would violate tenant scope. No hosted request calls it. Legacy mode and JSON store modules are outside the active server import path.

## UI and trade-offs

frontend/src/Public.jsx owns marketing, the story and access forms. frontend/src/Console.jsx lazy-loads the authenticated or simulated workspace. Dashboard, Pages and Operations separate analytics, incident workflows and operational tools. Native dialogs provide focus containment. Small SVG charts and a configured dependency map avoid a graph runtime for the current data size. The recent snapshot is capped at 500 entries per kind. The incident list, command palette and CSV use paginated queries. Detail links request focused history and dashboard aggregates cover the full workspace. Other collections and investigation candidates still use a recent window. Offset pages can shift during writes. Multi-query reads are not point-in-time snapshots.

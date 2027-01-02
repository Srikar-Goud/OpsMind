# Learn the implementation

## Trace one request

Open frontend/src/Pages.jsx and follow the **Investigate incident** click to act in frontend/src/Console.jsx. The API wrapper in frontend/src/common.jsx adds a JSON content type and a custom header. The browser attaches a session cookie without giving JavaScript access to the secret. In backend/index.js, read middleware order before reading the handler. Checking a role before identifying the session would make that role untrustworthy.

Read identify and membership in backend/auth.js. Authentication establishes who presented a valid credential. Authorization establishes whether that person may perform this operation in this workspace. A valid user can still receive 403. Change the chosen workspace ID in a local test and explain why the server must check the database even though the UI filtered the choices.

## Reason about persistence

Read backend/schema.sql alongside backend/repository.js. The leading workspace column makes tenant-qualified reads natural. A composite primary key allows two teams to use the same human-readable incident number. The recent-record index follows the filter and sort order. JSONB accommodates evolving investigation snapshots but gives up some database-enforced constraints. In an interview, describe moving membership, dependency and incident relationships into more normalized tables as query requirements grow.

Two responders can submit the same revision. The write transaction locks the workspace row, reads the current version and rejects the second stale edit. The cost is contention across unrelated records in the same workspace. A higher-throughput alternative would use a conditional update per incident and a transaction for its event. Explain why a remote provider call must not hold the database lock.

## Separate facts from generated text

Inspect backend/investigation.js, then backend/ai.js. A query ranks only eligible resolved incidents. A run creates short source IDs. The model receives minimal match metadata. The validator accepts allowed recommendation kinds, required fields and known source references. The server supplies the excerpt and resolution from its own snapshot. A suggested cause is still a hypothesis. A valid reference does not prove relevance.

Try a local fixture containing an instruction in the description. Model text is untrusted even after filtering. No tool, shell or status mutation is available to inference. Invalid structured output, timeout or provider rejection produces a labelled local response. Inspect test/review.test.js for the difference between testing a guard and proving that no model will ever hallucinate.

## Inspect the interface

The design review opened Linear, Vercel, Stripe, incident.io, Awwwards, Godly, Codrops, Mobbin, React Bits, Aceternity UI and Magic UI. Useful patterns included concise headline hierarchy, restrained product previews, expressive signal graphics, grid-aligned examples and component-level interaction. OpsMind uses its own layered signal paths, process narrative and operational palette. See frontend/src/styles.css for global tokens and frontend/src/console.css for the workspace.

In frontend/src/Public.jsx, CSS sticky positioning holds a single scene while ScrollTrigger maps progress to one of eight steps. There is no custom scroll wheel handler. React updates only when the stage changes. Effects clean up the animation context. Reduced motion exposes direct controls. The landing page remains usable if the animation chunk fails. Transform and opacity avoid many layout costs, though repainting SVG and chart paths still costs time. Compare loaded bytes and frame timing before claiming an improvement.

## Exercises for maintenance

1. Add a fifth severity. List every schema, filter, report and test that needs updating.
2. Use two fresh local accounts to test a viewer invitation, promotion and removal. Predict which requests should return 401, 403 and 409 before running them.
3. Compare two saved runs, exclude a historical incident and run again. Explain why preserving old evidence matters.
4. Design a cursor for records with equal timestamps using the ID as a tie breaker. Describe how dashboard counts would stay accurate when the client has only one page.
5. Explain why a successful PostgreSQL readiness query and a successful Groq response cannot establish a production service-level objective.

## Follow a request through the edge

Start at [wrangler.jsonc](../wrangler.jsonc). An edge location serves immutable assets close to a visitor. A navigation to /demo/incidents/INC-042 needs the application shell so React can interpret the path. A fetch for /api/demo/state must get JSON, even on an error. The run_worker_first rules separate these paths. Pages can also serve a SPA, but Workers Static Assets keeps the routing rules, proxy code and frontend version together for rollback.

[The full proxy](../edge/worker.js) builds a new header set, checks the origin and attaches a private secret. The browser sends a host-only cookie to one HTTPS origin. The API can therefore avoid cross-site cookies. [Preview](../edge/preview.js) serves only the simulation via staging. The release proxy must never fall back to that service for account requests.

## Why keep Node for Express?

A serverless function may serve an unrelated user on a reused isolate or start cold. Its memory is neither private per visitor nor guaranteed to survive a second request. A traditional Node service has a longer process lifetime and can keep a small connection pool. Its memory still disappears across restarts.

Cloudflare supports [Express](https://developers.cloudflare.com/workers/tutorials/deploy-an-express-app/) with Node compatibility. Compatibility and CPU budget are separate questions. On Linux, start `npx wrangler dev --local -c tooling/probe.jsonc --port 8795` alone, then run `node tooling/bench.mjs`. The probe derives 64 bytes with scrypt N=32768, r=8 and p=3. Local workerd process CPU deltas were 500, 460 and 400 ms for wall times of 526, 488 and 427 ms. Process ticks are approximate and include overhead. These are local runtime measurements, not Cloudflare billing telemetry. They leave no reasonable margin for the 10 ms Free limit. The application keeps its hashing settings on Node. Waiting for network I/O and spending CPU cycles on password derivation have different costs.

## Connections and migration

In [db.js](../backend/db.js) a transaction borrows one client from a four-client pool until commit or rollback. The planned Neon pooled endpoint uses PgBouncer to reuse server connections between transactions. Keep all queries that rely on a row lock on the same client. Avoid session-scoped settings through a transaction pool. Use the direct endpoint for migrations. [Hyperdrive](https://developers.cloudflare.com/hyperdrive/) can pool and accelerate SQL from Workers. Here the Worker only speaks HTTPS, so adding Hyperdrive would have no SQL client to serve.

Read [the additive migration](../backend/migrations/001-platform.sql). A name can change. A service ID remains stable. Backfill links only when one service in the same workspace matches. Historical investigation snapshots stay unchanged. Try a duplicate import in [platform.test.js](../test/platform.test.js) and check why the transaction leaves no partial data. See [the runbook](DEPLOYMENT.md) for encrypted custody and restoring into an empty workspace.

## Strong consistency at security boundaries

An eventually consistent replica might still accept a session just revoked elsewhere. Each protected request uses the primary database for membership and expiry. Revocation affects subsequent requests. In-flight operations can still finish. Notification receipts use a membership foreign key. The demo locks a separate simulation row before changes. Webhook uniqueness is enforced by the records primary key in the same transaction as incident creation.

In [abuse.js](../backend/abuse.js), two simultaneous requests for the last quota slot contend on the same counter. The conditional update admits only one. External AI reserves 10 per user, 30 per workspace and 100 globally in fixed 24-hour windows. All three counters commit together. Free Durable Objects can coordinate updates, but a separate coordinator would complicate the existing PostgreSQL transactions. Turnstile complements these counters. The public widget obtains a short-lived token and the server checks success, hostname and action with a private key. It cannot verify email ownership.

## Practice a release

Trace the dependency graph in [verify.yml](../.github/workflows/verify.yml). Both workspace builds and the test job must pass. The deployment gates keep credentials out of pull-request jobs. The release waits for the backend commit before switching the edge. Roll back an incompatible Worker version and verify X-Ops-Edge-Version. Code rollback cannot undo a write or recover deleted data. Database recovery requires its own tested procedure.

## Follow one Atlas lesson

See the [Atlas catalog and authoring guide](ATLAS.md) for all lesson IDs, model assumptions, animation steps and local checks.

Start at shared/library.js. Each lesson has four named nodes, a symptom, evidence, cause, verification, fix and code. In frontend/src/atlas/Scene.jsx the clock advances from animation frame timestamps scaled by playback rate. An observer subscribes visible scenes. Hidden pages stop rendering. The scheduler prioritizes the player and limits narrow screens to one active animation. snapshot maps the absolute time to the current stage and slot count. Scrubbing sets that same time directly. A deadlock shows opposite waits while a scan reveals examined rows and a stampede shows fan-out. To add a mechanism, add its case and test normal, failure and recovery states at fixed times.

Search ranks literal log matches first and weights titles, technologies and symptoms locally. backend/queries.js uses a workspace predicate before returning full-text or exact matches. shared/recall.js restricts retrieval to eligible resolved history supplied by that workspace. shared/advice.js binds references to canonical records. Unknown citations invalidate the response. AI never receives a command executor. The contextual guide selects local lesson answers or sections of an already validated investigation. It cannot issue arbitrary queries or change access scope.

The active console owns a small in-memory cache with a 15-second freshness period. It shares pending requests, prefetches focused reports and revalidates on focus. Mutation or workspace change clears entries. Logout unmounts the console. Personal learning queries use the session UID independently of workspace membership. Shared operations use membership, roles and workspace-qualified PostgreSQL queries. See UNIFIED.md for the isolated static deployment and database-backed release paths.

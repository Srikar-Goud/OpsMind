# OpsMind deployment

For the unified branch, follow [the preview and migration runbook](UNIFIED.md) first. The rest of this file covers the existing Cloudflare and Node environments. Apply through migration 003 and grant the runtime role access to learning and password_resets as well as previous tables before cutover.

[Public synthetic preview](https://opsmind-portfolio-preview.nemurisrikargoud.workers.dev/) · [Original staging](https://opsmind-v2-staging-cb51.onrender.com/) · [Cloudflare branch](https://github.com/Srikar-Goud/OpsMind/tree/feature/opsmind-v2-cloudflare)

## What runs today

The preview Worker serves Vite assets and forwards a small list of simulation requests to the 2.0 Render service in Oregon. Only the simulation cookie crosses that boundary. The Worker checks the public origin before translating a browser write to the fixed upstream origin. The simulation resets on origin restart or eviction. Accounts, webhooks and real providers are unavailable through preview. Its health check cannot verify a future Neon connection. The full configuration below requires separate provisioning.

## Controlled cutover

1. Confirm a dedicated **Free** Singapore Neon project, region aws-ap-southeast-1. Choose PostgreSQL 17 and 0.25 CU with scale to zero. Do not reuse unrelated databases. Use a private operator shell with the direct owner connection in MIGRATION_DATABASE_URL, TLS verification enabled. Run `npm run migrate -- --dry-run`, review the result, then `npm run migrate`. The script takes a transaction advisory lock. Apply again only for an intentional schema check or release. The runtime does no hosted DDL.
2. Use a separate login without object ownership or schema creation privileges. Grant schema usage and SELECT, INSERT, UPDATE and DELETE on the application tables, with SELECT only on platform_migrations. Use the Neon pooled endpoint with sslmode=verify-full for DATABASE_URL. Never grant the app access to another application schema.
3. Create a separate free Singapore Node 24 service using [render.yaml](../render.yaml). Set NODE_ENV=production. APP_ORIGIN must match the exact HTTPS Worker origin without trailing slash. Supply EDGE_SECRET with at least 32 random bytes in both services. Set TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY from the managed widget for opsmind-portfolio.nemurisrikargoud.workers.dev. Register only after siteverify succeeds. Optional private settings are AI_PROVIDER=groq, GROQ_API_KEY, GROQ_MODEL and AI_WORKSPACES containing specific synthetic workspace UUIDs. Leave AI disabled by default. Never put secrets into Vite, the repository, CLI arguments or logs.
4. Keep the Render health check on /healthz to avoid waking Neon on idle probes. Check /readyz once during deploy for schema and connection readiness. RENDER_GIT_COMMIT or RELEASE_SHA identifies the backend. The Worker adds X-Ops-Edge-Version and samples observability at 10%. Keep request URLs free of personal data.
5. Build from a clean checkout with Node 24. Run npm ci, npm run lint, npm run build, npx playwright install chromium, npm test, npm audit and npx wrangler deploy --dry-run. Use Wrangler's encrypted secret prompt for EDGE_SECRET. Deploy the default environment with `npx wrangler deploy --var "API_ORIGIN:$API_ORIGIN" --keep-vars` using the HTTPS Node origin. Confirm the configured hostname and check direct Node API access returns 403. Full release requires a valid human challenge, two synthetic workspaces, membership denial and revocation, an eligible AI request, an ineligible request and unchanged records after redeployment.
6. For the temporary preview only, run `VITE_DEMO_ONLY=true npm run build:frontend` then `npx wrangler deploy --env preview`. Test with `QA_EDGE=https://opsmind-portfolio-preview.nemurisrikargoud.workers.dev node tooling/edge-smoke.mjs`. Rebuild normally before deploying the full environment.

## Data custody

Render currently reports database expiry on **23 January 2027 at 16:25 UTC**. It has no automatic free backup. Its external allowlist is empty. Inventory users, spaces, incident descriptions, logs, evidence and audit history in a trusted private environment before import. Test domains alone do not prove synthetic provenance. Keep the original service and database until removal is explicitly approved.

For a private snapshot use PostgreSQL 17 client tools and age. Select a TLS-verified source via PGSERVICE and a mode-0600 password file, set AGE_RECIPIENT to an offline public recipient and PRIVATE_BACKUPS to a private directory outside the repository. Run `tooling/archive.sh`. It streams a custom dump into encryption, excluding session, invite, hook, simulation and budget contents. It can still contain sensitive material including password hashes. Keep the recovery key separate. Check the archive with `age -d -i "$KEYFILE" "$ARCHIVE" | pg_restore --list >/dev/null` and rehearse restoring into a disposable private database. Never upload it to a public bucket or CI artifact.

Only import independently reviewed synthetic records. From a private restored 2.0 snapshot, extract a single workspace as JSON using the records projection in backend/queries.js, excluding deliveries. Use version 1 and a records array. Do not include user, membership or session tables. Review actor IDs, evidence, free text and logs offline. Set TARGET_WORKSPACE to a fresh workspace. Pipe the reviewed JSON into `node backend/restore.js` for a transactional rehearsal, then repeat with --apply-reviewed-synthetic only when verified. The tool checks the envelope, record types and destination, not the semantic truth of input. It rejects duplicate keys. Check counts, service links and immutable references. If the original contains only throwaway QA rows, seed the simulation from source instead. backend/import.js remains the independent legacy incident importer.

## Releases and rollback

.github/workflows/verify.yml runs separate builds and verification on pull requests and selected pushes. Configure environment-scoped CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, and set repository variable PREVIEW_ENABLED=true to publish the feature branch preview. Restrict the production environment to main and require review where available. Only after approval, point the **new** Render origin at main, set production API_ORIGIN and secret RENDER_DEPLOY_HOOK, and enable repository variable RELEASE_APPROVED=true. Apply reviewed migrations before an approved merge. The workflow waits for the requested backend SHA before releasing the Worker. No merging is automated.

Disable deployment gates during rollback. Inspect `npx wrangler deployments list --env preview`, then run `npx wrangler rollback VERSION_ID --env preview`. Omit --env preview for the full Worker. Verify the version header and nested navigation. Roll the new Render origin back to its previous compatible commit independently. Keep additive schema in place. Only use `npm run migrate -- --rollback` when retiring the 2.1 backend because it removes the readiness marker. It preserves data. Recover data into an isolated branch from a verified snapshot, reconcile writes and change the connection only after review.

## Free-plan boundaries

| Service | Limit and consequence |
|---|---|
| [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) | 100,000 dynamic requests/day, 10 ms CPU per request, 20,000 assets per version. Direct static asset requests are free. A platform rejection may occur before the Worker runs. |
| [Turnstile Free](https://developers.cloudflare.com/turnstile/plans/) | Up to 20 widgets. Tokens are single-use and expire after five minutes. Verification errors block signup. |
| [Neon Free](https://neon.com/docs/introduction/plans) | 100 CU-hours, 5 GB egress per project monthly, 1 GB Postgres per project and 20 GB total. Instant restore covers up to six hours or 1 GB of changes. Exhaustion can interrupt writes or availability. |
| [Render Free](https://render.com/docs/free) | 750 shared instance hours per workspace monthly. Two busy services can exhaust this allowance. Idle sleep after 15 minutes, ephemeral disk and cold starts. |
| [Hyperdrive Free](https://developers.cloudflare.com/hyperdrive/platform/pricing/) | 100,000 queries/day. Not provisioned because the Worker opens no database connections. |

No artificial keep-alives. Retry safe reads after a 503. Check state before retrying writes. Respect quota responses. Only opt into Groq with a free account and provider limits. Budget reservations can count failed attempts.

## Google sign-in

Create a Google OAuth **Web application** client. Configure these exact values in the Google Cloud console. The production address is the planned full Worker. The synthetic preview and the backend origin must stay out of the OAuth redirect list.

| Environment | Authorized JavaScript origin | Authorized redirect URI |
|---|---|---|
| Development | `http://localhost:5173` | `http://localhost:5173/api/auth/google/callback` |
| Production | `https://opsmind-portfolio.nemurisrikargoud.workers.dev` | `https://opsmind-portfolio.nemurisrikargoud.workers.dev/api/auth/google/callback` |

Use the origin column as APP_ORIGIN without a trailing slash. The backend generates the redirect from this fixed value. Vite forwards /api to Express during npm run dev. Use localhost consistently. The full production Worker forwards the callback and allows only fixed same-origin return paths. Keep callback query strings out of access logs.

Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET only in the root ignored .env for local Express and the private Node service environment for hosting. Rotate any client secret shared through chat or source control. Restart Express after configuration. Avoid VITE_ prefixes. No client credentials belong in Workers Static Assets or Worker variables. Without both settings the UI hides Google and the endpoints return 503.

Run npm run migrate with MIGRATION_DATABASE_URL before updating a hosted server. Grant the runtime role access to google_accounts and google_flows. Local PGlite applies the additive tables on startup. Leave Turnstile enabled for registration. If Google consent is in testing mode, add test users in the Google console.

New users choose **Sign up with Google** on /register. This creates a separate private workspace using the verified Google identity. Existing password users sign in normally and open **Profile → Link Google account**. Confirm the password, then select the Google account with the same verified email. Future logins use **Sign in with Google**. Revoking an OpsMind session does not sign the browser out of Google.

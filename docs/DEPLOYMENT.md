# Staging operations

[Staging](https://opsmind-v2-staging-cb51.onrender.com/) · [Render service](https://dashboard.render.com/web/srv-dcmkljui0phs738rhmc0) · [Render free-tier terms](https://render.com/docs/free)

The staging web service and PostgreSQL 17 database are both free resources in Oregon. The database uses the private connection supplied by Render. External access remains disabled. No Atlas instance, Cloudflare resource or second hosted database was added.

**This is temporary staging.** Render reports expiry on 23 January 2027 at 16:25 UTC. The free database has 1 GB storage, no backups, and becomes inaccessible after 30 days. Render documents a further 14-day grace period before deletion. Do not depend on recovery. Free web services sleep after 15 idle minutes and share a 750-hour monthly workspace allowance. The filesystem is ephemeral. Cold starts and exhausted quotas can interrupt testing.

## Environment

| Variable | Where and why |
|---|---|
| NODE_VERSION, NODE_ENV, PORT | Node 24, production mode on Render, platform-assigned port. Local default 8787 |
| DATABASE_URL | Required in production. Blueprint resolves the existing database connectionString |
| RENDER, RENDER_EXTERNAL_HOSTNAME | Platform-provided proxy and HTTPS origin settings |
| APP_ORIGIN | Optional exact origin if a custom domain is adopted |
| PGDATA_LOCAL | Local embedded data directory only |
| AI_PROVIDER, AI_WORKSPACES | Provider selection and comma-separated production workspace UUID allowlist |
| GROQ_API_KEY, GROQ_MODEL | Private Groq settings for explicitly authorized workspaces |
| OPENROUTER_API_KEY, OPENROUTER_MODEL | Optional alternative provider, not tested in staging |

Keys belong in private service settings only. Staging Groq access was constrained to the synthetic verification workspace. A normal registration cannot enable it. The workspace admin must also opt in. The public demo always uses local simulation.

## Deploy and verify

1. Run the suite in TESTING.md. Push the feature branch. Do not merge to deploy staging.
2. Use the existing Render Blueprint. Its render.yaml references a database by name. In a different workspace provision one private PostgreSQL database first and update that reference. Inspect plans and costs before applying. This staging Blueprint has auto-sync and service auto-deploy disabled.
3. Deploy the tested branch revision manually. Build with npm ci --include=dev followed by npm run build. Start with npm start. Startup runs idempotent DDL from backend/schema.sql. Future destructive schema changes require versioned migrations and a restore plan.
4. Confirm /healthz and /readyz. Test a fresh synthetic session, reload /app/incidents/{id}, restart or redeploy, then verify the original session and record. A successful health check alone proves neither isolation nor provider access.
5. For an incident, inspect sanitized errors, deployment status and database readiness. Revert to the previous known-good Render deployment only after checking schema compatibility. No branch history rewrite is necessary.

## Legacy import

Run from a trusted operator environment with the target database selected. Review the source offline and remove all real secrets, synthetic records and cross-workspace content. The utility checks owner membership and rejects known seed IDs or descriptions, duplicates and invalid resolutions. It cannot infer the origin of arbitrary data.

```sh
node backend/import.js FILE WORKSPACE_ID OWNER_ID
node backend/import.js FILE WORKSPACE_ID OWNER_ID --apply-reviewed
```

The first command validates without inserting records. The second imports at most 500 incident records in one transaction. Legacy user assignments and investigation blobs are deliberately excluded. Apply only after explicit review. No automatic import runs at startup.

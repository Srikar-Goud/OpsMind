# Unified preview and release runbook

## Two execution contexts

The static portfolio entry runs the same React router and educational components as the full workspace. Vercel and Netlify build with VITE_DEMO_ONLY=true and expose no backend. The sign-in path reports unavailable, and the demo makes no provider or database requests. Use synthetic inputs only. sessionStorage retains simulation state and study progress for the tab. The quick draft lives only in component memory and omits the log field. Reset clears the synthetic state. Public shares use /demo/lesson/<slug>, even from an authenticated lesson.

The authenticated product still requires an Express 5 Node process and PostgreSQL. backend/index.js serves the built frontend and /api locally. Production places the existing Cloudflare Worker in front of the private API. Preserve the edge secret, exact origin, client-IP forwarding, Turnstile checks, scrypt settings and HttpOnly cookies. Do not point the static preview at a separate cross-site cookie domain.

[Vercel Express](https://vercel.com/docs/frameworks/backend/express) supports a single function, with a standard 250 MB uncompressed bundle limit. It is not a drop-in deployment of this process. The server expects a trusted edge header, and optional recovery sends mail after the response. A serverless conversion would need trusted IP forwarding, verified function lifetime and cancellation handling. No authenticated function deployment is asserted. [Hobby](https://vercel.com/docs/plans/hobby) lists 4 active CPU hours, 360 GB-hours of provisioned memory, one million invocations and 100 GB fast transfer. Use an eligible personal portfolio account only. [Netlify Free](https://www.netlify.com/pricing/) lists a 300-credit cap. Do not enable paid overages. Recheck plan eligibility before linking a target. This branch provisions no database or site.

## Reproduce

Use Node 24. Browser tests default to Playwright Chromium. Set CHROMIUM_PATH for a locally installed Chromium.

```sh
npm ci
npm run dev
# In a separate run
npm run lint
npm run build
npx playwright install chromium
npm test
npm audit
npx wrangler deploy --dry-run
# Static workflow in one terminal
VITE_DEMO_ONLY=true npm run build:frontend
npm exec -w frontend -- vite preview --port 4173 --strictPort
# In another
node tooling/atlas.mjs
```

Rebuild normally before npm start. For an authorized preview run one of the following at the repository root. Verify the selected free team and project first. Neither command requests a production release.

```sh
npx vercel login
npx vercel link
npx vercel deploy
```

Or use Netlify with a connected free site.

```sh
npx netlify-cli login
npx netlify-cli link
VITE_DEMO_ONLY=true npm run build:frontend
npx netlify-cli deploy --no-build --dir frontend/dist
```

Check /demo/lesson/pool on a fresh tab, confirm the static login notice and verify zero API calls. Preview rollback means returning to the previous immutable preview URL. No DNS or existing Worker change is needed. Keep both prior deployments until separately approved.

## Full workspace configuration

See .env.example and DEPLOYMENT.md for the Worker and Node topology. Use the dedicated OpsMind Neon project only. Runtime DATABASE_URL should use a limited pooled login. Operator-only MIGRATION_DATABASE_URL should be direct. Set APP_ORIGIN, EDGE_SECRET and TURNSTILE_SITE_KEY / TURNSTILE_SECRET_KEY privately on Node. Set API_ORIGIN and the matching EDGE_SECRET on the Worker. AI_PROVIDER, AI_WORKSPACES and GROQ_API_KEY or OPENROUTER_API_KEY are optional. Keep the AI allowlist empty until separately verified.

Google uses server-only GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. Local origin http://localhost:5173 maps to http://localhost:5173/api/auth/google/callback. The intended full Worker origin https://opsmind-portfolio.nemurisrikargoud.workers.dev maps to https://opsmind-portfolio.nemurisrikargoud.workers.dev/api/auth/google/callback. Register only verified origins. The static preview has no OAuth callback. Replace any credential previously shared in a chat. Optional RESEND_API_KEY and RECOVERY_FROM require a verified sender and an HTTPS APP_ORIGIN. Recovery is email-only for password accounts, with a 15-minute single-use code in a fragment, digest storage, per-IP and per-address limits and session revocation. No live mail was sent.

## Data custody and rollback

Back up privately using tooling/archive.sh or an encrypted PostgreSQL dump before any schema change. Test restoration in a separate dedicated database. Do not export secrets to public artifacts. Run npm run migrate -- --dry-run then npm run migrate with the direct operator connection. Migration 003 adds learning and recovery tables, a search index and a readiness marker. Retry is safe. Schedule the index build outside peak writes. Roll back the application to the prior Node revision and Worker version while retaining additive tables. Do not use the legacy 001 rollback as a downgrade for 003.

Do not copy private accounts, OAuth identities, sessions or test users. Confirm source inventory is synthetic and map every approved source to an explicitly authorized empty workspace and owner. For old JSON run node backend/import.js FILE WORKSPACE_ID OWNER_ID first, then append --apply-reviewed only after review. That importer rejects duplicates and seed overlap. For the versioned workspace export set TARGET_WORKSPACE to the approved empty destination and run node backend/restore.js < reviewed.json. The default transaction rolls back. Append --apply-reviewed-synthetic before redirection to commit. Exact replay accepts matching IDs, timestamps and JSON. Partial overlap or conflicts abort. Verify returned count against the reviewed manifest and check ownership and history through the API. On unexpected results isolate the destination and restore the private pre-import snapshot to a separate database before switching. No external data transfer occurred in this change.

## Reference notes

The supplied 1920 × 1080 silent 60 Hz video lasts 13 seconds. Sampled frames showed normal requests at 0 and 2.5 seconds, a full pool around 5, upstream error and log evidence at 7.5, resizing by 10 and recovery at 12.5. The original SVG follows that timing with a responsive two-row diagram on narrow screens. The preview crossfades to the first frame. The full player retains recovery. Text explains capacity constraints before suggesting the synthetic 20 to 50 change.

The course pages at designed-to-scale.vercel.app and systemdesignvisualized.com and the repository descriptions of ravichow/system-design-labs and pronzzz/conduit informed the separation between a lesson and a clock-driven simulation. The old sysarch URL resolved to a different repository name. Flowframe was unreachable. GSAP Flip is used for the theatre. Linear and incident.io were secondary references for compact navigation and incident details. No external interface, sample code, asset or video was copied from those sites. The repository uses npm-distributed libraries and self-hosted font packages under their respective licenses. SVG suffices for every current diagram, with no WebGL dependency or photographic scene.

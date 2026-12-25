# OpsMind — Incident Atlas

## Unified edition

Start in Incident Atlas. Its 24 public lessons work even in an empty workspace. Use the search bar to find a symptom, open a walkthrough, pause at a failure and compare recovery with the original configuration. Playbacks, bookmarks and local answers in the demo need no provider. The public demo uses synthetic tab data. Use synthetic input only.

See [branch decisions](BRANCH_AUDIT.md), [the unified runbook](docs/UNIFIED.md) and [the learning guide](docs/LEARNING_GUIDE.md). Older staging links below represent previous releases.


OpsMind helps responders investigate an incident, compare it with resolved history and record the human decision. It cannot run remediation commands. The Cloudflare preview exposes only a synthetic simulation. Account features require the separate PostgreSQL deployment. Use synthetic data only.

[Cloudflare portfolio preview](https://opsmind-portfolio-preview.nemurisrikargoud.workers.dev/) · [2.0 staging](https://opsmind-v2-staging-cb51.onrender.com/) · [Public simulation](https://opsmind-v2-staging-cb51.onrender.com/demo) · [Release review](docs/RELEASE_REVIEW.md)

## Run it

Use Node 24 with npm. No secret is needed locally. From a fresh checkout run the following.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies /api to the local API on port 8787. For the same-origin build stop dev first, then run the following.

```sh
npm run build
npm start
```

Open http://127.0.0.1:8787. A single local process owns the embedded PostgreSQL directory under backend/data/pg. Never commit that directory. Production requires a managed PostgreSQL connection. See [.env.example](.env.example) for variable names.

## Explore

1. Scroll through the payment simulation. Choose a stage or scrub the timeline. Choose **Try live demo**, then Overview and INC-042.
2. Scrub the replay, expand Evidence, inspect the linked resolution and use Back. Investigate again to compare runs. Marking a suggestion verified records a human judgement only.
3. Register to create an empty workspace. Create an incident, acknowledge it and start investigation. **Investigate incident** creates a saved report without changing incident status.
4. Record mitigation, monitor, resolve and record what worked. Open a related incident with the same service to see local retrieval. Use **Memory** to inspect grouped outcomes.
5. Use **Settings** for invitation codes, role changes, workspace switching and retrieval choices. Use the profile icon to change name, revoke other sessions, adjust motion or sign out. Ctrl/Cmd+K opens search.
6. Add a service, then another that depends on it. Associate a runbook using the same exact service name as an incident. Track steps from the detail screen. Configured health is manual.

## Engineering guide

- [Architecture and data flow](docs/ARCHITECTURE.md)
- [Security model and permission matrix](docs/SECURITY.md)
- [API contract](docs/API.md)
- [Local and staging deployment](docs/DEPLOYMENT.md)
- [Reproduce the checks](docs/TESTING.md)
- [Learning guide and interview exercises](docs/LEARNING_GUIDE.md)
- [Implementation checkpoints](docs/IMPLEMENTATION.md)

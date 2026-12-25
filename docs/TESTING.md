# Verification

Use Node 24 and a disposable local environment.

```sh
npm ci
npm run lint
npm run build
npx playwright install chromium
npm test
npm audit
npm audit --omit=dev
git diff --check
```

The verified Linux run used CHROMIUM_PATH=/usr/bin/chromium and CAPTURES pointing outside the checkout. Build first. Browser tests use the compiled site. Leave QA_TARGET unset to use the local test server. Setting QA_TARGET to a real service would create test accounts there. Do not point it at production. Leave SKIP_AXE unset for release runs.

- test/access.test.js starts an isolated server on port 18912, uses a temporary on-disk PostgreSQL directory and restarts the process. It tests missing credentials, origin/header refusal, invite reuse, roles, member removal, invalid assignment, revocation, expiry, tenant boundaries, duplicate concurrency, status progression, evidence history, retrieval exclusion, service dependencies, versioned runbooks, completion, webhook rotation, idempotency and demo boundaries.
- test/review.test.js checks unknown references, canonical excerpts, a simulated provider rejection and invented inline IDs in response to an untrusted description. These are guard tests. An actual language model can still misinterpret evidence.
- test/browser.test.js starts the app on port 18913 with disposable in-memory storage and drives Chromium at 390, 768 and 1440 pixels. It includes reduced motion at 768 px, Escape and Ctrl+K. It fails on overflow in the inspected states, uncaught errors or axe findings. Eight scans per width cover the home page, demo overview, expanded evidence, service map, runbooks, analytics, settings and registration. Playwright bypasses CSP only for scanner injection. The staging checks use ordinary browser CSP.
- Manually check real assistive technology, Safari, Firefox, physical touch devices, high zoom, long translated text and a large workspace before broad release. Use separate sessions for accounts in different workspaces. Confirm that changing the requested workspace never changes membership.

## Interpreting metrics

Use a fresh Chromium context per load, the built same-origin server and a 900 px viewport height. Observe largest-contentful-paint and unexpected layout-shift entries for about three seconds after the hero appears. Repeat three times per width. The reported shift sum covers this observation window. It is not a full-session field measurement. Inspect animation-frame intervals independently. No lab metric here establishes real-user INP.

The dashboard filters on incident creation date. Active excludes resolved records. Critical means active P1. MTTA averages time from creation to first acknowledgment for records with an acknowledgment. MTTR averages time from creation to latest resolution for currently resolved records. Both round to minutes. Missing samples display a dash. Trends use UTC, omit days without a recorded incident and show up to fourteen active dates. Root causes group exact strings. Category bars display up to eight groups. Authenticated metrics are aggregated in PostgreSQL over all matching incidents. Demo metrics use its bounded dataset.

## 2.1 focused checks

- test/access.test.js also checks pagination over 510 archived records, deep links, concurrent edits, owner export and deletion, read receipts and service IDs.
- test/platform.test.js covers migration, rollback, synthetic import failure, quota transaction boundaries and mocked Turnstile verdicts.
- tooling/check-provider.mjs sends a synthetic request using a privately supplied GROQ_API_KEY only when run explicitly. Never include it in ordinary CI or public demo traffic.
- tooling/edge-smoke.mjs defaults to the full local Worker on port 8799 and checks direct origin denial on port 18920. Use QA_EDGE with the synthetic preview to test its smaller surface. The remote path creates no account.

The 2.0 release review is historical. See the [current deployment notes](DEPLOYMENT.md) for active boundaries.

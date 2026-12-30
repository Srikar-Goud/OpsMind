# OpsMind 2.0 release review

**Recommendation: keep synthetic staging available, hold production.** No approval or merge. The tested and deployed application commit is [5608937](https://github.com/Srikar-Goud/OpsMind/commit/56089375144fa2dab998dffc35ec6f5d3b57325e). The implementation branch starts at the reviewed 3443bbb prototype, including the earlier cbb02e6 fixes. Its original upstream tree matched main at 4755353.

[Landing](https://opsmind-v2-staging-cb51.onrender.com/) · [Demo](https://opsmind-v2-staging-cb51.onrender.com/demo) · [Protected app](https://opsmind-v2-staging-cb51.onrender.com/app) · [Database readiness](https://opsmind-v2-staging-cb51.onrender.com/readyz)

## Findings and disposition

| Priority | Evidence and action |
|---|---|
| Critical, previously open | Replaced unauthenticated shared JSON APIs with server sessions, workspace-qualified SQL, role gates, verified member assignment, separate public simulation and cross-workspace denial tests. The prior shared Hindsight bank is disabled. |
| High, release blocker | The free PostgreSQL database expires 23 January 2027 at 16:25 UTC. No backups or tested recovery. Web instance can sleep and usage quotas are shared. Provision durable storage and verify restore procedures before real use. |
| High, release blocker | No verified email or recovery service. Registration success can reveal address availability. No account MFA, distributed abuse controls or independent penetration test. Require identity hardening and security review before exposing real workloads. |
| High, release blocker | Historical snapshots and incident text persist. No automated retention or erasure, comprehensive secret detection or immutable external audit archive. Redaction is heuristic. Do not use production logs. |
| Medium | Latest 500 records per category drive the UI. Paging, charts and CSV operate within that window. Notifications are an activity-derived inbox refreshed on load and mutations. No push or independent read state. |
| Medium | Graph layout suits small service sets. Health is manually configured. Exact service-name matching can detach a runbook or history after renaming. No live discovery or multi-service blast-radius inference. |
| Medium | No real-user INP data, long-run load tests, physical-device profiling, independent assistive technology audit or cross-engine results. No WCAG certification. |
| Low | The original landing route was a dashboard. The new public narrative costs more initial JavaScript. Its lab medians met the target on the tested paths. Cold starts can exceed it. |

## Feature verification

| Area | Implementation and coverage |
|---|---|
| Public site and motion | Original signal illustration, GSAP scroll progress, eight simulated scenes, responsive navigation, product links, FAQ and reduced motion. Recorded the eight-step progression in local Chromium. |
| Accounts and teams | Registration, login, logout, cookie revocation, expiry, profile, workspace creation, membership, invitations, roles and owner removal. Email reset and Google sign-in omitted without provider configuration. |
| Incidents | Revision-aware editing, severity, tags, owner, logs, acknowledgment, investigation, mitigation, monitoring, resolution, reopening, timeline and text summary export. Normal lifecycle exercised in browser and API tests. Reopening and export were not independently exercised in the browser. |
| Evidence and learning | Saved runs, side-by-side comparison, local ranked evidence, immutable source excerpts, human decisions, grouped outcomes and exclusion from future retrieval. No remediation executor. Prose can contain unsupported claims even when references are valid. |
| Providers | Groq returned three validated suggestions in a synthetic allowlisted workspace on the deployed revision. Workspace opt-in turned back off. OpenRouter was not verified. External memory was deliberately disabled for tenant safety. |
| Operations | Play/pause, scrub and playback speed on stored events. SVG service graph and text alternative. Runbook editing, revision history and manual step completion. Tested service creation, dependencies, versioning and completion, without exhaustive gesture or layout coverage. |
| Insights and integration | Dashboard and analytics from stored records. CSV export and date filters. Signed-in integration controls, bearer-authenticated webhook, unique delivery key, accepted delivery history and rotation. No external monitoring integrations or rejected delivery log. |
| Demo | Five synthetic scenarios, deterministic advice, independent cookie and bounded memory. No demo database writes or paid AI calls. Reset and persistence across a page reload tested. |

## Actual evidence

- The original suite passed 5/5. The replacement suite groups broader assertions into four tests. The final run passed four, failed zero and skipped zero in 79.73 seconds. ESLint, production build, full npm audit, runtime npm audit and whitespace checks passed. Vite built in 401 ms. Entry JS 193.83 kB, 64.91 kB gzipped. Console JS 33.71 kB, 10.67 kB gzipped.
- Chromium workflows at 390, 768 and 1440 px passed. All 24 axe scans passed. Early findings included out-of-order headings, mismatched accessible names, a toast role and link styling. Corrected and rerun. No uncaught page errors or width overflow in these inspected states.
- A dry run and an explicit import of one synthetic record into a disposable embedded database succeeded. Reopening the database showed exactly one persisted incident.
- The staging server returned 200 for liveness and database readiness. A synthetic account retained its original cookie and incident across redeploys. Refreshing /app/incidents/QA-100 succeeded in that session. Anonymous access returned 401. A separate account received 403 for both foreign state and investigation. Production cookie flags were Secure, HttpOnly and SameSite=Lax. Both sessions returned 401 after logout.
- None of the supplied API key values matched the inspected source, Git history, docs or compiled assets. This limited check cannot exclude every secret format or verify third-party log retention.

## Performance measurements

Median of three fresh Chromium contexts per viewport, no artificial throttling. The baseline uses the prior local dashboard. The current root is a new page, so the comparison includes added content and motion. The layout-shift measurement covers the initial observation period.

| Width | Baseline local LCP / shift | New local LCP / shift | Hosted LCP / shift |
|---|---|---|---|
| 390 px | 384 ms / 0.007 | 480 ms / 0.003 | 1,972 ms / 0.0055 |
| 1440 px | 424 ms / 0.021 | 600 ms / 0.002 | 1,976 ms / 0.0027 |

All six hosted measurement runs were under 2.5 s LCP and 0.1 layout shift. A separate mobile connectivity check recorded 2,672 ms LCP. The target is not guaranteed. In the hosted runs, 8 of 580 mobile and 18 of 551 desktop frame intervals exceeded 33.5 ms, including startup. No claim of sustained 60 FPS, field INP or Lighthouse score.

See [testing](TESTING.md), [security](SECURITY.md) and [operations](DEPLOYMENT.md) for reproducible checks and release constraints.

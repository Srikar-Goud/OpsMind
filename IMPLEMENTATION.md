# Delivery checkpoints

0. Verified 3443bbb includes cbb02e6 and the same upstream tree as main at 4755353 before QA fixes. Created feature/opsmind-v2-production without merging. Original tests passed 5/5. Prior median local LCP 384/424 ms at 390/1440, CLS .007/.021. Reviewed the prior report, README, test code and screenshots.
1. PostgreSQL schema, cookie sessions, role gates and invitation transactions implemented. Access test passed including restart persistence, cross-workspace denial and revocation.
2. Public site, simulated scroll story, access forms and shell built. Inspected 11 design references and rendered desktop and mobile heroes. Navigation to sign-in passed.
3. Dashboard, CSV, incident lifecycle, scoped local evidence, immutable runs and decisions built. API integration passed including concurrent duplicates, invalid transitions, unauthenticated and foreign endpoint denial.
4. Replay, dependency map, runbook history, activity and authenticated idempotent webhook implemented. Build, lint and endpoint tests including rotation and duplicate delivery passed.
5. Isolated bounded in-memory simulation, explicit provider allowlist, dry-run importer and access hardening implemented. Access and expiry tests passed. Browser workflows passed across three widths before final accessibility checks. npm audit clean.
6. Free same-origin Render service and private PostgreSQL deployed. Synthetic account, session, nested route, real Groq response, persistence, isolation and logout verified. All four suites and 24 axe scans passed. Production held for remaining controls in RELEASE_REVIEW.md.

Unified branch started from 172282c. Branch review complete. Reference sampled at 0, 2.5, 5, 7.5, 10 and 12.5 seconds. Preserve 20 to 50 synthetic example. Dedicated Neon unavailable.
24 educational records and shared SVG playback engine added. Interaction and responsive checks pending.
Shared browser recall, session-scoped simulation, authenticated learning and search, Atlas, theatre, landing, split login, incident editor and mobile layout integrated. API checks passed. First Chromium run exposed an exact-text history selector failure after login. Fixed the title markup and rerunning.
Added private learning, optional password reset with hashed one-time codes, cache invalidation, scoped prefetch, restore replay checks, static hosting configs and reproducible six-width Playwright checks. Earlier auth rerun passed. Browser-only workflow passed at six widths including all 24 lesson routes at 768px, with zero demo API requests. Final retest underway.
The original full run passed 13 tests before the stricter lesson enum. Its new unknown-lesson case exposed a 503 caused by the word timeout in the allowed values. Validation errors now return 400. Access and Atlas retest passed 3/3. Archive excludes transient recovery digests. PR #4 is draft. No external resources were modified except the feature branch and draft PR.

Final static validation passed at 320, 390, 768, 1024, 1440 and 1920 pixels with WebGL disabled. All 24 reduced-motion lesson routes opened. The 390px axe scans of home, Atlas, walkthrough and report returned no violations. Five-second Chromium player samples with parallel browser testing stopped showed 261 frames at 390px (16.8ms p95, four long tasks, maximum 241ms) and 298 at 1440px (16.7ms p95, no long tasks). Under parallel load earlier samples were slower. No universal frame-rate claim. The 79-second recording used synthetic data and no demo API requests. The last screenshot review found a wrapping Ask button, corrected with non-shrinking button sizing.
Premium refinement from 5cc7aa5. Verified all six comparison areas. Home and dashboard will use shared synthetic records. Removed the persistent lesson transport row, retained stage keyboard navigation and added looping with a last-frame crossfade. No changes to clock, snapshots, diagram components or educational records.

### Homepage and dashboard preview
- Built an original layered SVG infrastructure illustration, scroll-linked guided story, Atlas carousel and shared overview panels. Showcase seeds an independent synthetic snapshot and never reads saved workspace data.
- Replaced static access and public missing-route dead ends. Checked local 1440 and 390 hero renders. Next verify navigation, map, operations, static and server builds.

### Operational refinement
- Grouped navigation, added an accessible missing-route view, real counts, workspace and profile context, investigation queue, integration states, settings guidance, form examples and semantic dependency edges.
- Added scoped analytics reuse and layout-shaped placeholders. Browser check caught stale story offsets after lazy content loaded. Refresh the scroll bounds on content resize.

### Player review
- Compared the scene clock, diagram renderer and preview implementation byte for byte against 5cc7aa5. Shared data and backend remain unchanged. Moved hover controls out of the diagram after inspecting the 390px screenshot.
- Static checks passed at 320 and 390 including demo request isolation. The first concurrent run timed out in Chromium, so repeat focused workflows and measure frame pacing without parallel builds.

### Accessibility follow-up
- GitHub's 1440px overview scan detected two issues missed by smaller viewports. Included the incident count in the navigation link's accessible name and underlined the breadcrumb link. Static CI passed all six widths and sampled all 24 scenes at four positions each.

### Frame pacing and accessible count
- Confirmed the five scroll positions progress through Observe, Recall, Reflect, Reason and Learn after loading the sample. Wait for actual panels before attaching their parallax.
- Replaced large animated SVG Gaussian filters with bounded radial fills after measuring slow headless frames. Moved the count into an accessible description with a visual badge to keep the name stable when the sidebar collapses.

### Full-page review
- The recording exposed a collision between homepage section styles and the app’s card grid on desktop. Scoped the homepage layout separately and matched the search control’s accessible label to its full text. Report every affected element in accessibility test failures.

### Final browser evidence
- GitHub's server workflow passed after the accessibility changes. Static verification identified an ambiguous partial search label. Target the Atlas searchbox by role and exact name. Corrected width precedence for the mobile and collapsed workspace selector.
- Verified the real dashboard sample, gallery and all five sticky beats in the screen recording. On local headless Chromium (1280×800, WebGL disabled, 5 seconds), the revised hero recorded 223 frames, p50 16.7 ms, p95 33.4 ms and zero long tasks. The player at 2× recorded 238 frames, p50 16.7 ms, p95 49.9 ms and four long tasks. This does not establish sustained 60 FPS.

## Limestone and signal orange refinement

Started from PR 4 at 7c8e709. Captured the baseline production build, homepage and overview at 390 and 1440. Added self-hosted Latin font files with SIL OFL notices, standalone OM vectors and separate brand tokens. The technical SVG palette is scoped independently to preserve the approved lessons. No backend or dependency manifest changes.

### Motion and navigation
- Added a native scroll-snap gallery with touch momentum, desktop dragging and keyboard navigation. Render only a window of adjacent lesson components, keeping the underlying player and timing unmodified.
- Added scroll-linked synthetic evidence cards, a section wipe, responsive skeletons and hover/focus feedback. Corrected the Inter import to the package's available Latin WOFF2 file. Production build succeeds locally.

### Review checks
- Confirmed by Git comparison with 7c8e709 that frontend/src/atlas, shared, backend and edge are unchanged. Six-width local browser pass including reduced motion at 768, mouse drag at 1440, touch swipe at 390 and both themes. No axe findings on the sampled home or overview in either theme at 390 or 1440.
- Tightened the scatter distance and sticky header, paused infrastructure motion in hidden tabs, and clamped the visible gallery range for overscroll. Added regression checks for keyboard and drag snapping, accidental navigation, and unexpected cross-origin or API requests in static mode.

### Visual review handoff
All four required jobs passed on ec01dd9 in Actions run 51968057477. The recording reached Learn. Benchmark methodology, results, reference limitations and local instructions are in docs/SIGNAL_UI.md. Backed the compact OM icon with light neutral so dark OS preference cannot make the charcoal paths disappear on the collapsed sidebar. No deploy or merge.


## Public motion acceptance refinement (2026-12-26)

- Preserved the approved limestone/slate/orange identity, dashboard layout, all 24 incident educational scenes, and backend/authentication contracts.
- Added original, visibly distinct frontend-only signal assembly, full-panel handoff wipe and historical evidence depth stack in `frontend/src/MotionScenes.jsx`. Existing GSAP and CSS are reused; no new npm dependencies or paid snippets.
- Added masked hero headline, interactive infrastructure context inspector (with external keyboard-accessible controls), moving desktop navigation indicator, active five-stage workflow rail and scroll-relative carousel illustration parallax.
- The first browser run exposed an axe contrast problem in the ivory wipe and an accessibility violation from keyboard-focusable controls nested inside an SVG image. Both were corrected; the subsequent pre-capture branch checks succeeded.
- Added `docs/MOTION_ACCEPTANCE.md` with explicit visual review gates and a Playwright/Actions capture workflow for real browser screenshots and a recording. CI screenshot evidence is a review aid, not human acceptance.
- PR #4 remains draft. No merge, deployment, backend/database/authentication changes, or scene clock modifications. A human must review actual desktop/mobile motion before release.

## Incident Atlas · PR #5

The catalog grew from 60 to 100 synthetic cases on top of f1573e1. See the [walkthrough inventory and authoring guide](docs/ATLAS.md) for stable IDs, primary references and the model contract.

- Category cards now count sequentially within each subject. Search, difficulty, technology, lab filters, six ordered paths and related lessons share the catalog. Prior IDs still back notes, bookmarks and completion.
- Observe adds an accessible scrubber and keeps static stage navigation. Investigate compares hypotheses using example logs and progressive hints. Resolve offers twelve deterministic local models and 88 guided exercises. No new API, database, authentication, remote model, remediation or deployment path was introduced.
- The review found cache hits flowing to the database, a serial-looking relationship between competing transfers, and invalid request motion beyond model and vector input checks. The updated trace stops those flows where appropriate. The deadlock retry now illustrates common row order. Redis evidence separates eviction churn from denied writes. The retry snippet accepts a parsed Retry-After value. The citation and Kafka lessons point to more specific guidance.
- The directory originally mounted all 60 previews and the first visible entries could monopolize the frame budget. The current directory mounts nearby scenes only. A rotating preview window yields to the active player. The existing gallery still has 24 covers, with the rest of the lesson data behind the workspace import.

### Local evidence

- Lint and the backend and frontend builds passed. The first parallel test run passed 30 tests and hit a Node file read error loading recovery.test.js. Two full serial runs passed 31 of 31. No test was skipped.
- Headless Chromium checked Atlas at 320, 390, 768, 1024, 1440 and 1920px. The six-width script opened all 100 reduced-motion deep links at 768px. A separate pass checked all four captions for all 60 baseline and 100 updated cases at both 390 and 1440px, without page overflow or page exceptions. The checked demo pages made no unexpected API or cross-origin requests.
- The learning suite exercised keyboard and emulated touch controls, seeking across the loop boundary, filters, bookmarks, completion, notes, hints, lab presets and resets, invalid pool input and guided code comparison. Sampled axe checks of the investigation, pool and citation views passed in light mobile and dark desktop layouts. No physical devices were used.
- Demo entry JavaScript went from 429.53 to 407.88 kB (155.87 to 147.53 kB gzip). The lazy Atlas JS chunk grew from 17.90 to 110.00 kB (7.11 to 40.39 kB gzip), including moved lesson data. The code viewer grew from 15.87 to 17.04 kB gzip. Additional Atlas CSS weighs 1.68 kB gzip.
- In matched 3.5-second requestAnimationFrame samples starting 640 ms after initial render, desktop directory/player p95 frame intervals changed from 8.4/8.4 to 8.5/8.5 ms. Mobile changed from 8.6/8.5 to 8.7/8.5 ms. Neither sample recorded long tasks. Mounted directory SVGs went from 60 to five on desktop and two on mobile. A separate five-second player run during other tests reached 16.6 ms mobile p95 with six gaps above 33.4 ms and 8.5 ms desktop p95. These results depend on the host and workload.
- Evidence covers local builds and curated examples. No real infrastructure changes or load tests were performed. Review a snippet with the actual application, version, capacity and rollback plan before using it. The 200-lesson case has not been benchmarked.

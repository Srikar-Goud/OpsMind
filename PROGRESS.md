# Premium UI

Based on 4755353 (JSON-backed React 18 version). Branch premium-ui. No deployment.

- Inspected Express contracts, v2 evidence snapshots, legacy incidents, local storage and Hindsight modes.
- Keep one explicitly authorized Clerk team per JSON file and memory bank. Browser samples use a separate in-memory store.
- Verification path is static landing → demo → simulation → theatre → evidence → resolution → memory at desktop and phone widths.

Implemented the pinned five-stage story, procedural dust artwork, lazy WebGL scenes and shared motion controls. Wired dependencies for React 18 and the current Clerk SDK.

Added Clerk and missing-key views, browser-only recall, dashboard and theatre with saved analysis, playback, citations, resolution and memory pages. Running browser verification next.

## Verified on premium-ui

- Production build and npm audit passed. The lazy Three.js chunk is 832 kB before compression (224 kB gzip), above Vite's advisory threshold. The empty Spline URL lets Vite remove Spline from this build.
- Fixed invisible split headline words and canvas alignment during Flip. Verified the static preview in Chromium at 1440, 390 and reduced-motion 768 pixels. All 27 checkpoints passed with no console errors, page overflow or demo API requests. The separate touch and no-WebGL suite exercised stage navigation, P1 stacking, playback, dragging, Escape, creation and filtering.
- npm test verified closed access without keys, CORS, mocked authenticated roles, creation, investigation evidence, resolution and disk persistence after restart. No live Clerk, Google, Spline, Hindsight or model credentials were used.
- tests/motion.mjs sampled 36.7 requestAnimationFrame callbacks per second on 1440×900 headless Chromium with SwiftShader. The 60 fps target remains unverified on hardware. Moving the mask or reducing the render resolution did not improve this lab result.
- Review on a physical phone and GPU-backed browser. With a dedicated Clerk instance, confirm email and Google redirects, account-to-dashboard transition timing and authorized access. Use a disposable Hindsight bank for a real retention round trip. No hosting or main branch changes.

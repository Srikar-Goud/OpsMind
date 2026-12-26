# OpsMind visual review

Compare against 7c8e709 on the unified branch. Start a browser-only review from the repository root.

```sh
npm ci
VITE_DEMO_ONLY=true npm run build:frontend
npm exec -w frontend -- vite preview --port 4173 --strictPort
```

Visit /, /demo/overview, /demo/lesson/pool and /login. With that server running, use `node tooling/atlas.mjs` after installing Playwright Chromium. The static build deliberately disables sign-in. Never enter production logs into public demonstrations.

## Visual decisions

The final logo and locked color values supersede the earlier emerald mockups. A separate final limestone homepage image was unavailable, so the existing hero composition is preserved. The OM mark is original vector work based on the supplied reference. The light, dark and single-color horizontal assets in frontend/public/brand use paths for the lettering. The icon uses a neutral backing for contrast at favicon and collapsed sidebar sizes. Trademark clearance is outside this review.

Space Grotesk and Geist are self-hosted Latin variable files distributed by Fontsource under SIL OFL 1.1. Both notices ship with the files. The technical diagrams keep their original Inter styling and color variables. Logs retain IBM Plex Mono. Other scripts use browser fallback where a glyph is unavailable. No dependency or lockfile changes.

## Interaction references and boundaries

- [Details](https://details.so/) and [Osmo](https://www.osmo.supply/collection) informed hover, underline and focus feedback, the headline mask and step navigation. The Details navigation and button galleries and Osmo listings were available, but some videos, individual examples and hover previews failed to load. The public listings included Block Out Text Reveal, Collage Focus Card on Hover, directional navigation and Step-by-step Timeline.
- [Smooothy](https://smooothy.federic.ooo/) and its [examples](https://smooothy.federic.ooo/examples) informed the gallery. Some media was blank during interaction. Gallery.jsx uses native touch momentum, CSS snap, bounded desktop velocity and previous, next and arrow controls. Only adjacent slides mount. Focusable links are restricted to visible cards.
- [Annnimate](https://annnimate.com/animations/scatter-cluster) supplied the scatter, stacking-cards, process-list and step-wipe references. Home.jsx uses scoped GSAP contexts for the synthetic evidence assembly and transition bands. Showcase.jsx reads a fresh demo seed. The work area remains independent of actual signed-in data. The sticky story uses the original diagram and native scroll.
- [Maxibestof](https://maxibestof.one/) and [Groww](https://groww.in/) informed spacing and the layered product presentation. The infrastructure SVG keeps independent foreground and background movement. Hidden tabs and offscreen areas pause ambient motion. Reduced motion removes the entrances and preserves step controls.

No example implementation, paid components or reference site media were imported.

## Measurements

Local production builds in the same headless Chromium environment, WebGL disabled, light mode, viewport height 900. Each width received a fresh page. After fonts were ready and 1.7 s of settling, the idle animated hero was sampled for five seconds. Intervals are in milliseconds. Shift values sum entries without recent input from navigation through sampling. They are lab observations, not field CLS.

| Width | Version | Frame intervals | Median | p95 | Long tasks | Shift sum |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1440 | Baseline | 117 | 33.3 | 116.6 | 4 | 0.00123 |
| 1440 | Refined | 136 | 16.7 | 100.0 | 2 | 0.00056 |
| 390 | Baseline | 86 | 50.0 | 150.1 | 4 | 0.00405 |
| 390 | Refined | 259 | 16.7 | 33.4 | 0 | 0.00046 |

A preliminary refined desktop run measured 50 ms p95. Host load varies considerably. Desktop frame spikes remain visible in this environment. These single runs do not establish sustained 60 fps or a causal speedup.

| Emitted production files | Baseline bytes | Refined bytes |
| --- | ---: | ---: |
| All JS, gzip per file | 177877 | 179235 |
| All CSS, gzip per file | 11413 | 11581 |
| WOFF2 including public fonts | 329692 | 111848 |

These totals include lazy chunks, not just the initial route. Vector files are separate. The font reduction comes mainly from loading Latin Inter for diagrams instead of emitting all Inter subsets.

## Regression scope

The static workflow checks six widths, the player, synthetic investigation, unconfigured sign-in, reduced motion, and SVG and caption presence at four points per lesson. It rejects API and cross-origin HTTP requests. In addition, compare the protected sources with `git diff --exit-code 7c8e709 HEAD -- frontend/src/atlas backend shared edge frontend/src/Public.jsx`. An unchanged renderer and scene clock do not by themselves prove pixel equivalence on every display. Real Google OAuth and hosted services are outside this frontend review.

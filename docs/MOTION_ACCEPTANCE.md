# OpsMind motion acceptance review

Branch: `feature/opsmind-unified-premium` (PR #4). This is a **public-frontend-only** refinement with synthetic examples. It has not been merged or deployed. This checklist is intentionally separate from CI: a compiled animation is not automatically a satisfactory interaction.

## Eight visible effects and how to review them

| Effect | Location | What a reviewer should actually see |
| --- | --- | --- |
| 1. Masked text reveal | `Home.jsx`, `.heroLine` | Headline lines rise fully from clipped masks on initial load. Reduced-motion visitors see the full headline immediately. |
| 2. Infrastructure focus | `Infrastructure.jsx`, `.nodeInspector` | Moving over Client/Gateway/Payments/Database updates an explanatory inspector. The four inspector buttons provide keyboard/touch access. |
| 3. Scatter-to-assembly | `MotionScenes.jsx` `SignalAssembly` | Three alerts visibly rotate and move from overlapping/disordered positions into an aligned evidence row or column when scrolled. |
| 4. Fluid Atlas | `Gallery.jsx`, `.lessonRail` | Pointer drag has bounded momentum, CSS scroll snap settles predictably, and illustration layers move subtly relative to scroll position. Keyboard arrows and touch work. |
| 5. Evidence stack | `MotionScenes.jsx` `EvidenceDeck` | The database record and historical learning cards arrive in sequence with depth, overlap and rotation. They remain readable when motion is reduced. |
| 6. Process timeline | `Home.jsx` `Story`, `.beatButtons` | Observe → Recall → Reflect → Reason → Learn advances with scroll. Connected progress line and current state update. Buttons remain usable. |
| 7. Directional navigation | `Home.jsx` `.navCursor` | Desktop underline travels between hovered navigation items. Mobile uses a conventional functional menu. |
| 8. Full-panel wipe | `MotionScenes.jsx` `HandoffWipe` | A whole illustrated panel transitions from disconnected alerts to grouped evidence as the user scrolls. This is **not** the old 3-bar divider. |

These are independent public-page compositions. They do **not** replace any of the 24 existing educational SVG scenes or their animation clocks.

## Attribution and scope

Original OpsMind implementations inspired by public references only. No component code or media imported from paid catalogs.

- [Details.so](https://details.so/) for restrained interface feedback.
- [Smooothy](https://smooothy.federic.ooo/examples) for snapping, momentum and parallax.
- [Osmo Supply](https://www.osmo.supply/) for masked type, directional focus and contextual hover.
- [Annnimate Scatter Cluster](https://annnimate.com/animations/scatter-cluster) for displaced signals.
- [Annnimate Stacking Cards](https://annnimate.com/animations/stacking-cards) for evidence depth.
- [Annnimate Process List](https://annnimate.com/animations/process-list) for the five-stage workflow.
- [Annnimate Step Wipe](https://annnimate.com/animations/step-wipe) for the full-panel handoff.
- [MaxiBestOf](https://maxibestof.one/) for product visual hierarchy.

## Manual acceptance gate

Before merging, inspect **the actual running branch**, not an AI mockup or source-only checklist.

1. On a static production build, record a full scroll at 1440px and 390px. The three new motion stages should be obvious without searching for them.
2. Hover the infrastructure nodes and move among the four inspector controls using Tab/Enter.
3. Drag the Atlas with a mouse, swipe on mobile, and navigate with arrow keys. Open and scrub existing incident lessons.
4. Scroll slowly and rapidly through the scatter, handoff, timeline and evidence deck in both color themes.
5. Check `prefers-reduced-motion: reduce`, the app's local reduced-motion setting, and tab visibility.
6. Audit keyboard focus, contrast, mobile overflow and unconfigured static sign-in. No synthetic incident data should be mistaken for real connected status.
7. Verify all 24 scene definitions and clocks are unchanged relative to `7c8e709`. Do not touch backend/Google OAuth/Neon/API logic.
8. Compare performance with the previous release. If new decorative scenes substantially increase long tasks, simplify them before merging.

Start from repository root:

```sh
npm ci
VITE_DEMO_ONLY=true npm run build:frontend
npm exec -w frontend -- vite preview --port 4173 --strictPort
```

Visit `http://localhost:4173/`, `/demo/overview`, `/demo/lesson/pool`.

Static browser workflow: `node tooling/atlas.mjs` (Playwright Chromium required).

**No merge or deployment until a human approves the actual motion recording.**

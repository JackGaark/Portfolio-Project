## Why

Finance professionals, quants, and finance students who want to *feel* the shape and evolution of the U.S. Treasury yield curve have no tool that turns settled rate history into an intuitive, cinematic 3D surface and then lets them explore it on their own terms. This project builds "Yield Curve Studio" — a scroll-driven data story, in the spirit of the NYT Upshot "Economic Future: The Yield Curve" piece, that flies a choreographed camera through ~25 years of the Treasury curve (maturity × time × rate), foregrounds every yield-curve **inversion**, and then hands the controls to the viewer as a lean interactive tool. It doubles as a portfolio showcase of Svelte 5, Threlte/Three.js motion work, and genuine fixed-income machinery (par → spot → forward bootstrapping).

The primary audience is finance-literate, so financial correctness is the substance and the cinematic 3D is the hook: a quant should click because it is beautiful and stay because the curves are *right*.

## What Changes

- Scaffold a new SvelteKit + TypeScript app (Svelte 5 runes) with Threlte v8 + Three.js for WebGL rendering.
- Build a **scroll-driven story** as the primary experience: a persistent full-window 3D viewport whose camera is choreographed by scroll position (hand-rolled `scrollProgress` → eased keyframes), flying through the full-modern-sweep surface (~2000–present) and pausing on narrative beats at each major inversion (dot-com, 2006–07 → GFC, 2019, and the record 2022–23 inversion as the climax).
- After the story, **hand off to a lean interactive tool**: release the camera to free orbit and reveal a small control panel with exactly three controls — **date range**, **curve type** (par / spot / forward), and **fitting method** (linear / cubic spline / Nelson-Siegel).
- Add a **data layer** with a deliberate split: the **story** renders from a **bundled static snapshot** of the ~25-year Treasury series (pre-fetched at build, normalized, committed) so the cinematic intro loads instantly and never depends on a live call; the **tool** uses the **live keyless Treasury endpoint** for the viewer's custom ranges (FRED optional, key-gated).
- Add a **curve-derivation layer** — the finance core — that runs a two-stage pipeline per date: **(1)** the fitting method interpolates the discrete par yields into a dense par curve on 6-month nodes, then **(2)** a bootstrap strips coupons to derive the **spot (zero-coupon)** curve, from which the **forward** curve is computed. The curve-type selection picks which of {par, spot, forward} is rendered.
- Add a **3D surface renderer**: a plane mesh displaced by rate with a monochrome blue level ramp, plus a restrained **inversion signifier** (a highlighted contour/"waterline" tracing where the local maturity slope goes negative) present in both story and tool.
- Add **input validation, loading, and error states** for the tool's live fetch/derivation flow (the bundled story path is failure-proof by construction).

## Capabilities

### New Capabilities
- `app-shell`: The SvelteKit application shell, full-window viewport + overlay layout, top navigation, the story↔tool mode transition, and the global runes store (including the `scrollProgress` value) shared across the experience.
- `curve-wizard`: The scroll-driven narrative (story sections/beats bound to scroll) and the lean 3-control tool panel that the story hands off to — replacing the former multi-step form wizard.
- `yield-data`: The bundled story snapshot plus live Treasury/FRED fetching, normalization, caching, and error handling into a maturity × date × rate grid.
- `curve-fitting`: The two-stage derivation core — par-curve interpolation (linear / spline / Nelson-Siegel) followed by par→spot→forward bootstrapping — and the local-slope (inversion) computation.
- `surface-viz`: The 3D surface renderer — geometry, blue level ramp, inversion signifier, axes/labels, the scroll-choreographed camera, and free-orbit controls in tool mode.

### Modified Capabilities
<!-- None — this is a greenfield project. -->

## Impact

- **New project**: greenfield SvelteKit app created in this repo (currently empty apart from `openspec/` and `.claude/`).
- **Dependencies**: `@sveltejs/kit`, `svelte@5`, `vite`, `typescript`, `@threlte/core`, `@threlte/extras`, `three`, `@types/three`; a fitting helper (`d3-interpolate`/`d3-scale` or hand-rolled). The scroll-camera choreography is hand-rolled (no GSAP in v1). No backend server required.
- **External APIs**: U.S. Treasury FiscalData / Treasury.gov par yield curve endpoint (live, tool only); FRED (optional, key-gated). The build-time snapshot is fetched once and committed.
- **Systems**: Static/SSR deployable (Vercel or static adapter); no persistent storage in v1.
- **Non-goals (v1)**: no user accounts/persistence; no nominal-vs-**real** (TIPS) basis toggle; no arbitrary global bond markets (U.S. Treasury only); no server-side compute (derivation runs in the browser).

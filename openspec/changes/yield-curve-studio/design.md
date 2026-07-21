## Context

Yield Curve Studio is a greenfield front-end project. The repo currently contains only `openspec/` and `.claude/`. The goal is a **scroll-driven data story** that turns ~25 years of U.S. Treasury yield history into a cinematic 3D surface (maturity × time × rate), then hands off to a lean interactive tool. The reference NYT Upshot "Economic Future: The Yield Curve" piece sets both the visual target (monochrome blue surface, editorial framing) *and* the interaction target (scroll-choreographed camera flying through the shape).

The primary audience is finance-literate — quants, fintech engineers, finance students/professionals. That reframes priorities: **financial correctness is the substance; the cinematic 3D is the hook**. Anything financially naive (e.g. mislabeling an interpolated par curve as a "spot" curve) actively hurts the piece with this audience.

Constraints:
- Svelte 5 (runes) is required; the 3D layer must be Svelte-5 compatible.
- No mandatory backend — the story renders from bundled data; the tool fetches the keyless Treasury endpoint client-side. FRED is optional and key-gated.
- Must run and deploy as a static/SSR SvelteKit app.

## Goals / Non-Goals

**Goals:**
- A **scroll-choreographed camera** that flies through the full-modern-sweep surface (~2000–present) and pauses on narrative beats at each major inversion — this motion is the signature of the piece.
- **First-class inversion**: every inverted region is foregrounded, both narratively (camera + captions) and visually (a restrained slope-based signifier), because inversion is what this audience cares about most.
- **Correct fixed-income derivation**: par → spot → forward via real bootstrapping, not interpolation mislabeled as derivation.
- A **lean interactive tool** the story hands off to, with three controls: date range, curve type (par/spot/forward), fitting method (linear/spline/Nelson-Siegel).
- Clean, typed, component-based architecture that reads well as a portfolio piece.

**Non-Goals:**
- No user accounts, persistence, or saved sessions in v1.
- No nominal-vs-**real** (TIPS) basis toggle in v1 — nominal Treasury curves only.
- No arbitrary global bond markets — U.S. Treasury (and optional FRED series) only.
- No server-side compute; derivation runs in the browser.
- No GSAP or heavy motion-library dependency in v1 — the scroll camera is hand-rolled.

## Decisions

**Product genre: scroll-driven story → interactive tool (hybrid).** The primary experience is a scrollytelling narrative whose choreographed camera is the whole point for the user; it then releases the camera into a lean interactive tool so the quant audience can *drive*. This honors both the motion (the reason to build it) and the audience's need to configure. A pure interactive tool was rejected because the scroll-through-the-shape motion is the signature; a pure narrative was rejected because a finance audience wants to explore, not just read.

> Note: an earlier draft of this design listed scroll-driven camera choreography as a non-goal and specified a 5-step form wizard with free orbit. That is **reversed** here — the scroll motion is now the core requirement and the form wizard collapses to a lean 3-control panel revealed after the story.

**3D layer: Threlte v8 (`@threlte/core` + `@threlte/extras`) over Three.js.** Threlte v8 targets Svelte 5 runes. The scene *geometry, color, and inversion overlay* remain **declarative and reactive** to store state (ideal for the tool). The **camera, however, is imperative**: its position/target are interpolated as a function of a single `scrollProgress` value during the story, and handed to `OrbitControls` (via `@threlte/extras`) once the tool takes over. Threlte hosts both; only the camera layer escapes the reactive idiom.

**Scroll camera: hand-rolled `scrollProgress` → eased keyframes.** Map `scrollY` (or an intersection-driven progress) to a single normalized `progress` value in the global store; the camera position and look-at target are interpolated along a small set of hand-placed, eased keyframes as a function of `progress`. This keeps everything in one Svelte/Threlte paradigm and avoids the GSAP↔Svelte-5 coordination tax. GSAP was rejected for v1; reach for it only if real timeline features (staggered overlapping tweens) become necessary. A camera path is just position/target lerped along a handful of eased keyframes — tractable, and the author is comfortable with Three.js camera work.

**Data source split: bundled story snapshot + live tool fetch.** The story flies through a fixed, historical ~25-year window whose data never changes, and a cinematic opening must never stall on a spinner or fail on a Treasury CORS/pagination error. So the story renders from a **bundled static snapshot** (fetched once at build, normalized, committed as JSON). The **interactive tool** uses the **live keyless Treasury endpoint** for the viewer's chosen range — that is where live integration earns its keep and demonstrates real API handling. This inverts the naive "live-fetch everything" instinct and de-risks the highest-stakes surface (the intro).

**Curve derivation: a two-stage pipeline, fitting then bootstrapping.** Fitting method and curve type are not independent dropdowns — they are two stages of one pipeline:
1. **Fit (interpolate the par curve):** the selected method (linear | cubic spline | Nelson-Siegel) interpolates the discrete par yields onto a dense grid at 6-month nodes.
2. **Bootstrap (derive spot, then forward):** strip coupons from the dense par curve to obtain the **spot (zero-coupon)** curve; compute implied **forward** rates from adjacent spots.
The curve-type selection (par/spot/forward) picks which stage's output is rendered. Conventions (all standard, defensible to a quant): Treasury CMT par yields are bond-equivalent, semiannual-coupon, priced at par → **semiannual compounding**; bootstrap on **6-month nodes** (which is *why* stage 1 densifies the par curve first); day count simplified to exact **0.5-year steps** (a documented limitation, not full actual/actual); forwards are implied **6-month forwards** from adjacent spot rates. Nelson-Siegel fits the 3-factor functional form per date via least squares.

**Inversion encoding: monochrome level ramp + one restrained slope signifier.** Height = rate and the base color is a monochrome blue ramp mapped to rate *level* (matching the reference). Because inversion is about *slope*, not level, a single restrained overlay — a highlighted contour / "waterline" tracing where the local maturity slope goes negative (short-end > long-end) — makes inversion pop without abandoning the editorial aesthetic. Present in **both** story (camera choreographs to it) and tool (analyst scrubs/orbits and sees it). A full slope-diverging recolor was rejected as too far from the reference look.

**State: a single runes-based store module.** Holds mode (story | tool), `scrollProgress`, tool inputs (range, curveType, fitMethod), the active data grid, the derived surface, and status. Both the narrative/panel and the viewport subscribe, satisfying "live scene reflects state" with one source of truth.

**Module boundaries mirror the capabilities:** `app-shell`, `curve-wizard` (now story-narrative + lean control panel), `yield-data`, `curve-fitting`, `surface-viz` — each a folder under `src/lib/` with a thin public surface, so specs and code map 1:1.

## Build order (motion-first, de-risk first)

The riskiest, least-recoverable assumption is *"does hand-rolled scroll-camera choreography over a ~25-year surface feel cinematic and hold framerate?"* — so it is validated first, before investing in finance math:

1. **Motion walking-skeleton:** scaffold; bundle a *rough* 25-year surface (crude linear par interpolation, **no** bootstrapping); wire `scrollProgress` → camera keyframes; fly through it and judge feel + framerate at full mesh density.
2. **Finance engine:** yield-data normalization; par→spot→forward bootstrapping; linear/spline/Nelson-Siegel fitting; local-slope (inversion) computation.
3. **Interactive tool + handoff:** lean 3-control panel; story→tool camera release; live Treasury fetch for custom ranges; inversion signifier in the tool.
4. **Polish:** inversion cue visual, axes/labels, responsive, dispose/perf, README.

## Risks / Trade-offs

- **Scroll motion doesn't feel cinematic / drops framerate at full mesh** → validated *first* by the walking skeleton (step 1); downsample the time axis (weekly/monthly rows) and cap mesh density before layering finance work.
- **Two coordinated experiences (authored camera + free orbit) sharing one scene** → single `mode` flag in the store gates who owns the camera; the handoff is an explicit transition, not two competing controllers.
- **Nelson-Siegel least-squares instability on sparse/short curves** → minimum valid-point guard; fall back to spline for rows that fail to converge and record the fallback.
- **Live Treasury endpoint shape/CORS changes** → only the *tool* depends on it; the story (the showpiece) is bundled and failure-proof. Tool fetch/normalize is isolated behind `yield-data`.
- **GPU resource leaks on repeated regeneration (tool)** → centralize geometry/material disposal in `surface-viz` teardown; verify by regenerating repeatedly.
- **Threlte v8 / Svelte 5 churn** → pin versions; keep Three.js usage conventional so escape-hatching to raw Three (already done for the camera) stays cheap.

## Open Questions

- Emotional climax of the scroll: assumed the **2022–23 record inversion** (most recent, deepest, most topical). Confirm before authoring the final camera beat.
- Concrete downsampling cap for the ~25-year daily mesh (weekly vs monthly rows) — settle empirically during the walking skeleton against framerate.
- Bundled snapshot: store as normalized *raw* grid and fit in-browser at load, or *pre-fit* at build? Default: pre-normalize raw, fit in-browser (the story uses a single fixed method, so pre-fitting is a possible optimization if load cost warrants).
- Which single fitting method the *story* renders (spline likely — smoothest for cinematic framing).
- Handoff UX: exactly how the story "releases" the camera into free-orbit tool mode (scroll-end trigger, an explicit "Explore" affordance, or both).
- Exact visual form of the inversion signifier (contour line vs warm edge vs waterline) — a design detail to settle in `surface-viz`.
- Which exact Treasury endpoint variant (FiscalData API vs Treasury.gov feed) has the most reliable CORS + coverage for the *tool's* live fetch — probe during the `yield-data` task.

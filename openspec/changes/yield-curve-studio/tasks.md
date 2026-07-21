> **Build order is motion-first by design.** The riskiest, least-recoverable assumption is whether the hand-rolled scroll-camera choreography over a ~25-year surface feels cinematic and holds framerate. Section 1 proves that with a rough surface *before* any finance math is written. Do not start the finance engine (§3) until §1 is judged good.

## 1. Motion walking-skeleton (de-risk first)

- [x] 1.1 Initialize SvelteKit + TypeScript app (Svelte 5) in the repo root; configure Vite and the static/Vercel adapter; confirm `npm run dev` + `npm run build` succeed
- [x] 1.2 Add dependencies: `@threlte/core`, `@threlte/extras`, `three`, `@types/three` (fitting helper deferred to §3)
- [x] 1.3 Set up project structure: `src/lib/{app-shell,curve-wizard,yield-data,curve-fitting,surface-viz}` and a `src/lib/state` runes store module
- [x] 1.4 Bundle a ROUGH ~25-year surface: fetch the Treasury series once, normalize, commit as JSON; build the mesh with crude linear par interpolation (NO bootstrapping yet), downsampled to weekly/monthly time rows
- [x] 1.5 Render the surface in a full-window Threlte viewport with the monochrome blue level ramp
- [x] 1.6 Implement the hand-rolled `scrollProgress` value (scroll/intersection → normalized 0–1) in the store
- [x] 1.7 Wire `scrollProgress` → camera position/target interpolation along a handful of hand-placed eased keyframes; fly through the surface on scroll
- [x] 1.8 **JUDGE (gate):** does the motion feel like the reference, and does it hold framerate at full mesh density? Tune mesh-density/downsampling caps here. Do not proceed to §3 until this passes. — _PASSED: 60 fps / 0 dropped frames at full 1351×13 mesh; motion signed off by human. Camera keyframes frozen as-is; proceed to §3._

## 2. Global state & shell (app-shell)

- [ ] 2.1 Formalize the runes-based global store: `mode` (story | tool), `scrollProgress`, tool inputs (range, curveType, fitMethod), active data grid, derived surface, status (idle/loading/error)
- [ ] 2.2 Store actions: setScrollProgress, setMode, setInput, setData, setSurface, setStatus
- [ ] 2.3 Build the top navigation bar (title + secondary links), persistent across story and tool
- [ ] 2.4 Full-window viewport + overlay layout; responsive collapse for < 768px (no horizontal overflow)
- [ ] 2.5 Wire viewport + narrative/panel to the store so the scene updates on any state change

## 3. Curve derivation core (curve-fitting) — the finance engine

- [x] 3.1 Define the derivation pipeline interface: discrete par grid + controls → dense par grid → spot grid → forward grid — _`pipeline.ts` `deriveDate()`; `DeriveInput`/`DerivedDate`._
- [x] 3.2 Stage 1 — par-curve interpolation across maturities: linear — _`interpolate.ts` `densifyLinear()`._
- [ ] 3.3 Stage 1 — cubic spline (C1-continuous) interpolation across maturities
- [ ] 3.4 Stage 1 — Nelson-Siegel least-squares fit per date, with a min-points guard and spline fallback on non-convergence (record the fallback)
- [x] 3.5 Stage 1 — densify the par curve to 6-month nodes (required for bootstrapping) — _`nodeGrid()` starts at 0.5y; sub-6mo CMT points dropped (documented)._
- [x] 3.6 Stage 2 — bootstrap the spot (zero-coupon) curve from the dense par curve: semiannual compounding, 0.5-year steps, coupon stripping — _`bootstrap.ts`; validated by reprice→100 (1e-9), round-trip (1e-7), flat/directional identities, and eyeballed vs real 2004/2006/2023 curves._
- [x] 3.7 Stage 2 — derive implied 6-month forward rates from adjacent spot rates — _`bootstrap()` forward[]._
- [x] 3.8 Compute the local maturity-axis slope per (node, date) to drive the inversion signifier (slope < 0 = inverted) — _`localSlope()`. NOTE: linear par interp over the sparse 20y→30y gap yields a spurious long-end inversion flag on some upward curves; spline/NS (3.3/3.4) expected to resolve._
- [ ] 3.9 Handle missing/sparse data: interpolate gaps, skip unfittable rows, never emit NaN vertices — _partial: `deriveDate` drops null/NaN par points; grid-level skip-unfittable-row pass still TODO._
- [ ] 3.10 Apply mesh-density (maturity/time resolution) and smoothing to the output grid
- [ ] 3.11 Swap the walking-skeleton's crude surface for the real derived surface; curve-type selects par/spot/forward output

## 4. Yield data layer (yield-data)

- [ ] 4.1 Build-time script: fetch the full ~25-year Treasury par-yield series, normalize, and commit the bundled story snapshot JSON
- [ ] 4.2 Normalize any source into a maturity × date × rate grid: shortest→longest maturity ordering, null for missing cells
- [ ] 4.3 Live Treasury par-yield fetch for the tool's custom date range against the keyless endpoint
- [ ] 4.4 Optional FRED source, key-gated via env; disable the option when no key is present
- [ ] 4.5 In-memory caching per (source, range); retryable error state; handle empty-range and network/HTTP errors (tool path only — story path is bundled and cannot fail)

## 5. Surface renderer (surface-viz)

- [ ] 5.1 Threlte scene: subdivided `PlaneGeometry` displaced by fitted rate, with explicit disposal on regenerate
- [ ] 5.2 Per-vertex monochrome blue level ramp mapped from rate; support ramp swap without rebuilding geometry
- [ ] 5.3 Inversion signifier: a highlighted contour/"waterline" overlay tracing where local maturity slope < 0; present in both story and tool
- [ ] 5.4 Scroll-choreographed camera (story mode) driven by `scrollProgress`; OrbitControls (tool mode) with a 3/4 default framing
- [ ] 5.5 Camera handoff: on story end / mode switch, release the choreographed camera to free OrbitControls
- [ ] 5.6 Labeled axes: maturity (3M…30Y), time (dates), rate (%)

## 6. Story narrative & lean tool (curve-wizard)

- [ ] 6.1 Author the scroll narrative sections/beats bound to `scrollProgress`: intro, then a pause on each major inversion (dot-com, 2006–07→GFC, 2019, 2022–23 climax), with floating captions
- [ ] 6.2 Author the camera keyframes to match the narrative beats (coordinate with 5.4)
- [ ] 6.3 Story→tool handoff affordance ("Explore"/scroll-end) that switches `mode` to tool and reveals the control panel
- [ ] 6.4 Lean control panel — exactly three controls: date range, curve type (par/spot/forward), fit method (linear/spline/Nelson-Siegel), with defaults pre-selected and range/validation
- [ ] 6.5 On tool input change: (fetch live if range changed) → derive → update the scene

## 7. Integration, verification & polish

- [ ] 7.1 End-to-end pass: scroll story plays cinematically → handoff → tool fetches a real Treasury range → orbit + re-derive, verified in the browser
- [ ] 7.2 Verify tool loading/error states (network failure, empty range, unfittable rows) behave per spec
- [ ] 7.3 Verify no GPU/memory leaks across repeated tool regeneration (dispose paths)
- [ ] 7.4 Accessibility & responsive check (keyboard nav on the tool controls, reduced-motion fallback for the scroll camera, mobile layout, no horizontal overflow)
- [ ] 7.5 README with setup, the bundled-snapshot build step, data-source notes (Treasury keyless live for the tool, FRED optional key), and run/build instructions

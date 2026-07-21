# Yield Curve Studio: Grill Me Checkpoint Notes
Date: 2026-07-14 | Goal: Pressure-test the plan for the SvelteKit/Threlte 3D Treasury yield-curve app before building; capture every decision so nothing is lost.

## Summary / key decisions
- Project: greenfield SvelteKit + TypeScript (Svelte 5 runes) app, "Yield Curve Studio".
- 3D layer: Threlte v8 + Three.js. Persistent split-screen: 3D viewport + floating step-wizard panel (Pollinator Pathmaker pattern).
- PIPELINE (accepted Q4): raw discrete par yields -> ① fitting method (linear/spline/NS) interpolates par curve to dense 6-mo-node grid -> ② bootstrap strips coupons to spot(zero) curve -> ③ transform to forward curve -> curve-type step selects which of {par,spot,forward} renders. Fitting method and curve type COMPOSE (two stages), not redundant.
- PRODUCT SHAPE (Q7): HYBRID (ii) — choreographed scroll STORY over a curated historical period (teaches shape + inversion + par→spot→forward) that then RELEASES the camera into an interactive TOOL. One shared scene + one shared data/bootstrapping pipeline powers both. Interactive tool = LEAN control set only: (1) date range, (2) curve type par/spot/forward, (3) fit method linear/spline/NS. NOT full 5-step wizard.
- DATA ARCHITECTURE SPLIT (Q10): STORY data = BUNDLED static snapshot (25yr Treasury series pre-fetched at build, committed as JSON, normalized). Intro loads instantly, offline-safe, immune to Treasury CORS/outage during demos. INTERACTIVE TOOL = LIVE keyless Treasury fetch for user's custom range. Inverts design.md's "live fetch primary, sample = fallback" rationale (that was written for the tool-first product). De-risks spec's top risk (endpoint/CORS) for the highest-stakes surface (the intro).
- DROPPED for v1 (Q7 implication): nominal/REAL basis toggle (TIPS) — not in lean controls. Resolves design.md open-question #3 by omission. Curve type = nominal par/spot/forward only.
- INVERSION ENCODING (Q11): (B) monochrome blue height/level ramp as base (matches reference) + ONE restrained inversion signifier — a highlighted contour/"waterline" tracing where local maturity slope goes negative (short-end > long-end). Present in BOTH story (camera choreographs to it) and tool (analyst scrubs and sees it). Height = rate; base ramp = level; overlay = slope<0 cue. NOT a full slope-diverging recolor.
- Bootstrapping conventions (accepted Q4): Treasury CMT par yields = bond-equivalent, semiannual coupon, priced at par; semiannual compounding; bootstrap on 6-mo nodes; day-count simplified to exact 0.5y steps (documented limitation, not actual/actual); forward = implied 6-mo forwards from adjacent spots.
- Data: keyless U.S. Treasury par-yield endpoint (primary), FRED optional/key-gated, bundled sample as fallback.
- Fitting: pluggable linear / cubic spline / Nelson-Siegel.
- Status at session start: full OpenSpec written (proposal/design/tasks), NO code written yet.
- ⚠️ MAJOR REFRAME (Q6): user is in love with the SCROLL-THROUGH-THE-SHAPE camera MOTION, not just the surface look. Scroll-driven camera choreography is now a HARD REQUIREMENT — this OVERTURNS design.md's explicit non-goal ("No scroll-driven scrollytelling camera choreography in v1"). Product is NOT the pure interactive wizard tool as spec'd; it's scrollytelling (B) or hybrid (C). Spec design.md + curve-wizard/surface-viz/app-shell specs need rework.

## Proposed build order (reordered, Q12) — replaces tasks.md sequence
1. **Motion walking-skeleton (de-risk first):** scaffold SvelteKit+Threlte; bundle a ROUGH 25yr surface (crude linear par interp, NO bootstrapping); wire hand-rolled scrollProgress→camera keyframes; fly through it. JUDGE: does it feel like the reference + hold framerate at full mesh? This answers the make-or-break question in days.
2. **Finance engine (only after motion is proven):** yield-data normalize; par→spot→forward bootstrapping; linear/spline/NS fitting; inversion-slope computation.
3. **Interactive tool + handoff:** lean 3-control panel (range, curve type, fit method); story→tool camera release; live Treasury fetch for custom ranges; inversion signifier in tool.
4. **Polish:** inversion cue visual, axes/labels, responsive, dispose/perf, README.

## Q&A log

### Q1 - Session purpose & constraints
- Asked: What is this session for — (A) pressure-test spec before coding, (B) spec locked/resolve open Qs, or (C) dig at a specific worry? Deadline?
- Captured: (A) — pressure-test the spec for holes/over-scope before writing code. It's a **portfolio piece with NO hard deadline**. Implication: quality/showcase value matters more than speed; scope can flex; the grill should hunt over-scope and "won't-move-the-needle" work, and identify what makes it read as a strong portfolio piece.
- Flags: None

### Q2 - Audience & signal
- Asked: Who is the audience and what should the piece signal? (frontend vs quant vs generalist)
- Captured: Audience = **finance professionals / finance students, quants, fintechs**. Implication: this is a QUANT/FINTECH-facing piece. The financial legitimacy is the star — correct data handling, sound fitting (Nelson-Siegel matters here, it's the finance-standard parametric fit and a credibility signal to this audience), sensible curve types. The 3D surface is the HOOK that gets a finance person to look, not the substance. Design priority: do NOT cut the finance machinery to save effort; instead guard against frontend flourishes that distract from correctness. Anything financially wrong or naive would actively hurt the piece with this audience.
- Flags: None

### Q3 - Par vs spot vs forward (financial-correctness gap)
- Asked: Wizard offers par/spot/forward but data is par-only and fitting layer only interpolates. Where does spot/forward math live? (A) par-only v1, (B) real bootstrapping, (C) UI stubs.
- Captured: **(B) — implement real bootstrapping.** Par→spot (strip coupons / bootstrap) → forward becomes the CENTERPIECE of the piece, the substance that earns quant respect. This is a spec GAP: `curve-fitting` currently describes only maturity interpolation (linear/spline/NS); it must add a par→spot→forward derivation layer. Spec/tasks need updating to reflect this before build.
- Flags: SPEC UPDATE NEEDED — add bootstrapping/derivation to curve-fitting capability + tasks -> owner: user (with Claude). | Bootstrapping conventions undecided (day-count, compounding, coupon frequency) -> see Q4.

### Q4 - Pipeline composition & bootstrapping conventions
- Asked: Confirm fit-then-bootstrap pipeline ordering + sign off on conventions; how solid is user on the math?
- Captured: User is **comfortable with all the finance concepts** — no need to spell out bootstrapping recursion during build. Pipeline ordering (fit → bootstrap → forward, curve-type selects output) and conventions above are ACCEPTED (no pushback). Design note: fitting-method and curve-type are two composing stages of one pipeline — make this explicit in the spec so it reads as intentional, not two redundant dropdowns.
- Flags: None (conventions resolved).

### Q5 - Inversion as first-class visual + visual reference
- Asked: Should inversion be a first-class visual, and via which encoding (slope-color / spread ribbon / height-only)?
- Captured: **Inversion = first-class visual, YES.** Three.js preferred. User pointed to reference GIF `~/Desktop/yield-curve-animation-optimized.gif`, frames 13-29, as the target look. I coalesced + viewed those frames. OBSERVED in the reference (NYT "The Economic Future: The Yield Curve"):
  - MONOCHROME BLUE surface, single-hue ramp by HEIGHT/rate: dark navy at high ridge -> pale/white in the low valley. NO red/warning color for inversion. (This CONTRADICTS my Q5 proposal of slope-based warning color — the reference conveys inversion via SHAPE + relief + camera, not color.)
  - Smooth shaded ribbon mesh, subtle, very editorial/clean, lots of white space. Axes: maturity 3mo->20/30yr (left->right), time/dates (front-back), rate = height. Dramatic ridge (high short rates) -> flat plain.
  - Camera CHOREOGRAPHY: frames 13->29 the viewpoint moves/tilts (scroll-driven). Floating text panels ("Yield curve 101", "Where we stand") appear as narrative steps.
- DESIGN TENSION discovered: making inversion "first-class" while keeping the NYT monochrome aesthetic — options: (a) keep monochrome + add a subtle inversion cue (e.g. highlight where curve slopes down / zero-slope contour), (b) depart from reference with a diverging slope ramp. TBD -> see later Q.
- Flags: Color/inversion ENCODING mechanism unresolved — reference is monochrome-height, user wants inversion first-class; reconcile -> owner: user. | Reference is SCROLLYTELLING/narrative w/ camera choreography, but spec design.md lists scrollytelling as an explicit NON-GOAL and interaction as wizard+orbit+scrubber -> major genre conflict, see Q6.

### Q6 - Product genre: interactive tool vs scrollytelling narrative
- Asked: Reference is scrollytelling narrative w/ choreographed camera; spec is interactive configurator w/ wizard+orbit+scrubber (and lists scrollytelling as non-goal). Which product — (A) interactive tool, (B) scrollytelling, (C) hybrid? In love with the motion or the look?
- Captured: User is in love with the **scroll-through-the-shape MOTION**. => choreographed scroll-driven camera is a MUST-HAVE. Rules OUT pure (A). Product is (B) scrollytelling OR (C) hybrid. Consequence: the "5-step wizard w/ BACK/NEXT floating panel + free OrbitControls" interaction model from the spec is likely wrong/secondary; steps may become scroll-triggered narrative sections instead. Architecture pivots from "form-driven configurator" toward "scroll-driven scene director."
- NEW TENSION vs Q2: audience (quants/fintech) wants to DRIVE/configure, but scrollytelling makes them READ. Reconciling these = the core UX problem. (C) hybrid = scroll story that hands off to interactive tool addresses it but is the most scope.
- Flags: design.md non-goal on scrollytelling is now INVERTED — must rewrite -> owner: user(+Claude). | Fate of the 5-step wizard/config under a scroll model unresolved -> Q7. | How quants get to "drive" if it's narrative -> Q7/later.

### Q7 - Fate of analyst controls under scroll model
- Asked: Under scroll model, what happens to controls? (i) curated-only, (ii) story→then tool hybrid, (iii) controls live throughout. If (ii), full wizard parity or lean set?
- Captured: **(ii) hybrid — story then tool. LEAN control set: date range + curve type (par/spot/forward) + fit method (linear/spline/NS).** Only option honoring BOTH the scroll motion (Q6) and quant need-to-drive (Q2). Cost accepted: building two coordinated experiences (authored camera motion + interactive free mode) sharing one scene + one bootstrapping pipeline — biggest single scope commitment in the project, acceptable given no deadline. 5-step wizard collapses to a lean 3-control panel that appears after the story handoff. Nominal/real basis DROPPED (see summary).
- Flags: Curated historical period for the story undecided -> Q8. | Scroll-camera choreography tech approach vs Threlte declarative model unresolved -> later Q. | Handoff UX (how story releases into tool) undecided -> later.

### Q8 - Curated historical window for the scroll story
- Asked: Which window does the camera fly through? (A) 2004-2010 GFC, (B) 2021-2024 recent, (C) 2000-present full sweep. A specific climax inversion?
- Captured: **(C) full modern sweep ~2000-present.** Reproduces the reference's signature multi-year ridge/valley terrain AND gives multiple authored camera beats (dot-com inversion, post-'08 ZIRP flatland, 2022 rate spike, record 2022-23 inversion). Strongest data-pipeline signal (~25yr daily Treasury data normalized+fit). Data cost accepted: time axis will be DOWNSAMPLED (weekly/monthly rows) for the mesh.
- Flags: Emotional climax inversion of the scroll not explicitly chosen — likely the 2022-23 record inversion (most recent/deepest, most topical) -> confirm w/ user later. | 25yr daily data volume + downsampling strategy needs a concrete cap -> later/tech.

### Q9 - Scroll-camera architecture vs chosen stack
- Asked: Threlte was chosen as declarative/reactive (fits the tool), but authored scroll camera is imperative/keyframed. Drive it via (A) hand-rolled scrollProgress store, (B) GSAP ScrollTrigger, (C) rethink stack? Confidence w/ Three.js?
- Captured: **(A) hand-rolled scrollProgress.** Map scrollY -> single `progress` value -> interpolate camera position/target along a few eased keyframes. Stays in Svelte-runes/Threlte idiom, avoids GSAP↔Svelte5 coordination tax. User is **fairly confident with Three.js** (camera/keyframe work OK). Note: Threlte still used, but the CAMERA layer is now imperative (progress-driven), not declarative — design.md's Threlte rationale (written for the reactive tool) needs rewriting to cover both the imperative story camera and the reactive tool.
- Flags: design.md 3D-stack rationale needs updating to reflect motion-first/imperative camera -> owner: user(+Claude).

### Q10 - Bundle story data vs live fetch
- Asked: For a motion-first intro over a fixed 25yr window, shouldn't story data be bundled (static snapshot) rather than live-fetched? Any reason to fetch live?
- Captured: **Bundle the story data.** No objection to bundling. Split architecture confirmed (see summary): story=bundled snapshot, tool=live fetch. Reconciles "cinematic intro must not stall/fail" with "show live API integration" (in the tool).
- Flags: Pre-fit the bundled snapshot at build vs fit-in-browser at load — minor, likely pre-normalize raw grid + fit in browser (story uses a fixed method) -> owner: user, decide at build. | Concrete row-downsampling cap for 25yr mesh still TBD.

### Q11 - Reconcile monochrome reference with first-class inversion
- Asked: Reference is monochrome/colors LEVEL; inversion is about SLOPE. Encoding: (A) monochrome + story-only, (B) monochrome base + one restrained inversion signifier, (C) slope diverging ramp?
- Captured: **(B).** See summary. Assumption recorded: inversion cue present in BOTH story and tool (per recommendation; user did not restrict). 
- Flags: Confirm inversion cue is wanted in tool too, not story-only (assumed both) -> owner: user. | Exact visual form of the signifier (contour line vs warm edge vs waterline) -> design detail, later.

### Q12 - Build order / de-risking sequence
- Asked: tasks.md front-loads the finance engine and leaves motion for last, but motion is the riskiest assumption. Reorder to motion-first walking skeleton?
- Captured: **Yes — motion spike first, reorder.** See "Proposed build order" above. Rationale: prove the un-fixable thing (does the choreographed scroll motion over the 25yr surface feel cinematic + perform) before investing weeks in bootstrapping/fitting. tasks.md needs re-sequencing.
- Flags: tasks.md order must be rewritten motion-first -> owner: user(+Claude).

## Open flags (consolidated & deduped)

### Spec documents rewritten to match decisions — DONE (2026-07-15, validated `openspec validate --strict` = valid)
- ✅ **proposal.md:** rewritten — scroll story→tool hybrid, bootstrapping core, bundled/live data split, dropped basis, capabilities reframed.
- ✅ **design.md goals/non-goals:** scrollytelling now a GOAL (was non-goal, Q6); real basis/TIPS now a non-goal.
- ✅ **design.md 3D-stack rationale:** rewritten — Threlte reactive for scene, imperative hand-rolled scrollProgress camera (Q9); added derivation-pipeline + data-split + inversion-encoding decisions; added motion-first build order; open questions refreshed.
- ✅ **curve-fitting spec:** added two-stage pipeline + par→spot→forward bootstrapping + local-slope/inversion + NS fallback (Q3/Q4).
- ✅ **yield-data spec:** bundled story snapshot + live fetch for tool only (Q10).
- ✅ **curve-wizard spec:** scroll narrative sections + story→tool handoff + lean 3-control panel (Q6/Q7).
- ✅ **app-shell & surface-viz specs:** full-window shell + mode transition + scrollProgress; scroll-camera + inversion signifier + free-orbit handoff (scrubber removed).
- ✅ **tasks.md:** re-sequenced motion-first with a de-risk gate at §1.8 (Q12).

### Undecided design/content details (owner: user)
- Emotional climax inversion of the scroll story — likely 2022-23 record inversion; confirm (Q8).
- Concrete downsampling cap for the ~25yr daily mesh (weekly vs monthly rows) (Q8/Q10).
- Pre-fit bundled snapshot at build vs fit-in-browser at load (Q10) — decide at build.
- Confirm inversion signifier belongs in the tool too, not story-only (assumed both) (Q11).
- Exact visual form of inversion signifier: contour / warm edge / waterline (Q11).
- Which single fit method the STORY renders (spline likely, smoothest for cinematic) — not yet chosen.
- Handoff UX: how the scroll story "releases" the camera into interactive tool mode (Q7).

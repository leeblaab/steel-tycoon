# SteelX — DECISIONS ledger

Newest first. A decision here is settled: don't reopen it in chat or code without the SME
explicitly reopening it. IDs: F-xx = FORGED plan decisions (18.11), D-xx = older settled
contracts carried forward from frozen docs.

## FORGED decisions (settled 18.11 — source: docs/PLAN_FORGED.md §1)

| ID | Decision | Supersedes |
|---|---|---|
| F-01 | Heroes = procedural Blender-Python ("Factorio-flat-3D"); scenery = Kenney CC0; textures/HDRI = Poly Haven; ComfyUI demoted to 2D concept/card art only | pristine-GLB rebuild program |
| F-02 | `content/` published in-repo; project direction = open source | content/ gitignore exclusion |
| F-03 | Stream-color material language is the PRIMARY visual grammar; zone tints demoted to secondary pad color | per-zone rainbow identity |
| F-04 | Art bar = "readable industrial diorama"; SME gates on "reads as a real plant's flow and equipment", never photoreal; NO day/night, NO DOF | — |
| F-05 | Treatment order: lighting + palette + fog applied to the CURRENT scene first; before-screenshot captured for measurable after | — |
| F-06 | Nothing sacred: every old hero GLB (incl. rebuilt 21 MB jetty.glb) dies at its chapter gate; swap = add new + delete old + validate budget in ONE gated commit; one hero per gate; repo keeps shrinking | rebuild-all approval |
| F-06a | 20.11 (Yasser, "we can do the same for all"): ALL remaining legacy hero GLBs (lrf, feed, any other) retire at the chapter gate that replaces them — same add+delete+validate one-commit discipline; no standalone rebuild passes | piecemeal hero retirement |
| F-07 | Breadth freeze: no S2 scheduling engine, no seventh chapter, no extra economy systems until the six chapters are connected and readable (Stage 5 guard: dispatch revenue counter ONLY) | — |
| F-08 | Mill routing (rebar vs wire rod) = visuals first, real player decision only when the order book exists; billet→mill interface stays tonnage-only | — |
| F-09 | Gate discipline: sensory gate ("Yasser plays it, says it reads right") + per stage one objective perf gate + one "still playable" smoke; a closed stage never reopens | — |
| F-10 | License: Apache-2.0 code + CC BY-SA 4.0 content (NC dropped; SME monetizes as copyright holder via dual-license if needed) | ISC license field, "proprietary" README claim |
| F-11 | Commissioning rule (S0.3): quest completion ONLY unlocks the next slice's build chain; an engine ticks only when its slice is unlocked AND every sequence-build node of that slice is placed — "no machine produces before you build it" | quest-commissioned engines ticking from tick 1 |
| F-12 | Quest evaluation (S0.3, SME): Level quests evaluate as a STRICT CHAIN (qN evaluable only after q(N−1) completes); "keep it clean" conditions (unload_blocked / upstream_blocked bands) measure over the SINCE-PREVIOUS-QUEST-COMPLETION cumulative window, never a single-tick snapshot | q2/q3/q4 passing trivially at tick ~5 before q1 |
| F-12a | Quest threshold retune (partial, 19.11): SME numbers applied where given — q1 arrived_t ≥ 3000 t (three 1,000 t ships), produced_t bands kept as-is ("keep as it is"); PARKED for end of Stage 0: q2 unload band ("small band" — number TBC), q3 starvation band, opt-challenge band, ship cadence (Yasser: 1 ship / 3–5 days vs current daily), EAF draw calibration vs ~180 t/tap | slice1 probe trace shows daily-arrival + 600 t/tick draw makes all bands freebies; cadence change is an ops-config decision, not quest JSON |

## Sim contracts carried forward (from frozen roadmap/specs — these stay LIVE)

| ID | Contract | Source |
|---|---|---|
| D-01 | Pure ticks: state-in → state-out; no hidden globals. RNG = xorshift32, one word stored INSIDE the state (`generator_state`/`prng_state`); canonical mapping `uniform(a,b) = a + (b-a)*draw`, `draw = state/0xFFFFFFFF` after one step — the ONLY mapping mirrors use | mirror/build_fixtures.py header; roadmap marks |
| D-02 | Per-tick ledger closure at tolerance 1e-6 t per accumulator (float accumulation error only); reporting gate prints balance to 4 decimals, gate < 0.01 t; JSON round-trip float comparisons keep abs diff < 0.01 | docs/foundations_definitions.md §C |
| D-03 | Quest-gated unlocks: equipment/capability unlock when a quest needs it; no construction-cost field enters sim contracts (economy lives in content/config + hub economics port) | roadmap 19.10 GAMEPLAY marks |
| D-04 | No irreversible campaign failure: quest failure explains and offers retry/adjustment/alternative; Bronze/Silver/Gold tiers; a poor result teaches | gameplay.md §4.2/§8 |
| D-05 | Canonical units: t / USD / tick = 1 in-game hour (day = 24 ticks); new JSON fields follow `<quantity>_<unit>` naming; existing engine fields NOT renamed (mapping table is the contract) | foundations_definitions.md §A |
| D-06 | Balance boundary per stage: Inputs = Products + By-products + Losses + ΔInventory; DRP yield_loss, EAF handling_loss + yield_loss separate; slag/dust live as losses until sustainability sells them | foundations_definitions.md §B |
| D-07 | `schema_version: 1` top-level on every content JSON and savegame; loader rejects unknown versions fail-fast, never silently defaults | foundations_definitions.md §D |
| D-08 | Revenue at dispatch outflow only (material actually sold); storage buffers must not hide the money problem | sim_loop_spec.md §2.6 |
| D-09 | Eight settled gameplay directions: plant-manager role; transport visible-not-micromanaged; simple charge-priority EAF scheduling; accept/select-only orders; simple-first billet yard; rare-signalled-recoverable breakdowns; feedback-first sustainability; no irreversible campaign loss | gameplay.md §8 (recorded roadmap 19.10) |
| D-10 | Content values are game-design placeholders flagged `sme_pending` unless SME-approved; no calibration loops; engineering figures = educational approximations from public industry sources, presented as ranges | roadmap content-JSON mark; README |
| D-11 | slice2 is a **commissioned visual zone with no sim engine**: `slices['slice2'].loop === null`, it never ticks, and its route strips are a legend of the material route, NOT transfer edges. No content JSON, HUD or quest may read a slice2 production metric. Engine redesign is deferred, not forgotten; an engine enters only by an explicit owner Go that replaces this row | measured on `750f0d5` (session.ts:77/146/304, main.tsx:268/709-717, stream_highlight.ts:7-8) + owner Go 30.12 |

## Audit-derived entries (Qwen audits 1–2 — findings NOT yet verified by us; promote only after verification)
None promoted yet. Verification candidates tracked in PLAN_FORGED stage work
(clone-build → fixed at S0.1; commissioning fix = S0.3; persistence v2 = S0.5; GLB size
gate = F-06 chapter swaps).

## Stage gate records (measured, not remembered)
- **S1.3 (20.11) — hero swap #1 DRP + jetty:** per-hero budgets PASS (DRP 668 tris / 59 KB;
  jetty 1,730 tris / 126 KB; named pivots both). Scene gates: GLB download 77,341→16,466 KB;
  tris/frame 1,401,783→6,771; visible meshes 143 ≤ 150 (GL draws incl. shadow pass 232.6 —
  the ≤150 budget reads as VISIBLE/main-pass draws); headless SwiftShader fps 6→51; suite
  30 files / 234 tests; full-campaign smoke zero console errors. Evidence: docs/evidence/s13/.
  Conventions settled: heroes built at FINAL scene size (1 unit = 1 scene unit, scale 1 —
  no normalize-then-scale knob); Blender scripts use design Y-up coords via L()/S() converters;
  GLB min-y = 0 (both scenes seat models by bbox-min, anything below 0 floats the hero).
  Sensory gate: PASSED (Yasser "Perfect", 20.11) — S1.3 CLOSED.
- **S1.4 (20.11) — ore-yard mound fill:** yardMoundView pure projection (frac = yard_ore /
  MOUND_REF_T, clamped; height 0.25+2.15·frac, radius 0.8+1.4·frac; MOUND_REF_T = 5000 t is a
  PRESENTATION design value, SME calibrates at sensory gate — not a sim rule). +5 tests
  (suite 239). Live probe 20/20 sampled frames scale == projection, zero console errors.
  Evidence: docs/evidence/s14/. Sensory gate: PENDING Yasser. Stage 1 objective work complete.
- **S2.0 (20.11) — heat-phase enum contract:** `eaf.heat_phase` ∈ charge/melt/refine/tap|null +
  `eaf.phase_progress` 0..1, PURE DERIVATION from remaining_ticks/eaf_heat_ticks (bands
  charge [0,0.15) melt [0.15,0.70) refine [0.70,0.90) tap [0.90,1.0); sme_pending design bands
  shaped like a real heat). No new timing rules — tap fires exactly at remaining==0; events,
  counters, balance byte-identical (max raw 2.84e-14). Set unconditionally each tick so
  pre-S2.0 saves heal on first tick. Mirror P1-P3 + TS runPhaseTests pinned vs regenerated
  dump; suite 242. Drives S2.2 animation AND the Stage-6 cutaway cards (one contract).
- **S2.1 (20.11) — EAF hero swap #2:** procedural EAF 712 tris / 59 KB (adapts audit_2 A4
  structure: tilt pivot at vessel CG h1.85, swing-roof mast pivot, electrode triangle
  90/210/330°, trunnion ring, tap spout, ladle on car, transformer + bus bars). Old eaf.glb
  ×2 deleted (−3.2 MB); slice3 shares slice4's asset via relative URL. Convention added:
  merge_static_by_material at export (statics → 1 draw/material; pivot-parented + named
  runtime parts excluded) — visible meshes 141 ≤ 150. Readability lesson: electrode columns
  must extend well above the roof to read as a triangle; put camera-side furniture at +Z
  (home cam az 0). Sensory gate: PENDING Yasser.
- **S2.2 (20.11) — heat-cycle animation:** eafPoseView pure targets (shared, +10 tests) +
  EafHeatCycle renderer. SME non-negotiables verified live: roof swings SIDEWAYS about the
  mast on charge (electrodes ride it), bore-down on melt, heavy tilt ≤35° (1.1 s smoothing
  time constant — never snaps), stream gated on tilt+ladle position, sparks/smoke restrained,
  ladle glows + travels EAF→LF. Conventions settled: (a) pose projections take wall-clock
  frac + totalTicks — a 1-tick phase band has phase_progress≡0 and would never animate
  without sub-tick interpolation; paused holds frac=1 (end-of-tick pose, no oscillation);
  (b) rAF smoothing dt MUST come from performance.now clamped ≥0 — useRafLoop restarts on
  every parent re-render and resets its t, a loop-time delta goes negative and diverges the
  pose; (c) probes pause the HUD pump via the real pause BUTTON (direct speed assignment
  doesn't re-render → interval keeps running), and restart exhausted scripted scenarios via
  loop.resume(entry.module.fresh()). Stage 2 objective gates all green; sensory PENDING.
- **S3.1 (20.11) — handoffs #2/#3 (meltshop feed):** scrap edge rides slice1 dispatched_t Δ
  (yard outbound = scrap feed per the established topology; the ore belt already claims
  arrived_t Δ — no double-count), DRI edge rides slice3 discharged_t_total Δ (NEW additive
  monotonic counter, mirror-first, parity-safe). Edges: scrap 225 tph / 5 t chunk / 2 tick
  travel (150-300 tph SME band mid; 25 t chunk would exceed the 9.375 t/tick rate cap and
  never flow — caught by mirror N3), DRI 600 tph / 25 t / 2 tick. Boundary buffers real;
  interfaces join on EAF commission; owner-tagged (charge_id) consume at slice4 heat start;
  consume what exists, event the shortfall (S3.2 amber signal), never fabricate. Closure:
  usable + in_transit + consumed == deposits (1e-6). CONTRACT READING (flagged for Yasser):
  slice engines stay deterministic replay ports (S1.2 precedent — drp_intake accumulates
  alongside slice3's script); the feed ledger is the real cross-slice account; HARD
  production gating on feed stock is a later explicit rule change with updated tests.
  Fill levels: scrap bin (yard_stock_t/5000 ops cap), DRI tank (buffer_t/fixture capacity),
  EAF interface gauges (200 t presentation ref, sme_pending). Gates: mirror N1-N5, 60-tick
  three-engine parity, suite 259/32, gauges 12/12, restore byte-exact, tap-time meshes 150.
- **S3.2 (20.11) — state lights + amber rings:** presentation-only projection of EXISTING
  sim signals (no new sim rules): zone inspection tone + feed shortfall. State grammar per
  PLAN_FORGED §2: idle desaturated / running stream-green pulse / blocked-starved amber
  (#ffb347 palette). All 4 rings = ONE InstancedMesh draw (per-instance color/scale;
  unbuilt machines scale ~0) — draw-budget discipline held: smoke 3→2 quads, decorative
  DRI tank shell removed (fill-only gauge remains) → tap-time 149 ≤150. slice3 inspector
  now surfaces the existing skipped-heat signal as 'waiting' (last-heat projection,
  auto-recovery; card and ring read the SAME source). EAF amber = shortfall event this
  tick OR empty eaf_scrap interface (persistent, honest). Gate proven live: deliberate
  buffer starvation before scripted heat tick → SKIPPED event → DRP ring green→amber
  (screenshot-verified). Session API notes: builtNode(name) returns BOOLEAN; node IDs are
  'drp'/'eaf'/'cc'/'bar_mill' (commissioning.ts SLICE_BUILD_NODES); cardFor synthesizes
  zone slots {id:`${slice}.zone`, inspect_key} — no dri_buffer slot in factory_layout.
  Known pre-existing: LabelLayer chips/banners overlap at some camera angles (later pass).
- **S4.1 (20.11) — caster hero swap #3:** ccm_hero.glb 712 tris / 52 KB, 7 visible draws
  + 2 pivots (pivot_turret→turret_load joined arm+ladles+nozzle; pivot_mold→mold_unit
  joined block+flange; torch_head travels). Strand glow / billet rows = S4.2 renderer
  work, NOT permanent hero meshes. DRAW-BUDGET LAW (join_named added to hero lib):
  parts that always animate TOGETHER under one pivot are JOINED into one mesh — EAF
  perf re-export merged electrodes 3→1 (one shared bore value), arms 3→1, roof+cap,
  rim+spout (−6 draws, geometry identical, S2.2 pose probe green). CCM structural steel
  collapsed to one tone (steel_light) for −1 more. Tap-time 150 ≤150 exactly; idle 147.
  Old ccm.glb (1.6 MB ComfyUI soup, quantized single-node) deleted in BOTH scenes same
  commit; repo shrinks monotonically (F-06). heroParts added to __steelxRig hook for
  live pivot verification. Blender render_preview PNG silently missing on this host
  (GLB export fine) — in-game screenshots are the visual gate, don't chase the preview.
  sme_pending: curve radius, stand count, ladle sizes.
- **S4.2 (20.11) — cast chapter animations + billet fade:** pure projections over EXISTING
  slice4 signals (no sim changes): casterPoseView (turret 0/PI by ccm.busy_ladle_id, mold
  sin oscillation while casting, torch traverse), billetYardView (18 slots, 10 t/slot,
  48-tick cool window, 6-tick stagger — design values sme_pending), lastCastAgeTicks.
  KEY FACTS: slice4 state.events is PER-TICK (no history) → renderer ref remembers last
  cast-completion tick; ladle selection must be casting-ladle-FIRST (else the hero ladle
  represents the new empty charge and never travels to the caster). Per-instance emissive
  on InstancedMesh: onBeforeCompile multiply totalEmissiveRadiance by diffuseColor.rgb
  (already carries instanceColor) — robust, no varying-availability assumptions. Billet
  instancing freed 17 draws (18 statics → 1): tap-time 134. Gate proven tick-by-tick:
  charge→melt→tap→cast + ladle x>8.5 + heat gradient + fade. Stage 4 COMPLETE.

- **S5.1+S5.2 audit (21.11) — AUDIT OF 2 PASS:** REPORT-ID 1 closed as superseded by S5.1
  `0f56557` + S5.2 `04c7d91`. Auditor nits accepted for later: S5.5 relabels "Shipped from the
  mill" (counter is plant-wide dispatch via crane); REPORT-ID 3 must cover S5.3; i18n deferred
  (game-phase concern); no fullplant HUD shipment strip before S5.5 (F-07).
- **S5.3 scoping (SETTLED 23.11 by Yasser):** reheat furnace stays folded INTO the rebar-mill
  hero — "leave the furnace for now (as it is only visual)"; no separate furnace hero or
  layout slot. Wire-rod hero deferred — V3 covers the rebar branch only (F-08).
- **S5.3b (21.11) — yard hero swaps #5/#6 + slice5 relight:** one shared `GantryYardHero`
  component replaces six inline yard constructs; both yards from ONE procedural script
  (`hero_gantry_yard.py`) with per-instance stock/truck node names. SME pass-2 fix law:
  scale the model ROOT and re-pin by hero CENTRE (yard hero geometry runs z=0..11.76 forward
  of its origin while layout pins sit at centre — `YARD_SCALE_H=1/3`, `YARD_CZ=5.88`).
  Slice5 lighting = fullplant golden-hour rig verbatim (warm sun 3.2, hemisphere fill, ACES
  tone mapping, shadows). R3F scene-graph extraction from devtools is not reliably reachable
  in production builds (no __r3f canvas handle; blob/data-URL imports CSP-blocked) — verify
  visual claims via mid-run screenshots + vision passes instead.

- **S5.4 (21.11) — mill nod animations (`0743d68`):** animation layer is a PURE projection
  (`mill_flow.ts`) over the S5.1 mill_process_view TickRecords — no sim/RNG changes (rule 5).
  Sub-tick wall-clock frac interpolation between per-tick MillFlow snapshots (S2.2 pattern;
  1-tick phases would never animate otherwise). KEY PITFALL: emissive hot-metal materials
  read as flat tan under ACESFilmicToneMapping — set `toneMapped:false` on glow materials
  (emissiveIntensity ~2.2-2.6). KEY VERIFICATION TRICK: R3F keeps repainting via RAF between
  CDP screenshots, so pixel probes of a paused/stepped twin must freeze
  `window.requestAnimationFrame = () => 0` first; at small canvas sizes the mill band is a
  few px wide — use Emulation.setDeviceMetricsOverride (1600x1000 dsf=2) for probes.

- **S5.5 (23.11) — shipment stage CLOSED + fresh-boot pitfall:** campaign-walk gate proven
  from a TRUE fresh boot (all 22 guided steps, park gate on quest completion, milestone
  `index = -1`, slice5 scenario to fixture values 98.0 t / $62,230; reload-safe, ledgers
  closed, 0 console errors). KEY PITFALL: a plain `localStorage.removeItem` + reload does
  NOT give a fresh boot — autosave re-writes during navigation (visibilitychange/interval),
  and CDP Storage.clearDataForOrigin didn't stick either. WORKAROUND THAT WORKS:
  `Page.addScriptToEvaluateOnNewDocument` wiping `steelx-fullplant-save` BEFORE app boot,
  then navigate → tick 0 / index 0 / built 0. Use this for any future fresh-boot gate.

- **Stage 6 S6.1–S6.4 (23.11, `9af6b21`) — juice + learning layer WIP, offline-safe subset:**
  Stage 6 pre-approved end-to-end by Yasser ("all listed, do not stop"). Pure-projection
  pattern for juice (rule 5): every audio cue / FX is a deterministic mapping from slice/
  session events — `cuesForEvent` + `roarActiveAfterEvent` (audio_kit.ts), `legOpacity` +
  `toastForEvent` + cap-3 `pushToast` (stream_highlight.ts) — all pure, unit-tested in
  `stage6_pure.test.ts`; the I/O layer keeps only an event-cursor pump over slice loops.
  KEY PITFALL: AudioContext starts suspended until a real user gesture — unlock on first
  pointerdown; mute state persists via localStorage key. Cutaway cards are SVG driven by
  REAL sim phases only (EAF `HEAT_PHASE_BANDS` charge→melt→oxidize→tap from slice4 state,
  DRI shaft zones from slice3); standby = stage −1, never invented animation state.
  S6.5 (Poly Haven textures + KTX2 + 1K HDRI) deferred — blocked offline; KTX2Loader +
  basis transcoder confirmed in three/examples/jsm, ImageMagick+ffmpeg on PATH for conversion.

- **Stage 6 S6.5 (23.11) — Poly Haven ground + KTX2 + 1K HDRI env, desktop-only:**
  asphalt_floor PBR set wired on the fullplant ground via `env_kit.ts` (`applyPbrSet`:
  ARM packing R=AO G=rough B=metal; roughnessMap+metalnessMap share one texture; load-then-
  swap keeps the flat color until maps resolve). kloofendal puresky 1K HDRI -> PMREM ->
  `scene.environment` @ intensity 0.45; background stays fog color (readable-diorama rule).
  PITFALLS: (1) R3F v9 root store is ONLY reachable from components rendered INSIDE
  <Canvas> (`useStore()` returns the zustand store itself, no selector arg); canvas-DOM
  lookups and `getRootState(canvas)` both failed silently. (2) Vite dev REFUSES /@fs into
  node_modules — basis transcoder must be served from app-root `public/basis/` (build copies
  it). (3) Headless SwiftShader probe cannot afford per-material IBL: env lighting costs it
  ~13 fps (27->14) while real GPUs take it free; `?env` URL param A/B-isolates the HDRI so
  the perf gate measures the S6.x delta, not a software-rasterizer artifact.
  (4) THE flat-ground bug: `tune()` arrow returned nothing, so `tune(t) ?? null` silently
  nulled EVERY map while onDone still fired — the visual gate caught what the console never
  showed. Probe lesson: verify material.map on the live object + compressed-texture count in
  the scene, not just load callbacks.   (5) Vite root is src/ports/fullplant/browser — public/
  must sit THERE (`browser/public/basis/`), not web/public; wrong dir = index.html served as
  .js with status 200, no console error.
  Perf gate FINAL (?env, same rig back-to-back): default(env+KTX2) 14-21 fps across runs —
  SwiftShader noise band, matches env-off baseline (20); env-on ?env 21; KTX2 alone adds no
  measurable cost. Visual check: close-up ground shows asphalt grain (env_probe.png).

- **PR #2 merge decision (06.12, Yasser):** `codex/industrial-continuity-pass-01` merged to
  master (`73cc5fe`) with the F-09 draw gate STILL RED by explicit owner decision — option 1
  accepted after a targeted GLB-hero audit disproved the "hidden ~120 draws in GLB sub-meshes"
  theory (used heroes carry only ~60 prims total). Fixed-probe deltas: branch start 374.1
  draws/fps 7 -> 344 after infrastructure JSX batching -> 279.6 draws/fps 26 after yard-prop +
  RTG batching (`eac7a26`: static_batch.ts, glb_merge.ts, static_merge/static_props,
  ShadowBudget). Master baseline 181.6; gate <=224 open with ~56 draws to close — follow-up
  pass scoped: shadow-cast budget tuning + DRP unique meshes/tubes (NOT a reopen of closed
stages; perf work rides on master). Evidence: docs/evidence/codex_pass02/.

## Records the STATE prose used to carry (moved here 30.12, while STATE.md was trimmed to its ≤150-line rule)
- **Stage 0 SME tuning (19.11, Yasser via Qwen) — content values, not code:** q2 = ONE tap
  (`produced_t >= 180` if liquid steel, ~150 if cast product); q3 = shipment event + one load
  proving quantity (~30–50 t), the time window only as a Bronze/Silver/Gold modifier and NEVER a
  hard fail in Level 1; Level-1 optionals are gentle behaviour nudges (starved ticks / idle /
  queue) and ratio metrics show on cards but are not gated until Level 4–5; coastal ship cadence
  3–5 days OK (~10–20 kt parcels, cargo size tied to cadence, randomised inside the band by the
  seeded xorshift32 mirror, FIRST arrival pinned early/fixed for the tutorial); EAF tap size 180 t
  with draw bands ~380–450 kWh/t scrap-dominant / ~500–600 kWh/t DRI-heavy (~70–110 MWh/tap),
  tap-to-tap 50–60 min (power-on 40–50), transformer ~100–140 MVA, power curve
  bore-in→peak→taper. Correct the mirror ONLY if wildly off (<300 / >700 kWh/t or <35 / >90 min).
- **S1.1 (`f5367c9` mirror + `8770312` TS) — transfer primitives:** registry transfer/reserve/
  release + in_transit ledger with arrival_tick, earmark lifecycle, closure at 1e-6; Python mirror
  ALL PASS incl. negatives, parity pinned vs dump. **S1.2 (`c8b3c92` core + `c4e39f3` wiring):**
  the ore belt is a real transfer edge (yard→ore_buffer→drp_intake) riding GameSession
  (build→tick→save/restore); visual layer `38aca98` = instanced tokens, live-verified as
  token count == min(ledger,48) on every sampled frame.
- **Vendor-kit gate CHECKED (19.11):** every GLB the fullplant scene references is tracked under
  `web/src/ports/*/browser/assets/`, and `content/_vendor/cc0/` is referenced by ZERO code
  (unused source packs only) — so the fresh-clone gate holds.
- **S5.2 (`04c7d91`) — dispatch revenue counter ONLY:** tonnage × price at dispatch, no wallet /
  upgrades / spend (F-07 breadth freeze). Fixture match: 98.0 t × $635 (B500B midpoint) = $62,230.
- **S5.3 (`bc5ee41`) — hero swap #4, procedural rebar mill** replaces the rm-1024 ComfyUI GLB in
  one add+delete commit: furnace + roller table + 4 twin-column stands + run-out, named
  `charge_gate` node slides while feeding; budget 572/2500 tris and 42,848/150,000 B (old 1.63 MB
  GLB deleted). Scoping settled with the owner: reheat furnace stays folded into this hero.
- **S5.3c — dispatch crane replaced by a moving flatbed-truck fleet** (Yasser: "this dispatch
  crane looks ugly … replace with 2 or 3 moving trucks"): `hero_truck.py` → `flatbed_truck.glb`
  (264 tris / 22.5 kB; WHEEL_R=0.30, axles x=-0.75/-0.45/+0.45 fixed over two vision passes);
  `TruckFleet` = 3 GLB clones (one clone per load-bearing truck) routing productYard→orders and
  fanning to dock z, wheels rolling while moving, layby parking when idle; sim UNTOUCHED (moves
  still derive from tick deltas + crane_busy_order).

## Tooling gates (30.12, owner decisions)
- **CI gate ON (PR #7):** `.github/workflows/ci.yml` runs `npm ci` → `npm test` →
  `npm run build:fullplant` on Node 24 for pushes to `master` and every PR. It gates suite +
  build ONLY: the perf/visual probes need a preview rig, so the F-09 draw gate stays a measured,
  hand-run gate. No dependency, script or lockfile change.
- **Typecheck gate OFF — recorded debt (30.12, owner choice):** the repo has no tsconfig and Vite
  strips types without checking them. A scratch dry run (throwaway config, `strict:false`, no
  emit) reports **65 errors**, re-measured on merged master 30.12; the split is
  TS2591 ×28 + TS2304 ×8 = config noise (no node/DOM lib types in the scratch config) among
  genuine drift: `src/hub/main.tsx:170,178` build a quest snapshot missing the required
  `events` field, `:173` reads `learning_takeaway` off `QuestDef`, `:209` tests a `void`
  (`transport.pause() || setSliceId(…)`), `:305,306` pass `unknown[]` where typed arrays are
  wanted, `src/shared/quest_tracker.ts:250` calls with 2 of 3 arguments. Turning the gate on is
  an owner decision; it was NOT installed silently.

## Perf pass 06 (30.12, `b19efb6`, PR #6) — shadow-cast budget + DRP unique meshes: back inside the gate
- Fixed probe, same rig, back-to-back runs: master `8607b63` **281.0 / 279.8 draws** (mean 280.4,
  fps 18/24) → pass 06 **217.0 / 220.9 draws** (mean 219.0, fps 19/19). Gate ≤224: inside on both
  runs, worst-run headroom **3.1 draws** — thin, one prop away from red. The older 181.6 / 184.3
  numbers in this ledger measure a DIFFERENT scene state; quote a delta only from back-to-back
  runs of the same probe on the same rig.
- What changed: `shadow_budget.tsx` caps hero-GLB shadow casters (scene census shadow casters
  **93 → 44**, visible meshes **183 → 173**, pass split 92/184 → 42/171) and
  `drp_support_systems.tsx` merges the DRP island's 17 unique parts into 7 colour-family meshes
  (DRP 40 → 30 draws, casters 20 → 8). Per zone draws|casters: meltshop 48|32→48|15, rolling mill
  46|21→46|12, DRP 40|20→30|8, jetty 22|15→22|7, spine 8|5→8|2.
- Probe caveat: only `draws_pf` / `pass_avg` in the `perf_*.json` records are window-accurate —
  other `renderer.info` fields conflate the shadow pass.
- Visual truth, not parity: at five close cameras (same Playwright script both sides — guided build
  + 600 ticks, then identical `__steelxSetTarget` / `__steelxSetView` presets; the pre-06 side built
  by reverting ONLY the three changed files) the luminance pixel change is mill 0.00% / meltshop
  row 0.34% / jetty 0.47% / EAF 1.37% — overwhelmingly "brighter after", i.e. shadow removed,
  geometry and hero silhouettes identical — but **DRP close 8.92%**, splitting 13,312 brighter vs
  9,521 darker: the colour-family merge also unified metalness/roughness on parts that had
  differed, so the shaft reads lighter and flatter up close. That is the same trade `glb_merge`
  already makes plant-wide, and it bought 10 draws, but it is NOT claimed as visual parity.
  Caveats: SwiftShader renders, and the two runs sat at tick 1418 vs 1417, so single-tick
  animation phase is inside those numbers. Sensory verdict PENDING (Yasser). Evidence:
  `docs/evidence/f09_pass06/` (perf json+fps pairs, per-area stacked A/B, `closeup_*.png`,
  `closeup_method.md`, `closeup_luminance.json`).
- **Visible main-pass meshes: 173, the ≤150 guideline MISSED and stays missed by owner decision.**
- **pass 07 DEFERRED by the owner (30.12):** meltshop (48 draws) and rolling mill (46) hold the
  remaining mass and are the only route back to headroom and to ≤150 visible meshes. Do not start
  without a Go; if it runs, every merge is A/B'd at close cameras before commit, because those are
  the structures the player looks at up close.

## Owner rulings 30.12 (close-out before the live test)

Standing rule, stated once; it governs every future contradiction:

- **Records rule (owner ruling 30.12): measured audit output beats prose.** When a measured record
  and an older sentence elsewhere disagree, the record wins and the prose is void - "always rely on
  your audit facts, ignore previous claims". Applied now to **S6.5**: the DONE record dated 23.11
  (with its pitfalls and perf numbers) stands, and the old STATE.md "NOT STARTED" sentence is
  deleted from that file rather than re-argued. Correct the stale sentence; never re-open settled
  code or a closed stage gate to settle a wording dispute.

Closed in the same round:

- **pass 06 visual verdict: ACCEPTED (owner, 30.12).** The F-09 shadow/DRP look is signed off:
  mill 0.00% / meltshop row 0.34% / jetty 0.47% / EAF 1.37% (ground-shadow loss, identical
  silhouettes) plus the **DRP island 8.92%** material-finish shift, which is **accepted as a trade
  and still not claimed as parity**. The pass-06 sensory verdict is CLOSED; the stage gate stays
  closed (F-09: closed gates are not reopened). Evidence: `docs/evidence/f09_pass06/`.
- **slice2: option A - record it, pin it, do not build it (owner Go 30.12).** Settled as **D-11**.
  Code facts on `750f0d5`: `session.ts:77` "null for slice2 (no engine yet - pending redesign)",
  `:146` `this.slices['slice2'] = { entry: null, loop: null, unlocked: false }`, `:304` "(slice2 -
  no engine) never tick". What draws is `main.tsx:709-717` `ROUTE_LEGS` - one thin ground quad per
  route leg coloured by the material that travels it (PLAN_FORGED section 2 device) plus
  `stream_highlight.ts:7-8` for tap highlighting; the S6.1 audio pump (`main.tsx:268`) reads
  `slices['slice2'].loop`, which is null, so that zone stays silent. Zero `slice2` hits under
  `content/` and zero slice2 records in this ledger before D-11: no player-visible number was fake,
  the defect was an unwritten decision. Now pinned by `web/tests/fullplant_slice2_record.test.ts`.
  Building the engine stays deferred: TS engine + Python mirror + fixtures + parity + save/load +
  quests, and draw mass straight into the <=150 visible-mesh guideline already knowingly missed at 173.
- **Evidence gap found while preparing the SME queue (owner ordered the fix):** S5.4 (mill nod) and
  S5.5 (shipment/weighbridge) had **no committed evidence at all** - no `docs/evidence/s54/`, no
  `docs/evidence/s55/`, no probe script. Scope measured while writing them: in the **fullplant home**
  the mill carries only the charge-gate slide + mouth glow (`main.tsx:1468-1479`) and the dispatch
  truck is a **parked** GLB (`main.tsx:1502-1503`, its own comment: "motion stays in the standalone
  slice renderer"), while the nod channels (bar threading the stands, elongation, cooling-bed
  walk-out, hot-to-black fade, shear flash) and the weighbridge ticket exist only in the standalone
  slice5 port (`slice5/browser/mill_flow.ts`, `ship_flow.ts`, `main.tsx:198-263`, `292-360`,
  `496-515`). The probes therefore shoot both surfaces: standalone for the animation, fullplant for
  what the guided player actually sees.

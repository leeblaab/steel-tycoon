# SteelX — STATE (the only session opener)

**Read this first. Plan from `docs/PLAN_FORGED.md` (THE active plan). Do not plan from
roadmap V3/V2 or old session prompts — those are frozen history.**

## What this project is
Browser-based DRI-EAF steel plant tycoon + digital-twin process simulator (fun + learning).
React + Three.js + TypeScript frontend, deterministic tick-based sim engines. Python mirror
implementations of every slice with parity tests against the TS ports. Mobile app is the
end goal; desktop/browser for now. No-rush iterative cadence, one Go-gated micro-step at a time.

## People
- **Yasser** — SME and owner. 16 years steel-mill operations/engineering (DRP, rolling mills,
  ISO 9001/14001/45001, CMMS/TPM). Technical authority on steelmaking: his domain corrections
  are ground truth. Own numbers must come from industry sources (worldsteel, GAST, vendor refs)
  and be presented as plausible ranges, never invented precision.
- **Hermes agent** — execution. One micro-step per Go; never anticipate the next step; stop
  after the requested output and wait for "Go".

## Repo & remote
- Local: `C:\AI_LAB\SteelX` (branch `master` tracks origin).
- GitHub: `leeblaab/steel-tycoon` — **PUBLIC during the audit window**; flip private after:
  `gh repo edit leeblaab/steel-tycoon --visibility private`.
- Slim orphan history on remote (~60 MB). Full old history = local-only branch `master-legacy`,
  mirrored since 30.12 by an off-repo git bundle `C:\AI_LAB\backups\steelx-legacy-2026-12-30.bundle`
  (770.8 MB, `git bundle verify` OK / “records a complete history”). The bundle is the safety copy,
  the branch is not; never push its contents into this public repo. Restore recipe:
  `docs/_local/backups_2026-12-30.md` (untracked).
- On disk but untracked by design: `assets_incoming/` (742 MB measured 30.12), `docs/archive/`, and
  the CC0 vendor model kits under `content/_vendor/cc0/` (hash manifest + inventory tracked instead).
  `godot/` is no longer on disk: the 815.8 MB frozen prototype was deleted 30.12 after proving that
  no file under `web/` references it (`git grep godot/ -- web/` = 0 files).
- Housekeeping 30.12: ~976 MB reclaimed on disk (`godot/` 815.8 MB, `web/cache/` 148.8 MB,
  `cache/` 11.4 MB, `web/c/`, 7 stale `twin_*.log`, `Untitled 1.odt`); local `master` fast-forwarded
  to `8607b63`; merged / never-pushed branches deleted after bundling — `origin` carries `master` only.

## Current position (FORGED plan)
- **S0.1 DONE** — `content/` published in git (F-02): game JSON, cards, icons tracked; 160 MB
  CC0 kits out of git with manifest.
- **S0.2 DONE** — docs reset: STATE.md + DECISIONS.md, README corrected, license split
  (Apache-2.0 code / CC BY-SA 4.0 content / THIRD_PARTY), `npm test` made real.
- **S0.3 CLOSED** — engine gate (`engineRunning()`) + F-12 quest contract: STRICT CHAIN +
  windowed since-completion deltas for cumulative fields (`quest_tracker.ts`, tests in
  `quest_windowing.test.ts`), q1 retuned to arrived_t>=3000 (Yasser's number). Commits
  `52bda26`→`825a949`. Parked to end of Stage 0: q2/q3/opt bands, ship cadence (3–5 days),
  EAF draw vs 180 t/tap.
- **S0.4 DONE (gated by Yasser 2026-11-19: "rest looks good enough" + one specific fix)** — relight committed (`c697fc7` WIP, `81bc671` bisect session: dev
  rig-override URL params + `__steelxRig` hook, dead probe scripts deleted, A/B evidence in
  `docs/evidence/s04_ab/`). Dark-scene suspects fog + ACES tone mapping DISPROVEN by A/B
  bisect — relight v2 already fixed brightness at pixel level (mean RGB 26–38 → 55–61,
  near-black 38–66% → 7–16%). Perf caveat: headless draw/tri growth vs `perf_before.json`
  comes from slices 3–5 geometry now building in the guided flow, not a relight regression.
  Waiting on Yasser's sensory verdict before marking S0.4 DONE. **Verdict received**
  ("layout much improved, rest looks good enough") + one specific fix shipped: duplicate
  EAF ghost in slice-3 zone removed (`c45cffe`) — the single EAF lives in the meltshop;
  root cause was `Slice3` gating on the shared `'eaf'` node_id. A/B re-shot confirms
  exactly one EAF (eaffix_* evidence). S0.4 CLOSED pending final bookkeeping below.
- **S0.5 CLOSED** — persistence v2 (`371f09d`): save schema v2 (slices map + onboarding
  block, strict validation), autosave every 32 ticks + visibilitychange, boot `tryRestore()`,
  unlock re-derivation.
- **STAGE 0 CLOSED — SME tuning pass settled (Yasser via Qwen, 19.11):** q2 = ONE tap
  (`produced_t >= 180` if liquid steel; ~150 if cast product); q3 = shipment event + one-load
  proving quantity (~30–50 t), time window only as Bronze/Silver/Gold modifier, never hard
  fail in Level 1; optionals in Level 1 = gentle behavior nudges (starved ticks / idle /
  queue), ratio metrics shown on cards but NOT gated until Level 4–5; ship cadence 3–5 days
  OK for coastal feed (~10–20 kt parcels) — cargo size tied to cadence, randomized within
  band via seeded xorshift32 mirror-first, FIRST arrival pinned early/fixed for the tutorial;
  EAF tap size confirmed 180 t — draw bands ~380–450 kWh/t scrap-dominant, ~500–600 DRI-heavy
  (~70–110 MWh/tap), tap-to-tap 50–60 min (power-on 40–50), transformer ~100–140 MVA, curve
  bore-in→peak→taper; correct mirror ONLY if wildly off (<300/>700 kWh/t or <35/>90 min).
  Tuning is a content pass folded into Stage 1+ — does not stall the spine.
- Vendor-kit gate CHECKED (19.11): every GLB the fullplant scene references lives in git under
  `web/src/ports/*/browser/assets/` (jetty/drp/feed/eaf/lrf/ccm/rebar_mill all tracked);
  `content/_vendor/cc0/` is referenced by ZERO code — unused source packs only. Fresh-clone gate holds.
- **Stage 1 — Chapter 1: The Ore Belt** per PLAN_FORGED, in progress:
  - **S1.1 DONE** (`f5367c9` mirror + `8770312` TS port): registry_handoff primitives
    (transfer/reserve/release + in_transit ledger with arrival_tick, earmark lifecycle,
    closure 1e-6) — Python mirror ALL PASS incl. negatives; parity test pinned vs dump.
  - **S1.2 DONE** (`c8b3c92` core + `c4e39f3` integration, pushed): belt is a real transfer
    edge (yard→ore_buffer→drp_intake) riding GameSession (build→tick→save/restore).
  - **S1.2 visual layer DONE** (`38aca98`, pushed): OreBelt instanced tokens riding
    GameSession; live-browser verified (token count == min(ledger,48) every sampled frame).
  - **S1.3 CLOSED** (sensory verdict PASSED — Yasser "Perfect", 20.11; F-09 no reopening)
    — hero swap #1 per F-06: procedural DRP shaft (`tools/blender/drp_shaft.py`, 668 tris / 59 KB) +
    jetty rebuild (procedural pier + Kenney crane/ship kitbash, 1,730 tris / 126 KB),
    both built at FINAL scene size (scale 1, named pivots). Old `drp.glb` (20.8 MB) +
    `jetty.glb` (21.0 MB) DELETED in the same commit; all three consumers re-pointed
    (fullplant + slice1 + slice3). Gates measured: suite 30/234, all 3 ports build,
    full-campaign smoke zero console errors, GLB download 77.3→16.5 MB, tris/frame
    1.40M→6.8k, visible meshes 143 (≤150), headless fps 6→51. Evidence: `docs/evidence/s13/`.
  - **S1.4 DONE (code + objective gates; SME sensory verdict PENDING)** — ore-yard mound
    fill: `yardMoundView` pure projection (shared/ore_belt.ts, MOUND_REF_T = 5000 t design
    value), rAF-driven cone mound in the raw yard (scale = yard_ore ledger tonnage), static
    scrap bin + stacker boom (scrap is truck-fed, only ore rides the belt). +5 projection
    tests. Live probe: mound scale == projection on all 20 sampled frames while the plant
    ticks, zero console errors (`docs/evidence/s14/`). **Stage 1 objective work complete.**
  - NEXT: **Stage 2 — The Heat**: S2.0 heat-phase enum (mirror-first) → S2.1 EAF hero swap
    → S2.2 heat-cycle animation (SME non-negotiables in PLAN_FORGED S2.2).
  - **S2.0 DONE** — heat-phase enum (`charge/melt/refine/tap` + `phase_progress`) added
    mirror-first to `slice4_mirror.py` + 1:1 TS port: PURE DERIVATION from the existing
    countdown (bands 15/55/20/10%, sme_pending design values) — tap timing, events,
    counters, balance UNCHANGED (max raw balance 2.84e-14 identical). Mirror P1-P3 phase
    contract tests PASS; parity dump regenerated; +3 parity tests (suite 30 files / 242).
  - **S2.1 DONE (code + objective gates; SME sensory verdict PENDING)** — hero swap #2:
    procedural EAF (`tools/blender/eaf_hero.py`, 712 tris / 59 KB; pivots pivot_vessel /
    pivot_roof, electrode_a/b/c, ladle/ladle_car/ladle_bath, tap_spout, state_light).
    Old `eaf.glb` ×2 DELETED same commit (−3.2 MB); fullplant + slice3 + slice4 re-pointed
    (slice3 shares slice4's asset). NEW CONVENTION: `merge_static_by_material` at export —
    statics join to 1 draw/material, pivot/animatable parts stay named (visible meshes
    173→141 ≤ 150 after the EAF's 30 parts blew the budget). Suite green, 3 ports build,
    campaign smoke 0 errors. Evidence: `docs/evidence/s21/`.
  - **S2.2 DONE (code + objective gates; SME sensory verdict PENDING)** — heat-cycle
    animation driven by the S2.0 enum: `shared/eaf_heat_pose.ts` pure pose targets (+10
    tests) + `EafHeatCycle` renderer (roof swings SIDEWAYS on charge, electrodes bore on
    melt, heavy ~35° tilt on tap with 1.1 s smoothing, fat incandescent stream + near-white
    core, restrained sparks, smoke, ladle glows + travels to LF). Sub-tick wall-clock frac
    interpolation (1-tick tap band would otherwise never animate); paused = hold pose.
    Live probe timeline verified ALL phases (roof 69°, tilt 26.8°→35°, stream gated, ladle
    2.15→4.54→LF glow 1.79); 148 meshes ≤150; 0 console errors; suite 31 files / 252.
    Evidence: `docs/evidence/s22/`. **STAGE 2 objective work complete.**
  - NEXT: **Stage 3 — The Route**: S3.1 handoffs #2/#3 (scrap yard→EAF, DRI stockpile→EAF;
    mirror-first registry transfers + fill levels on all yards/buffers) → S3.2 state lights
    + amber rings wired to existing `starved`/`wait` events. Sensory verdicts pending for
    S1.4, S2.1, S2.2 (Yasser AFK during the batch; play and judge on return).
  - **S3.1 DONE (code + objective gates; SME sensory verdict PENDING)** — handoffs #2/#3:
    `mirror/meltshop_feed_mirror.py` (N1-N5 PASS) → `shared/meltshop_feed.ts` on the frozen
    S1.1 primitives: scrap edge (slice1 `dispatched_t` Δ → scrap_bucket → eaf_scrap) + DRI
    edge (slice3 `discharged_t_total` Δ [new additive counter, mirror-first] → dri_feed_buffer
    → eaf_dri); interfaces join on EAF commission; owner-tagged consume at heat start,
    shortfall events never fabricate; closure usable+transit+consumed == deposits (1e-6).
    Session wiring + save block (restore byte-exact verified). Fill levels: scrap bin gauge
    (yard_stock/5000), DRI tank gauge (buffer_t/capacity), EAF interface gauges (200 t ref).
    Parity: 60-tick three-engine dump row-by-row; suite 32 files / 259; gauges 12/12 frames;
    tap-time meshes 150 ≤150; 0 console errors. Evidence: `docs/evidence/s31/`.
    CONTRACT READING (flagged for Yasser): engines stay replay ports (S1.2 precedent); hard
    production gating on feed stock is a later explicit rule change.
  - NEXT: **S3.2 state lights + amber rings** (existing `starved`/`wait` events + feed
    shortfall). Gate: starve the DRP on purpose → plant visibly amber where it hurts.
  - **S3.2 DONE (code + objective gates; SME sensory verdict PENDING)** — state grammar
    live: `shared/state_lights.ts` pure projection (idle desaturated / running green pulse /
    blocked-starved AMBER #ffb347; feed shortfall overrides busy). ONE instanced draw for
    all 4 machine rings (DRP/EAF/CCM/bar mill) — per-instance color+scale, unbuilt hidden.
    Wired to EXISTING signals: zone inspection tone + S3.1 feed shortfall/empty EAF scrap
    interface (`feedAmberSignal`). slice3 inspector extended: last heat SKIPPED → 'waiting'
    (card + ring agree; auto-recovers on next charged heat). Draw budget kept: smoke 3→2,
    decorative DRI tank shell removed → tap-time 149 ≤150. GATE PROVEN LIVE: deliberate
    DRP starvation (buffer emptied before scripted heat tick 120) → "heat SKIPPED: buffer
    short" → ring green→amber, screenshot-verified. Suite 33 files / 269; 0 console errors.
    Evidence: `docs/evidence/s32/`. **STAGE 3 COMPLETE.**
  - NEXT: **Stage 4 — Cast** per docs/PLAN_FORGED.md (read the stage before starting).
    Sensory verdicts pending: S1.4, S2.1, S2.2, S3.1, S3.2 (Yasser AFK batch).
  - **S4.1 DONE (code + objective gates; SME sensory verdict PENDING)** — hero swap #3:
    procedural caster arc `tools/blender/hero_ccm.py` → ccm_hero.glb (712 tris / 52 KB,
    7 draws + pivot_turret/pivot_mold): turret with 2 ladle seats (turret_load joined),
    copper curved mold (mold_unit joined), straightener stands, roller table, yellow
    torch gantry + traveling torch_head. Old 1.6 MB ccm.glb soup DELETED same commit
    (both fullplant + slice4 scenes swapped). Draw budget held via join_named (new lib
    helper): co-moving parts merged — EAF perf re-export (electrodes 3→1 shared bore,
    arms 3→1, roof+cap, rim+spout; geometry identical, S2.2 pose regression green).
    Tap-time 150 ≤150, idle 147; heroParts rig hook verifies named pivots live; suite
    269/33; 0 errors; screenshot-verified (reads as a caster). Evidence docs/evidence/s41/.
  - NEXT: **S4.2** billet rows instanced + emissive hot→cold fade tied to sim billet age;
    ladle car EAF→LF→caster on rails. Gate: a full heat runs charge→tap→cast visibly.
  - **S4.2 DONE (code + objective gates; SME sensory verdict PENDING)** — cast chapter
    complete: `shared/caster_pose.ts` pure projections (casterPoseView from ccm.busy_ladle_id;
    billetYardView + lastCastAgeTicks from billet_yard_t + "CCM casts ladle" events).
    CcmHero animates the S4.1 pivots live (heavy turret indexing tau 1.4 s, mold oscillation
    ±0.045 @0.9 Hz while casting, torch traverse, strand glow only while casting). BilletRows:
    18 static meshes → ONE InstancedMesh with per-instance emissive (shader: emissive ×
    diffuseColor.rgb carrying instanceColor) hot→cold fade; slice4 events are PER-TICK, so
    a renderer-side ref remembers the last cast tick. Ladle car continues EAF→LF→caster
    (casting-ladle-first selection; LADLE_CCM_X 9.5). GATE PROVEN: full heat charge→melt→
    tap→cast walked tick-by-tick, ladle reached x>8.5, billet gradient newest=1→cooled,
    max meshes 134 ≤150 (17 draws freed), suite 34 files / 280, 0 errors. Evidence
    docs/evidence/s42/ (5 phase screenshots; vision-model rate-limited at capture time —
    objective hooks verified, sensory pass pending with Yasser). **STAGE 4 COMPLETE.**
  - NEXT: **Stage 5 — Mills & Shipment** per docs/PLAN_FORGED.md: S5.1 EXTEND existing
    slice5 mirror event outputs (do NOT rebuild the engine), mirror-first.
  - **S5.1 DONE (code + parity gates; Qwen4-max audit REPORT-ID 1 PENDING)** — slice5
    mirror event-output extension, commit `0f56557` (pushed): mill phase grammar
    reheat→rolling→cooling→shear derived from the roll countdown (S2.0 heat-phase pattern,
    no new timing rules); additive events/counters `reheat_discharges`/`shear_cuts`/
    `bundles_strapped` + pure views `mill_phase_view`/`mill_process_view`/`product_yard_view`;
    two routes per F-08 (rebar LIVE 6 stands, wire_rod defined-but-idle 10 stands) with
    validation + pre-S5.1 state heal; tonnage-only, dispatch/revenue/balance UNCHANGED;
    fixture seed11_120 extended. Focused parity 24/24, suite **34 files / 289 tests green**,
    fullplant build OK — evidence `docs/evidence/s51/`. Mailbox: `inbox/CODER_REPORT.md`
    (REPORT-ID 1) awaiting `inbox/AUDIT.md` verdict from pinned cron auditor.
  - NEXT: **S5.2 Dispatch revenue counter ONLY** (tonnage × price at dispatch; NO wallet/
    upgrades/spend — F-07 breadth freeze guard), after audit verdict lands.
  - **S5.3 DONE (code + objective gates; SME sensory verdict PENDING)** — hero swap #4:
    procedural rebar mill (`tools/blender/hero_rebar_mill.py`) replaces the rm-1024
    ComfyUI GLB in ONE commit `bc5ee41` (add+delete law): beam-heating furnace + roller
    table + 4 twin-column stands + run-out; named `charge_gate` node slides while feeding.
    Budget PASS 572/2500 tris, 42,848/150,000 B (old GLB 1.63 MB deleted, 38x lighter).
    Wired in slice5 twin + fullplant (`RebarMillFullplant`, busy from SESSION state);
    suite 34/292 green, both vite builds OK, browser screenshot-verified at :5179
    (idle close-up, mid-roll hot bar, zone fit — docs/evidence/s53/). Scoping decision
    AWAITING YASSER SIGN-OFF: reheat furnace folded INTO the rebar-mill hero (no separate
    layout slot; wire-rod hero deferred per "V3 covers the rebar branch only").
  - **AUDIT OF 2 = PASS (21.11, auditor cron)** — REPORT-ID 1 closed as superseded by S5.1
    commit `0f56557` + S5.2 `04c7d91`; both verified against PLAN_FORGED (phases pure-derived,
    additive-only, revenue = 98.0 t x $635 B500B midpoint = $62,230 fixture match). Non-blocking
    nits logged: S5.5 relabel "Shipped from the mill" (counter is plant-wide), REPORT-ID 3 must
    cover S5.3, STATE length/suite-count housekeeping (fixed here).
  - **S5.3b DONE (uncommitted; SME sensory PASSES with one fix applied)** — hero swaps #5/#6:
    procedural gantry yards (`tools/blender/hero_gantry_yard.py` -> `gantry_yard_billet.glb` +
    `gantry_yard_product.glb`, 876 tris / 69.2 kB each, budget PASS) replace the inline yard
    code in slice5 main.tsx (-191/+88 lines: deleted YardCrane/BilletYardModel/makeGantrySide/
    ProductRack/GantryCrane/ProductYardModel; ONE shared `GantryYardHero` component). Yasser
    pass-2 fix applied: `YARD_SCALE_H = 1/3` re-pinned by hero centre (`YARD_CZ = 5.88`, hero
    geometry runs z=0..11.76 forward from origin). Slice5 relit to the fullplant golden-hour
    rig (warm sun 3.2, hemisphere fill, ACESFilmic tone mapping, shadows). Mid-run browser
    screenshot-verify at :4173 (tick ~32/38): all checks YES — coherent yards (floor+rails+
    rack bays+crane bridge on rails), no scattered/floating parts, both smaller than mill and
    flanking it, stock shown iff telemetry says so. Evidence `docs/evidence/s54_pre/`
    (yard_heroes_scaled.png, yard_heroes_clean_build.png). Suite 34/292 green after final
    clean build (`index-qy9K4r8F.js`). TEMP DEBUG scene-capture hook added during probing was
    REMOVED; clean-build hash matches pre-hook.
  - **S5.3c DONE (uncommitted until this commit; SME sensory PASSES)** — dispatch crane box
    stand-in REPLACED by a moving flatbed truck fleet (Yasser: "this dispatch crane looks
    ugly ... replace with 2 or 3 moving trucks"): procedural `tools/blender/hero_truck.py` ->
    `flatbed_truck.glb` (264 tris / 22.5 kB; cab+flatbed+bundle named nodes, 6 wheels —
    WHEEL_R=0.30, axles x=-0.75/-0.45/+0.45 fixed over two vision passes). main.tsx: deleted
    `DispatchCraneModel` + flying-box `DispatchMove` + `LAYOUT.crane`; new `TruckFleet` = 3
    GLB clones (clone per load-bearing truck), frame-eased route productYard(3)->orders(9.5)
    fanning to dock z, wheel-roll while moving, layby parking (`TRUCK_PARK_X`/`TRUCK_LAYBY_Z`)
    when idle; sim UNTOUCHED (moves still from tick deltas + crane_busy_order). Suite 34/292
    green after swap; GLB bundles + fetches 200; mid-run screenshot: fleet visible in the
    dispatch area. NOTE: R3F scene-graph probes unreliable in prod builds — verify visually,
    not via fiber walks (see DECISIONS S5.3b).
  - NEXT: **S5.4 mill nod animations** per PLAN_FORGED (glowing bar threads stands getting
    longer as it thins; cooling-bed walk-out with glow fading to black; reheat discharge glow;
    bundle strapping) — Yasser Go'd S5.4 + "once done proceed to next" (S5.5), AFK during batch.
  - **S5.4 DONE (code + objective gates; SME sensory verdict PENDING)** — commit `0743d68`
    (pushed): mill nod animations driven by the S5.1 mill_process_view via a NEW pure
    projection layer `web/src/ports/slice5/browser/mill_flow.ts` — per-tick `MillFlow`
    (phase, barHeadX −0.81→0.84 elongation, bedWalk, glowFade hot→black, strap cue),
    deterministic no-RNG (rule 5), interpolated between ticks with sub-tick wall-clock frac
    (S2.2 pattern). `RebarMillModel` renders: reheat discharge glow at furnace mouth, glowing
    bar threading the stands getting longer as it thins, cooling-bed bars walking out with
    emissive fading to black, shear/strapping flash at bed exit. Emissive materials
    `toneMapped:false` — ACES desaturated hot-metal orange toward tan (the "flat yellow paint"
    vision reads); fixed. +9 projection tests; suite **35 files / 301 green**. Live gate:
    RAF-freeze pixel probes at :4173 (big viewport) show emissive-orange px during the
    rolling window (busy [5,10],[12,17],… roll_ticks=6); tick-by-tick timeline matches sim.
    Caveat logged: RAF keeps repainting between CDP screenshots — freeze
    `requestAnimationFrame` before pixel-probing a stepped (paused) twin. Evidence in
    browser workspace (frozen_t7.png). Sensory pass with Yasser pending; S5.3 scoping
    sign-off still awaited.
  - NEXT: **S5.5 shipment/finish stage** per PLAN_FORGED ("Shipped from the mill" relabel per
    auditor nit) — Go'd by Yasser ("once S5.4 is done proceed to next").
  - **S5.5 WIP pushed `4a7ff1b` (21.11, end-of-session save at Yasser's request)**: pure
    projections `ship_flow.ts` (yardBundles = floor(t/2 t) strapped-bundle count matching
    productYardView math; weighbridgeTicket while a loaded truck is on the bridge — 7 tests) +
    main.tsx FinishedBundles (InstancedMesh hex stacks in product yard), Weighbridge (deck +
    amber kerbs + ticket label at dock), ShipmentCounter billboard ("Shipped: X t").
    inspection_cards nit "Shipped from the mill"→"the plant". Suite 36 files / 308 green,
    vite build clean.
  - **S5.5 CLOSED (objective gates; SME sensory verdict PENDING)** — browser verification +
    campaign-walk gate done (23.11): slice5 twin :4173 shows "Shipped: 98.0 t" billboard,
    Weighbridge label + deck, bundle stacks in product yard. Fullplant :4178 full guided
    campaign walked FROM A TRUE FRESH BOOT (tick 0, index 0): all 22 steps (18 builds), park
    gate passed on quest completion, milestone flipped `index = -1`; slice5 scenario ran to
    completion (O1/O2 done, O3 failed @deadline 120 — expected fixture behaviour),
    dispatched_t_total = 98.0 t, revenue_usd = $62,230 (fixture match). Reload-safe +
    ledger-closed after restore: belt and meltshop-feed ledgers delta 0 vs deposits; zero
    console errors on the walk. Visual nits for the sensory pass (NOT fixed — F-09 applies
    only to closed gates; these ride with Yasser's verdict): label overlap at mid zoom,
    "Shipped" is an HTML billboard not a mesh, plant cluster small at default camera,
    weighbridge kerbs subtle. **Stage 5 objective work complete.**
- **STAGE 6 IN PROGRESS — S6.1–S6.4 committed WIP `9af6b21` (23.11, offline session).**
  Yasser approved Stage 6 end-to-end ("go for stage 6, all listed, do not stop i will be
  AFK") and decided S5.3 scoping: "leave the furnace for now (as it is only visual)" —
  reheat stays folded into the rebar-mill hero; wire-rod hero deferral accepted (see
  DECISIONS.md). Shipped in `9af6b21`: `audio_kit.ts` (WebAudio synth clang/thud/alarm/
  chime/confirm + melt-roar on/off; pure `cuesForEvent`/`roarActiveAfterEvent`; localStorage
  mute; pointerdown unlock), `stream_highlight.ts` (tap-a-stream route highlight + cap-3
  heat-complete toasts, pure mapping), `cutaway_cards.ts` (EAF + DRI SVG cross-sections
  driven by real sim phases — HEAT_PHASE_BANDS contract, standby stage −1) and main.tsx/
  index.html wiring (+355: event-cursor pump over slice loops, placement dust+thud+fx-shake,
  StreamStrips tap hit-test, CutawayCard in equip popup, mute toggle). `stage6_pure.test.ts`
  14/14. Suite **37 files / 322 green** (re-measured 23.11), vite build clean, browser
  screenshot-verified. Rule 5 held: audio/FX are pure projections of state.
  - **S6.5 NOT STARTED — Poly Haven ground/cladding textures + KTX2 + 1K HDRI env.**
    Blocked offline (host resolution fails). Recon done: `KTX2Loader` + basis transcoder
    present in `web/node_modules/three/examples/jsm`; ImageMagick + ffmpeg on PATH for
    KTX2 conversion; Poly Haven CC0 already credited in THIRD_PARTY.md.
  - **UNRESOLVED — owner ruling needed:** this file's Stage-6 section says **S6.5 NOT STARTED**,
    but `DECISIONS.md:191-211` records S6.5 **DONE** (23.11) with its KTX2/HDRI wiring, pitfalls and
    perf-gate numbers. A settled decision is not reopened in chat or code (AGENTS.md §2), so nothing
    here changes in code; Yasser rules which record stands and the losing line gets corrected.
  - **S6 sensory verdict PENDING** (audio + juice + cutaways are Yasser's to judge).
- **PUSH PENDING:** local `master` is **ahead of origin by 2** (`06767c3`, `9af6b21`) —
  offline all of 23.11; push when back online. *(Cleared: pushed 06.12, remote master =
  merge `8b8df5a`.)*
- **EXTERNAL PASS MERGED (06.12):** PR #1 `codex/stability-visual-pass-01` (ChatGPT/Codex)
  merged to master via `--no-ff` after the full verification gate at `d2007b8` (suite
  39/332, build:fullplant + dist/basis OK, prod-preview asset probe 19/19, dev boot clean,
  decision buttons + live KPIs exercised). What it brought: all absolute `C:/AI_LAB` paths
  gone from web/src (portability), `setTranscoderPath` BASE_URL fix (latent master bug —
  `/basis/` broke under relative base), management-desk HUD + `management_kpis.ts` pure
  projection with loud-failure tests, `dev:fullplant`/`build:fullplant` scripts. Yasser's
  sensory verdict: "okay improvement… overall look is okay (improved)" — keep. Remote branch
  deleted; PR #1 MERGED. Logged for the perf pass (NOT merge blockers): HUD flicker +
  animation lag noticed during play — pre-existing render-loop behavior, branch touched no
  scene code.
- **PR #2 MERGED (06.12, `73cc5fe`):** `codex/industrial-continuity-pass-01` (perf continuity
  pass) merged with the F-09 draw gate still red — Yasser's explicit option-1 decision after
  the GLB audit disproved the hidden-sub-mesh theory. Fixed probe: branch start 374 draws/fps 7
  -> **279.6 draws/fps 26** (infra batching + GLB load-time merge + yard-prop/RTG batching,
  `eac7a26`); master baseline 181.6; gate <=224 open by ~56 draws. Follow-up perf pass scoped
  in DECISIONS.md (shadow-cast budget + DRP unique meshes). Evidence: `docs/evidence/codex_pass02/`.

## The game as it plays today
Fullplant app (`web/src/ports/fullplant`, dev port 5178 via `start_digital_twin_v2.bat` —
detached vite servers, logs `twin_<port>.log`). Onboarding quest chain at top of right pane:
step 1 Welcome → 2 Jetty & Ship Cadence → 3 Scrap Grades → 4 Ore Belt — Port to Plant.
Five slice sims complete (slice1 berth/jetty, slice2 yards+DRP supply, slice3 DRP, slice4
EAF/LF/CCM, slice5 mills); each is a pure tick engine with a Python mirror + parity tests.

## Hard rules (violations have burned us before)
- **Loop discipline:** before ANY tool call, check the identical call hasn't already returned
  this turn. If yes — answer from what's in hand and stop.
- Mirror-first: sim logic is proven in a Python mirror, then ported to TS with parity tests.
- Deterministic test failures are not flaky — diagnose from the failure in hand.
- Engine slice IDs (`slice1..5`, catalog entries, quest mapping) never get renamed for
  presentation reasons; "Chapter" is presentation-only naming.
- Closed stage gates never reopen (anti-polish rule, F-09).
- Unknown values are asked, never invented.

## Verified facts (measured, not remembered — re-measure if in doubt)
- Test suite: `cd web && npm test` → **39 files / 332 tests green**, 0.59 s (re-measured 30.12 on
  master `8607b63`; prev 06.12 at `8b8df5a`, before that 37/322 at `9af6b21`, 23.11).
- Build: `cd web && npm run build:fullplant` clean in 428 ms at `8607b63` (chunk-size warning expected).
- Fresh-clone gate passed at S0.1 (stranger's clone builds and plays step 1).
- Remote master head: `8607b63` (PR #3 merge, 30.12) and local `master` is in sync with it (0 ahead /
  0 behind). Trust `git log -1` over any date-stamped sentence in this file.
- S1.3 perf (headless SwiftShader, relative deltas only): GLB download 16.5 MB, tris/frame 6.8k,
  visible meshes 143, fps 51. Baseline + after JSONs in `docs/evidence/s13/`.

## Key docs
| Doc | Role |
|---|---|
| `docs/PLAN_FORGED.md` | THE active plan (stages, gates, visual spec, F-decisions) |
| `STATE.md` | this file — session opener only |
| `DECISIONS.md` | settled decisions ledger (F-01…F-10 + audit-derived) |
| `docs/gameplay.md`, `docs/economy_spec.md`, `docs/sim_loop_spec.md`, `docs/foundations_definitions.md` | live contracts/specs |
| `docs/audit_1_architecture_qwen.md`, `docs/audit_2_visuals_qwen.md` | external audit evidence (findings not all verified) |
| `docs/Raodmap V3.md`, `RoadMap_V2.md`, old session prompts | FROZEN history — never plan from these |
- [x] AUDIT S5.1 report-1 — closed as superseded by AUDIT OF 2 (PASS, 21.11)

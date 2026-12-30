# S5.4 — mill nod: how this evidence was made, and what it does and does not prove

Stage: S5.4 (rolling-mill "still alive" motion). Repo state when measured: `750f0d5` (master, PR #8 merged).
Node v24.13.0 / npm 11.6.2, Windows, Playwright chromium with `--use-gl=angle --use-angle=swiftshader`, viewport 1280x800.

## 1. Exact commands, in order

Headless flow table (no browser, no clock — it imports the port own engine and animation code):

```
# from web/
npx tsx scripts/s54_s55_flow_table.ts ../docs/evidence
```
writes `s54/s54_flow_table.json` and `s55/s55_flow_table.json`.

Standalone slice5 port (the port that owns the S5.4/S5.5 stage cards):

```
npx vite --config src/ports/slice5/browser/vite.slice5.config.ts --port 5210 --strictPort   # terminal 1
node scripts/s54_mill_nod.mjs http://localhost:5210/ ../docs/evidence                      # terminal 2
```
writes `s54/s54_idx004..009.png` (roll cycle 1) and `s54_idx025..030.png` (roll cycle 4).

Fullplant home (production build, home cameras):

```
npm run build:fullplant
npx vite preview --config src/ports/fullplant/browser/vite.fullplant.config.ts --port 4178 --strictPort  # terminal 1
node scripts/s54_s55_home_gap.mjs  http://localhost:4178/ ../docs/evidence   # terminal 2 — idle-state pair
node scripts/s54_s55_home_busy.mjs http://localhost:4178/ ../docs/evidence   # terminal 2 — mid-roll pair
node scripts/s54_s55_home_chain.mjs http://localhost:4178/ ../docs/evidence  # terminal 2 — 2000-tick behaviour trace
```
`s54_s55_home_busy.mjs` writes the **mid-roll** pair `s54_home_mill_a.png` / `s54_home_mill_b.png` plus
`s54_home_busy_state.json`; `s54_s55_home_gap.mjs` writes the **idle** pair
`s54_home_mill_idle_a.png` / `s54_home_mill_idle_b.png` plus `s54_home_idle_state.json`. (It also writes the
`../s55/s55_home_dispatch_idle_*` pair; the idle wait is verified in-page — the probe does not assume the mill is
idle, it ticks until `mill.phase` is null and records `idle_wait` in the state file.) Every still pair therefore
travels with a JSON that states the plant tick, s5 tick, `mill.phase`, `mill.busy`, crane task id, yard tonnages,
`sceneMeshes` and `heroParts` at shot time.

Pixel statistics (same ROI method and same |Δlum| > 24 split as `docs/evidence/f09_pass06/closeup_method.md`):

```
& (python from the runtime bundle) scripts/s54_s55_lum_stats.py ../docs/evidence
```
exactly: `C:\Users\learn\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`.
writes `s54/s54_lum_stats.json` and `s55/s55_lum_stats.json`.

Anything started here must be stopped: `Get-NetTCPConnection -LocalPort 5210,4178 -State Listen` then kill the owning process.

## 2. What the engine says actually happens (measured, headless)

From `s54_flow_table.json` (`src/ports/slice5/browser/sim.ts` + `mill_flow.ts`, scenario `fixtures/slice5/*`):
120 ticks, 120 state records, `roll_ticks = 6`, 10 roll cycles. Mill busy starts at record idx
4, 11, 18, 25, 32, 39, 46, 53, 60, 67. Phase bands by residence progress: reheat 0–0.30, rolling 0.30–0.55,
cooling 0.55–0.80, shear 0.80–1.00. Four stands at x = −1.05, −0.45, 0.15, 0.75; bar elongation runs 1 → 12.
`fixture_verify.ok = true` (the headless records match the frozen parity fixtures).

Frames shot (picked from the phase table, not eyeballed):

| idx | tick | phase | progress | elongation | barHeadX | what the still shows |
|---|---|---|---|---|---|---|
| 4 | 5 | reheat | 0.00 | 1.0 | — | furnace mouth glow only, no bar in the stands |
| 5 | 6 | reheat | 0.17 | 1.0 | — | discharge flash |
| 6 | 7 | rolling | 0.33 | 2.47 | −0.81 | bar head entering the first stand |
| 7 | 8 | rolling | 0.50 | 9.80 | 0.84 | glowing bar threaded through the stands |
| 8 | 9 | cooling | 0.67 | 12.0 | — | bar on the bed, glow down to 0.53 |
| 9 | 10 | shear | 0.83 | 12.0 | — | shear head down, glow 0 |

Zero console errors during the capture; the port prints `[S5 verify ALL MATCH]`.

## 3. Pixel evidence (ROI luminance)

ROIs are pixel boxes in the 1280x800 stills. `hot_orange` = R > 200 and 90 ≤ G ≤ 210 and B < 110.
`MILL_PORT` (300,320,780,540) = 105,600 px. `MILL_HOME` (520,350,780,560) = 54,600 px.

Standalone port, per shot (tick, hot_orange px, mean lum): (5, 2818, 37.70) (6, 2507, 37.03) (7, 2626, 37.24)
(8, 2548, 37.18) (9, 4559, 40.27) (10, 2197, 38.28). Consecutive pairs, changed px at |Δlum| > 24:
4190 / 1181 / 633 / 3094 / 2523. The ROI changes on every tick of a roll cycle.

Fullplant home, mill ROI, two stills separated by one `stepPlant()` plus the wait for the frame (so the live plant
clock advances a few ticks between them; both states are in the paired state JSON):

| pair | state at shot (from `s54_home_busy_state.json` / `s54_home_idle_state.json`) | changed >24 | changed >4 | mean lum before → after |
|---|---|---|---|---|
| `s54_home_mill_a/b` | **mid-roll**: `mill.busy true`, `phase "rolling"`, `phase_progress 0.80`, s5_tick 8 → 12, plant tick 408 → 412, billet yard 80 → 70 t | 0 | 1560 | 100.37 → 100.06 |
| `s54_home_mill_idle_a/b` | **idle**: `mill.phase null`, `mill.busy false`, crane task null, s5_tick 1445 → 1450, plant tick 1845 → 1850, both yards 0 t | 0 | 0 | 97.17 → 97.17 |

So in the standalone port the roll bar animates and moves light across the ROI (thousands of px per tick); in the
home, even when the state machine is verifiably mid-roll, nothing in that ROI crosses the >24 threshold — the only
movement is a sub-threshold drift (1560 px at >4, mean lum −0.31, and `hot_orange` pinned at 1937 px in both stills —
the glow is not changing either). The roll-bar / stand-threading animation lives
in the standalone slice5 renderer, not in the fullplant home renderer.

The home cameras are not invented: mill target `[36, 1.5, −8]`, view `[15, 22, 14]` is the F-09 pass-06
`mill_close` camera (fullplant zone `slice5` at `[36, 0, −8]`, `src/ports/fullplant/browser/layout.ts:17-23`);
both probes build the whole 18-node plant before shooting, so at shot time `heroParts` (10 named hero sub-meshes)
are all present and `sceneMeshes` is 179 for the mid-roll pair and 175 for the idle pair. The mid-roll window is
reached by alternating build passes with tick bursts — one build pass alone stalls at 3 nodes (see §5).

## 4. HUD caveat that must travel with these stills

The standalone panel heading is `<h2>Counters @ tick {rec.tick}</h2>` (`src/ports/slice5/browser/main.tsx:632`) but
the numbers under it come from `final.counters` (`main.tsx:579`) — the **final** run values. So at tick 6 the panel
reads "Mill rolls completed 10". That is a presentation artifact of the twin-HUD screenshot rig, **not** simulator
evidence. The engine truth for those numbers is `s54_flow_table.json` / `s55_flow_table.json`.

## 5. The home-chain reality gap (measured; decision owed by the owner)

`scripts/s54_s55_home_chain.mjs` builds the whole 18-node plant the way a player must (the guided sequence is
quest-gated: one build pass alone reaches only 3 nodes — jetty, scrap_yard, conv_ore_drp — so build passes and tick
bursts must alternate), then walks 2000 slice5 engine ticks (plant tick 2400). Full trace in
`s54/s5_home_chain.json`. Measured:

- slice5 counters after 2000 ticks: 10 carrier moves, 10 rolls, 10 dispatch moves, **98.0 t dispatched, $62,230**,
  yield loss 2.0 t, `balance_error 2.13e-14` (ledger closed). Orders: O1 39.2 t completed, O2 39.2 t completed,
  O3 19.6 t **failed** (deadline tick 120).
- Mill in a phase for **60 of 2000 ticks** (reheat 20, rolling 20, cooling 10, shear 10; first phase s5_tick 5);
  rolling + cooling 30 ticks. Longest run with no phase: **1927 consecutive ticks**. Dispatch crane busy 33/2000.
- `dispatch_moves_blocked_empty = 1943` of 2000: from about s5_tick 80 onward `billet_yard_t = 0` and
  `product_yard_t = 0`.
- **Where the tonnes went:** slice4 made **186.935 t of billets and all of it is still sitting in slice4
  `billet_yard_t` (186.935)**. The `conv_billet_rebar` conveyor is built but moves no tonnage into slice5;
  slice5 billet yard only drains its scenario-initial 100 t (peak 90 t) to 0. slice4 starves too:
  `heats_tapped 5`, `heats_starved 1945`.
- The home card reports it honestly: `Idle — no batch on the rolls.` / `Shipped from the plant: 98.0 t dispatched.`

Facts that follow: at home the rebar mill is idle roughly 97 % of ticks and runs exactly one scenario worth of work
(10 batches), so the S5.4 motion — even if ported to the home renderer — would be visible for 30 of 2000 ticks.
Two separate gaps, both owner decisions rather than fixes to make unasked: (a) no billet tonnage flows
slice4 → slice5 at home, (b) the roll-bar animation exists only in the standalone port. Same class of gap as the
slice2 record-vs-sim gap closed as D-11.

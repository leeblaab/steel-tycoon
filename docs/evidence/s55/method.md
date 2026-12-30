# S5.5 — shipment stage: how this evidence was made, and what it does and does not prove

Stage: S5.5 (dispatch / weighbridge ticket "still alive" motion). Repo state when measured: `750f0d5`
(master, PR #8 merged). Node v24.13.0 / npm 11.6.2, Windows, Playwright chromium with
`--use-gl=angle --use-angle=swiftshader`, viewport 1280x800. The companion note
`docs/evidence/s54/method.md` carries the same commands, camera provenance and HUD caveat; the home
behaviour trace both notes cite is `docs/evidence/s54/s5_home_chain.json`.

## 1. Exact commands, in order

Headless flow table (no browser, no clock — it imports the port own engine plus the scene move code):

```
# from web/
npx tsx scripts/s54_s55_flow_table.ts ../docs/evidence
```
writes `s54/s54_flow_table.json` and `s55/s55_flow_table.json`.

Standalone slice5 port stills (the port that owns the S5.5 stage card):

```
npx vite --config src/ports/slice5/browser/vite.slice5.config.ts --port 5210 --strictPort   # terminal 1
node scripts/s55_shipment_shots.mjs http://localhost:5210/ ../docs/evidence/s55/s55          # terminal 2
```
writes `s55_idx066.png` … `s55_idx071.png` at the dock camera `target [6, 1.0, 0] view [0, 24, 12]`.
Each still is pinned to a record index in `s55_flow_table.json` by a step-driven playhead, and the ticket
string is read off the page (`#labels .blabel`) rather than transcribed by hand.

Fullplant home (production build, home cameras):

```
npm run build:fullplant
npx vite preview --config src/ports/fullplant/browser/vite.fullplant.config.ts --port 4178 --strictPort  # terminal 1
node scripts/s54_s55_home_gap.mjs  http://localhost:4178/ ../docs/evidence   # terminal 2 — idle-state pair
node scripts/s54_s55_home_busy.mjs http://localhost:4178/ ../docs/evidence   # terminal 2 — mid-dispatch pair
node scripts/s54_s55_home_chain.mjs http://localhost:4178/ ../docs/evidence  # terminal 2 — 2000-tick behaviour trace
```
The dispatch pairs use each script DOCK camera, home target `[43.45, 1, -13]` view `[0, 24, 12]`. That is
not an invented angle: the home weighbridge deck sits at local `[7.45, 0.14, -5.0]`
(`src/ports/fullplant/browser/rolling_mill_infrastructure.tsx:227`) and the parked truck GLB at local
`[9.4, 0, -5.0]` (`src/ports/fullplant/browser/main.tsx:1503`), both inside the fullplant `dispatch` node.

Pixel statistics (same ROI method and same |Δlum| > 24 split as `docs/evidence/f09_pass06/closeup_method.md`):

```
& (python from the runtime bundle) scripts/s54_s55_lum_stats.py ../docs/evidence
```
exactly: `C:\Users\learn\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`.
writes `s54/s54_lum_stats.json` and `s55/s55_lum_stats.json`.

Anything started here must be stopped: `Get-NetTCPConnection -LocalPort 5210,4178 -State Listen` then kill
the owning process.
## 2. What the engine says actually happens (measured, headless)

From `s55_flow_table.json` (`src/ports/slice5/browser/sim.ts` + `ship_flow.ts`, scenario `fixtures/slice5/*`):
120 ticks, 120 state records, `move_ticks = 3`, `bundle_t = 2`, product yard capacity 60 t.
`fixture_verify.ok = true` (the headless records match the frozen parity fixtures).

The engine ships a lot; the renderer animates almost none of it. Measured over the same 120 records:

| quantity | measured |
|---|---|
| dispatch moves completed (counters) | 10 — `dispatched_t_total 98.0 t`, `revenue_usd 62230` |
| `dispatch move starts` events | 10, at ticks 11, 18, 25, 32, 39, 46, 53, 60, 68, 74 |
| `dispatch move refused — product yard empty` events | 63, first at tick 15, last at tick 120 |
| records where `product_yard_t > 0` | **1 of 120** — idx 66 (tick 67) = 9.8 t |
| scene truck moves built by `buildDispatchMoves()` | **1** |

The scene rule (`src/ports/slice5/browser/main.tsx:306-317`, copied verbatim into
`scripts/s54_s55_flow_table.ts:52-59`) opens a truck only on a **decrease** of `product_yard_t` while the
crane holds a dispatch task: `crane_busy_task_type === 'dispatch' && product_yard_t < prevT - 1e-9`.
In this scenario the batch leaves the mill straight into a dispatch task in the same tick, so
`product_yard_t` never rises except at idx 66 — the rule can only fire once, at idx 67 / tick 68,
with a 9.8 t drop. Nine of the ten shipped moves have no truck in the picture at all.

The one animated move, frame by frame (this is what `s55_idx066..071.png` show):

| idx | tick | truck_slot | route_t | ticket | order | product_yard_t |
|---|---|---|---|---|---|---|
| 66 | 67 | none | 0 | — | — | 9.8 |
| 67 | 68 | 0 | 0.333 | 9.8 t | O3 | 0 |
| 68 | 69 | 0 | 0.667 | 9.8 t | O3 | 0 |
| 69 | 70 | 0 | 1.000 | 9.8 t | O3 | 0 |
| 70 | 71 | none | 0 | — | — | 0 |
| 71 | 72 | none | 0 | — | — | 0 |

Zero console errors during the capture; the port prints `[S5 verify ALL MATCH]`, and the ticket string on
the still reads `9.8 t`, read off `#labels .blabel`, matching `weighbridgeTicket(9.8)`.
## 3. Pixel evidence (ROI luminance)

ROIs are pixel boxes in the 1280x800 stills. `hot_orange` = R > 200 and 90 <= G <= 210 and B < 110.
`TRUCK_PORT` (470,445,780,575) = 40,300 px. `TICKET_PORT` (540,382,680,412) = 4,200 px.
`TRUCK_HOME` (760,380,950,500) = 22,800 px.

Standalone port, truck ROI, consecutive stills across the one move the scene animates. changed px counted at
|delta lum| > 24 and > 4:

| pair | what happens | changed >24 | changed >4 | brighter | darker | mean lum before -> after | hot px |
|---|---|---|---|---|---|---|---|
| idx066 -> 067 | truck appears in slot 0 | 2828 | 4057 | 2828 | 0 | 35.25 -> 42.79 | 0 -> 4 |
| idx067 -> 068 | route_t 0.333 -> 0.667 | 11621 | 19464 | 9596 | 2025 | 42.79 -> 53.26 | 4 -> 0 |
| idx068 -> 069 | route_t 0.667 -> 1.000 | 11617 | 18774 | 2025 | 9592 | 53.26 -> 43.32 | 0 -> 4 |
| idx069 -> 070 | truck leaves the slot | 2828 | 3288 | 0 | 2828 | 43.32 -> 35.25 | 4 -> 0 |
| idx070 -> 071 | no move in flight | 0 | 0 | 0 | 0 | 35.25 -> 35.25 | 0 -> 0 |

The ROI mean luminance swings 35.3 -> 53.3 -> 43.3 while the truck crosses it, and 11.6k px change hard (>24) on each
of the two middle ticks. The pair where nothing is in flight (070 -> 071) changes zero pixels: the camera and the
yard are static, so the motion above is the truck, not noise.

Weighbridge ticket ROI, the same five pairs. The ticket is DOM text, so it appears and leaves in one step:

| pair | changed >24 | changed >4 | mean lum before -> after |
|---|---|---|---|
| idx066 -> 067 (ticket up) | 778 | 1000 | 36.87 -> 40.60 |
| idx067 -> 068 (held) | 0 | 0 | 40.60 -> 40.60 |
| idx068 -> 069 (held) | 0 | 0 | 40.60 -> 40.60 |
| idx069 -> 070 (ticket gone) | 778 | 1000 | 40.60 -> 36.87 |
| idx070 -> 071 | 0 | 0 | 36.87 -> 36.87 |

778 of the 4,200 px in the label box change when the ticket is up and change back when it drops: the ticket is drawn
in the picture, and the string on the still reads `9.8 t` (measured off `#labels .blabel`).

Fullplant home, dispatch ROI, same camera for both pairs (`target [43.45, 1, -13]`, `view [0, 24, 12]`); shot state
traveling in `s55_home_busy_state.json` / `s55_home_idle_state.json`:

| pair | state at shot | changed >24 | changed >4 | mean lum | hot px |
|---|---|---|---|---|---|
| `s55_home_dispatch_a/b` | **dispatch in flight**: `crane.busy_task_id "T2"` -> null, s5_tick 19 -> 23, plant tick 419 -> 423, `dispatched_t_total` 0 -> 19.6 t | 0 | 0 | 93.25 -> 93.25 | 2182 -> 2182 |
| `s55_home_dispatch_idle_a/b` | **idle**: crane task null, `mill.phase` null, s5_tick 1453 -> 1457, plant tick 1853 -> 1857, both yards 0 t | 0 | 0 | 93.25 -> 93.25 | 2182 -> 2182 |

The two home pairs are pixel-identical, and every figure matches the other exactly. With a dispatch task verifiably
in flight (T2, three ticks remaining at shot time) **not one pixel** in the home dispatch ROI moves past the >4
threshold, and the hot-pixel count is pinned at 2182. Compare the port rows for the same subject and the same tick
step: 2828-11621 px changing. The moving truck and the ticket live in the standalone slice5 renderer; the home shows
the parked truck GLB (`src/ports/fullplant/browser/main.tsx:1503`).

The busy pair is not cherry-picked luck: the probe records the state where it caught the busy crane (its `hunt`
row): plant tick 418 / s5_tick 18, `crane.busy_task_id "T2"` with 3 ticks remaining, `billet_yard_t 60`, and
`product_yard_t 0` — at home the product yard is empty at that instant, so the port own truck rule (§2) would not
even have opened a truck there.

## 4. HUD caveat that must travel with these stills

The standalone panel heading is `<h2>Counters @ tick {rec.tick}</h2>` (`src/ports/slice5/browser/main.tsx:632`) but
the numbers under it come from `final.counters` (`main.tsx:579`) — the **final** run values. So at idx 66 / tick 67
the panel reads "Dispatch moves completed 10" while the scene has animated **zero** trucks up to that frame. That is
a presentation artifact of the twin-HUD screenshot rig, **not** simulator evidence. The engine truth for those
numbers is `s55_flow_table.json` (and it is the table that says only one truck is animatable, §2).

## 5. What this proves, what it does not, and the gap it exposes

Proves, measured: the shipment stage is real in the engine (10 dispatch moves completed, 98.0 t dispatched,
$62,230 revenue, `balance_error 2.13e-14` after 2000 ticks at home), and the truck + weighbridge-ticket animation
is real in the standalone port, pixel by pixel (§3 top tables).

Does **not** prove that a player at home sees a shipment happen. Over 2000 home ticks the dispatch crane is busy
33 ticks (`docs/evidence/s54/s5_home_chain.json`), and in those frames the home dispatch ROI changes 0 px (§3).

The same trace quantifies how little there would be to see even with the motion ported: mill in a phase 60/2000
ticks, longest phaseless run 1927 ticks, `dispatch_moves_blocked_empty` 1943/2000, product yard peak 9.8 t, and
slice4 sitting on **186.935 t of billets in its own yard** while slice5 drains only the 100 t its scenario starts
with — the `conv_billet_rebar` conveyor is built but moves no tonnage. Full write-up in
`docs/evidence/s54/method.md` section 5.

Decisions this note asks the owner for (not fixes to make unasked): (a) wire slice4 billet tonnage into slice5 at
home, (b) port the truck + ticket motion to the home renderer, (c) rule on whether one animated truck per 120-tick
scenario is enough to sign S5.5 as visually "still alive". Same class of gap as the slice2 record-vs-sim gap closed
as D-11.


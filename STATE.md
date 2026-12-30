# SteelX — STATE (the only session opener)

**Read this first. Plan from `docs/PLAN_FORGED.md` (THE active plan). Do not plan from roadmap
V3/V2 or old session prompts — those are frozen history.** This file is the opener, not the
archive: per `PLAN_FORGED` S0.2 it stays ≤150 lines, and the stage-by-stage measured record lives
in `DECISIONS.md` ("Stage gate records" + the 30.12 entries) and in `docs/evidence/<stage>/`.

## What this project is
Browser-based DRI-EAF steel plant tycoon + digital-twin process simulator (fun + learning).
React + Three.js + TypeScript front end, deterministic tick-based sim engines, each cross-checked
against a Python mirror by parity tests. Mobile app is the end goal; desktop/browser for now.
No-rush iterative cadence, one Go-gated micro-step at a time.

## People
- **Yasser** — SME and owner. 16 years steel-mill operations/engineering (DRP, rolling mills,
  ISO 9001/14001/45001, CMMS/TPM). His domain corrections are ground truth; owned numbers come
  from public industry sources as plausible ranges, never invented precision (D-10).
- **Hermes agent** — execution. One micro-step per Go; never anticipate the next step; stop after
  the requested output and wait for "Go".

## Repo & remote
- Local `C:\AI_LAB\SteelX`; `master` = `origin/master` (trust `git log -1` over any date-stamped
  sentence in this file). Remote carries the slim orphan history (~60 MB) and **`master` only** —
  merged branches get deleted per convention. The full history is the local branch `master-legacy`
  plus the off-repo bundle `C:\AI_LAB\backups\steelx-legacy-2026-12-30.bundle` (770.8 MB, verified):
  the bundle is the safety copy, the branch is not. Never push that history into this public repo.
  Restore recipe: `docs/_local/backups_2026-12-30.md` (untracked).
- GitHub `leeblaab/steel-tycoon` is **PUBLIC during the audit window**; flipping it private is a
  pending OWNER action (`gh repo edit leeblaab/steel-tycoon --visibility private`).
- Untracked by design: `assets_incoming/` (742 MB on disk), `docs/archive/`, `docs/_local/`, and the
  CC0 kits under `content/_vendor/cc0/` (hash manifest + inventory tracked instead). `godot/` is no
  longer on disk: the 815.8 MB frozen prototype was deleted 30.12 after proving `git grep godot/ --
  web/` = 0 files; its only copies are `master-legacy` and the bundle. Never re-materialise it.
- CI: `.github/workflows/ci.yml` (PR #7, 30.12) runs `npm ci` → `npm test` →
  `npm run build:fullplant` on Node 24, on pushes to `master` and on every PR. Triggers fire but GitHub
  has never executed one: 5 runs on 30.12, all `status=queued`, conclusion empty. Actions enabled /
  billing is an OWNER-side check (https://github.com/settings/billing); suite + build are run by hand here
  until it dispatches.

## Current position (FORGED plan)
Stages 0–5 objective work is CLOSED; Stage 6 (juice + learning layer) is in progress. One line
each — the measured record of every gate is in `DECISIONS.md` and `docs/evidence/`.

| Step | State |
|---|---|
| S0.1–S0.5 | CLOSED: `content/` published in git (F-02), docs reset + licence split (F-10), engine gate + quest contract (F-11/F-12), scene relight with the owner's sensory verdict in (S0.4), persistence v2 (S0.5). SME tuning values settled 19.11 — recorded in `DECISIONS.md` |
| Stage 1 — Ore Belt | objective complete: transfer primitives (S1.1), belt as a real transfer edge + instanced tokens (S1.2), DRP + jetty hero swap (S1.3, sensory PASSED), ore-mound fill (S1.4, sensory pending) |
| Stage 2 — The Heat | objective complete: heat-phase enum mirror-first (S2.0), EAF hero (S2.1), heat-cycle animation (S2.2); sensory pending |
| Stage 3 — The Route | COMPLETE: meltshop feed handoffs #2/#3 (S3.1), state lights + amber rings (S3.2); sensory pending. Contract reading still flagged: engines stay replay ports, hard feed gating would be an explicit rule change |
| Stage 4 — The Cast | COMPLETE: caster hero (S4.1), billet instancing + hot→cold fade + ladle car (S4.2); sensory pending |
| Stage 5 — Mills & Shipment | COMPLETE: mill phase grammar + two routes (S5.1), dispatch revenue counter only (S5.2), rebar-mill hero (S5.3, scoping settled), gantry yards (S5.3b), flatbed truck fleet (S5.3c), mill nod animations (S5.4), shipment/weighbridge + relabel (S5.5); sensory pending |
| Stage 6 — Juice | S6.1–S6.4 committed `9af6b21` (audio kit, stream highlights + toasts, cutaway cards); S6.5 (Poly Haven ground + KTX2 + 1K HDRI) recorded DONE in `DECISIONS.md`; sensory pending |
| External passes | PR #1 portability + KPI HUD, PR #2 perf continuity, PR #6 = perf pass 06 draw budget (30.12), PR #4 tracked de-dupe, PR #5 docs reality-sync — all merged |

### Open gates and verdicts waiting on the owner
- **Sensory queue (10 pending, D-10):** S1.4, S2.1, S2.2, S3.1, S3.2, S4.1, S4.2, S5.4, S5.5, S6 —
  code + objective gates green; the look/feel verdict is Yasser's.
- **Pass-06 shadow look:** A/B measured at five close cameras — mill 0.00% / meltshop row 0.34% /
  jetty 0.47% / EAF 1.37% pixel change (ground-shadow loss, silhouettes identical) but DRP island
  8.92%, where the colour-family merge also unified metalness/roughness and the shaft reads lighter
  up close. Verdict pending; parity is NOT claimed. Evidence `docs/evidence/f09_pass06/`.
- **Record contradiction needing an owner ruling:** this file used to say S6.5 NOT STARTED while
  `DECISIONS.md` records it DONE (23.11) with its pitfalls and perf numbers. A settled decision is
  not reopened in chat or code, so nothing changed here; Yasser rules which record stands.
- **Perf pass 07 DEFERRED by the owner (30.12, "keep as it is for now"):** meltshop (48 draws) and
  rolling mill (46 draws) hold the remaining mass and are the only route back to headroom and to
  the ≤150 visible-mesh guideline, still missed at 173. Do not start without a Go.
- **slice2 reality gap:** the fullplant scene draws slice2 yards/streams while
  `src/ports/slice2/session.ts` never ticks that engine in the fullplant flow. Docs-truth fix vs
  real scope is the owner's call, not the agent's.

## Known debt (recorded, not fixed)
- **No typecheck gate** (owner decision 30.12: leave it off). There is no tsconfig in the repo and
  Vite strips types without checking them; a scratch dry run reports **65 errors** (re-measured on
  merged master 30.12). Roughly 36 of them are scratch-config noise (no node/DOM lib types); the
  genuine drift is listed in `DECISIONS.md` §Tooling gates — `src/hub/main.tsx:170,178,173,209,`
  `305,306` and `src/shared/quest_tracker.ts:250`. Do not "fix" the count by installing a gate.
- CI gates suite + build only. The F-09 perf/visual gate stays hand-run: the probes need a preview
  rig, so a red draw budget is still only caught by an agent remembering to measure.

## Verified facts (measured, not remembered — re-measure if in doubt)
- `cd web && npm test` → **39 files / 332 tests green, 645 ms** (re-measured 30.12 on merged master).
- `cd web && npm run build:fullplant` → clean in **340 ms** (chunk-size warning is expected).
- Draw calls/frame, fixed probe (`web/scripts/perf_probe.mjs`, headless SwiftShader, same rig,
  back-to-back): master `8607b63` **281.0 / 279.8** (mean 280.4, fps 18/24) → pass 06 `b19efb6`
  **217.0 / 220.9** (mean 219.0, fps 19/19). Gate ≤224: inside, worst-run headroom **3.1 draws**.
  The older 181.6 / 184.3 baselines measure a different scene state — never mix baselines.
- Scene census after pass 06: shadow casters **93 → 44**, visible main-pass meshes **173** (guideline
  ≤150, missed), pass split 92/184 → 42/171. Per zone draws|casters: meltshop 48|32→48|15, rolling
  mill 46|21→46|12, DRP 40|20→30|8, jetty 22|15→22|7, spine 8|5→8|2.
- Probe caveat: only `draws_pf` / `pass_avg` in the `perf_*.json` records are window-accurate; other
  `renderer.info` fields conflate the shadow pass.
- Vendor-kit / fresh-clone gate: every GLB the fullplant scene references is tracked under
  `web/src/ports/*/browser/assets/`; `content/_vendor/cc0/` is referenced by zero code. Fresh-clone
  build-and-play gate last passed at S0.1.
- S1.3 perf (headless, relative deltas only): GLB download 16.5 MB, tris/frame 6.8k, 143 visible
  meshes, fps 51 — `docs/evidence/s13/`.
- **slice4→slice5 tonnage gap at home** (measured 30.12 on `750f0d5`, `docs/evidence/s54/s5_home_chain.json`,
  2000-tick fullplant run): the mill is in a phase for **60 of 2000 ticks** (longest phaseless run 1927)
  and `dispatch_moves_blocked_empty` fires **1943** times, because slice4 parks **186.935 t** of billets in
  `s4_billet_yard_t` that slice5 never draws on. Of 10 completed dispatch moves (98.0 t, $62,230) the home
  renderer animates **one** truck, and the roll-bar animation lives only in the standalone slice5 port: the
  home mill and dispatch ROIs change **0 px** between stills where the port changes **633–11,621 px**.
  Wiring the tonnage through and porting the motion to the home renderer are owner decisions, not fixes to
  make unasked. Method + evidence: `docs/evidence/s54/`, `docs/evidence/s55/`.

## Where the session paused (30.12) — resume here
- Two PRs open, both `mergeable=MERGEABLE` / `mergeStateStatus=UNSTABLE` because checks never start;
  merging is the owner's call, never the agent's: **PR #9 `7ff6c28`** (D-11 record + pinned test) and
  **PR #10 `2a7809f`** (S5.4/S5.5 evidence + this file's two blocks above). Work branch is
  `codex/s54-s55-evidence-pass-01`; local `master` = `origin/master` = `750f0d5`.
- Nothing runs unattended while paused: no session goal, no timer, no server (5210/4178 verified free).
  The next action is an owner ruling, not agent work — merge calls, the 10 sensory verdicts
  (`docs/_local/sme_verdict_sheet.md`), CI Actions/billing, the private-repo flip, and the three rulings
  this evidence forces: wire slice4 tonnage into slice5 at home or state the mill feeds itself; port the
  roll-bar/truck motion to the home renderer or accept a static home; is one animated truck per 120-tick
  scenario enough to sign S5.5 (and S5.4)?
- Do NOT re-run the S5.4/S5.5 probes just to look: the prose numbers in both `method.md` files come from
  the committed stills, so any re-run has to be re-measured and the notes patched in the same pass.
  Plan of record: DSH Timeline tree `tree-81d5fa4daa420be8`; deep resume notes in the untracked
  `docs/_local/handoff_2026-12-30_pause-01.md`.

## The game as it plays today
Fullplant app (`web/src/ports/fullplant`; `npm run dev:fullplant` → `http://localhost:5178`).
Onboarding quest chain in the right pane drives a guided build that parks and then hands over to
operations. Five slice sims, each a pure tick engine with a Python mirror and parity tests.

## Hard rules (violations have burned us before)
- **Loop discipline:** before ANY tool call, check the identical call hasn't already returned this
  turn. If it has — answer from what is in hand and stop.
- Mirror-first: prove sim logic in a Python mirror, then port to TS with parity tests.
- Deterministic test failures are not flaky — diagnose from the failure in hand.
- Engine slice IDs (`slice1..5`, catalog entries, quest mapping) never get renamed for presentation;
  "Chapter" is presentation-only naming.
- Closed stage gates never reopen (F-09). Unknown values are asked, never invented (D-10).

## Key docs
| Doc | Role |
|---|---|
| `docs/PLAN_FORGED.md` | THE active plan (stages, gates, visual spec, F-decisions) |
| `DECISIONS.md` | settled ledger (F-xx / D-xx) + the stage gate records — the detail lives here |
| `docs/gameplay.md`, `docs/economy_spec.md`, `docs/sim_loop_spec.md`, `docs/foundations_definitions.md` | live contracts/specs |
| `docs/audit_1_architecture_qwen.md`, `docs/audit_2_visuals_qwen.md` | external audit evidence (findings not all verified) |
| `docs/Raodmap V3.md`, `RoadMap_V2.md`, old session prompts | FROZEN history — never plan from these |

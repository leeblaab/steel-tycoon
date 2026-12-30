# AGENTS.md — SteelX working rules

Loaded into every session. Keep it short: deep detail lives in the docs below, not here.

## 1. What this is
Browser DRI-EAF steel-plant tycoon + digital-twin process simulator (React 19, React Three Fiber, three 0.186, Vite 8).
Simulation is deterministic tick engines in TypeScript, each cross-checked against a headless Python mirror with parity tests.
Yasser is owner and steel SME: domain corrections from him are ground truth; work one SME-gated micro-step at a time and stop for "Go".

## 2. Read in this order
- `STATE.md` — the only session opener: current stage, open gates, measured facts.
- `DECISIONS.md` — settled ledger (F-xx FORGED plan, D-xx sim contracts). A settled decision is not reopened in chat or code.
- `docs/PLAN_FORGED.md` — THE active plan (stages, gates, visual spec). `RoadMap_V2.md` and `docs/Raodmap V3.md` are FROZEN history: read for context, never plan from them.
- `THIRD_PARTY.md` + `CONTENT_LICENSE` — asset/provenance record and the content licence text.

## 3. Commands (cwd `web/`; each one run by an agent on this machine, Node v24.13.0 / npm 11.6.2)
| Command | Measured result |
|---|---|
| `npm test` | `vitest run --root .` → 40 files / 334 tests green, 1.84 s (re-measured 30.12; the new D-11 slice2 test walks the whole guided flow and costs 1.37 s of that) |
| `npm run dev:fullplant` | Vite 8.3.4 ready in 274 ms; `http://localhost:5178/` → HTTP 200. It binds `::1`, so `http://127.0.0.1:5178` is refused |
| `npm run build:fullplant` | clean in 320 ms (re-measured 30.12); output `src/ports/fullplant/browser/dist/` (gitignored; chunk-size warning is expected) |
| `gh pr list` | works from inside the repo, signed in as `leeblaab` |

Only those three npm scripts exist in `web/package.json`. The other ports build by hand — `npx vite build --config vite.hub.config.ts` / `vite.slice3.config.ts` / `vite.slice4.config.ts` / `vite.config.ts` (slice1) and the slice2/slice5 configs inside their port dirs — and most write scratch output into gitignored `web/cache/`.
Ports: **5178** fullplant (verified). 5173 slice1 · 5174 slice2 · 5175 slice4 · 5176 slice3 · 5179 slice5 come from `start_digital_twin*.bat` and were **not** started by me. 4210 is `node scripts/serve_dist.mjs [port]`; 4173/4178 are `vite preview` ports used by probe scripts.
Perf and visual gates run through `web/scripts/perf_probe.mjs` (and the `s*_*.mjs` stage probes) against a `vite preview` of the production build.
CI is real now: `.github/workflows/ci.yml` (PR #7, 30.12) runs `npm ci` → `npm test` →
`npm run build:fullplant` on Node 24 on every push to `master` and every PR. It does not run the
perf/visual probes, so those gates stay hand-run.
Anything you start you must stop: `Get-NetTCPConnection -LocalPort 5178 -State Listen` then kill the owning process.

## 4. Repo shape
- `web/` — the app. `src/ports/fullplant` (play home: `main.tsx`, `session.ts`, `onboarding*`), `src/ports/slice1..5` + `economics`/`production_core`/`operations`/`sustainability` ports, `src/shared/` (cross-slice session, registry, quest tracker, pure projections), `tests/` (vitest), `scripts/` (probes, hero shots).
- `content/` — schema-validated game JSON (cards, `quests.json`, nodes, layout, economy). Published and CC BY-SA.
- `docs/` — `PLAN_FORGED.md`, live specs (`gameplay.md`, `economy_spec.md`, `sim_loop_spec.md`, `foundations_definitions.md`), audits, `evidence/<stage>/`, plus ignored `_local/` and `archive/`.
- `mirror/` — Python mirrors and fixture builders (parity source of truth). `fixtures/` — frozen mirror dumps the parity tests diff against.
- `tools/blender/` — procedural hero generators (`drp_shaft.py`, `eaf_hero.py`, `hero_ccm.py`, `hero_rebar_mill.py`, `hero_gantry_yard.py`, `hero_truck.py`, `steelx_hero_lib.py`).
- `scripts/` — asset-pipeline helpers only (`watchdog.py` is gitignored).

**`assets_incoming/` is gitignored on purpose** (742 MB on disk). **`godot/` is no longer on disk at all**: the 815.8 MB frozen legacy prototype was deleted on 30.12 after measuring that nothing under `web/` references it (`git grep godot/ -- web/` = 0 files) and hashing its 62 source files identical to `master-legacy~1`. Its only copies are the local branch `master-legacy` and the off-repo bundle recorded in the untracked `docs/_local/backups_2026-12-30.md`. Never restore it to "repair" a web build and never `git add` it if it reappears. `content/_vendor/cc0/` model kits work as before — kits on disk, hash manifest + inventory JSON in git.

## 5. Perf gates (from `STATE.md` / `DECISIONS.md`; sources stated, not averaged)
- Draw calls/frame gate: **<= 224**.
- Last recorded run: **perf pass 06** (`b19efb6`, PR #6, 30.12) **217.0 / 220.9 draws, fps 19/19** (mean
  219.0), measured back-to-back against its own baseline on the same rig: master `8607b63` at
  **281.0 / 279.8** (mean 280.4, fps 18/24). Gate <=224: inside, worst-run headroom **3.1 draws**.
  Earlier figures (374.1 at the PR #2 branch start, 279.6 at its head, 181.6 / 184.3 baselines) measure
  earlier scene states — history, not comparable numbers. Shadow casters went 93 → 44; the per-zone
  table is in `DECISIONS.md` + `docs/evidence/f09_pass06/`. **Pass 07 is deferred by the owner (30.12)**:
  the meltshop (48 draws) and rolling mill (46 draws) hold the remaining mass and the route back to headroom.
- Why those numbers: the gate and the 374→280 delta come from `DECISIONS.md` (newer, fixed probe). The lower master baselines measure a different scene state, so quote a delta only from back-to-back runs of the same probe on the same rig — never mix baselines.
- Visible main-pass meshes at tap time: **<= 150** — **currently missed at 173**, knowingly: closing it needs
  the pass-07 merges the owner deferred. `join_named` in the hero lib and `static_batch`/`glb_merge` are how
  the number is held down.
- Every stage: suite green (now 40 files / 334 tests), ledger closure at 1e-6 t, balance report < 0.01 t, one "still playable" smoke with zero console errors (F-09).
- Evidence goes in `docs/evidence/<stage>/` as `fps_*.png` + `perf_*.json` pairs, and the same numbers go in the commit message.

## 6. Git conventions
- Branch: `<agent>/<stream>-pass-NN` — `codex/industrial-continuity-pass-01`, `chore/agents-md-and-ignore-audit`.
- Commit subject uses a scoped prefix and the measured delta: `docs(state,decisions):`, `docs(visual):`, `feat(fullplant):`, `fix(fullplant):`, `perf(fullplant):` — e.g. `perf(fullplant): batch static JSX props + merge GLB sub-meshes per material (F-09)`.
- One PR per work stream, merged to `master` with `--no-ff` after the verification gate, then the remote branch is deleted (PR #1, PR #2 are the pattern).
- Hero-swap law (F-06): add the new GLB, delete the old one, validate the budget — in ONE gated commit; the repo shrinks monotonically.
- Never rewrite history: no rebase, `reset`, `commit --amend`, `push --force`, `filter-branch`. Remote `master` is the slim orphan history; the full old history lives only on the local branch `master-legacy`, which since 30.12 is also mirrored off-repo by a verified `git bundle` — that bundle is the safety copy, the branch is not. Merged remote branches get deleted per this convention: as of 30.12 `origin` carries `master` only.

## 7. Licensing discipline
- The repo is **public** (`leeblaab/steel-tycoon`); flipping it private is a pending owner action (`STATE.md`, Repo & remote). Assume anything you commit is published.
- Code = Apache-2.0 (`LICENSE`); `content/` = CC BY-SA 4.0 (`CONTENT_LICENSE`) — settled by F-10, do not restate it as proprietary or ISC.
- Before any third-party file enters `content/` or `web/src/shared/assets/`, it gets a row in `THIRD_PARTY.md` (pack, author, licence, source URL). Only CC0 sources are used today (Kenney kits, Poly Haven); hero models are original procedural work.
- `content/_vendor/cc0/*` stays out of git; only `cc0_inventory.json`, `cc0_mapping_draft.json`, `LICENSES.md` are un-ignored. Hash record is `content/_vendor/cc0_manifest.json`.
- Generic technology names only — no vendor trademarks in content, cards, or asset names. Equipment figures are ranges from public industry sources, flagged `sme_pending` until the SME calibrates them (D-10).

## 8. Do not
- Do not run `start_digital_twin.bat` or `start_digital_twin_v2.bat`: they spawn six detached Vite servers on 5173–5179 and leave them running. Start one server when you need one.
- Do not `git add` `assets_incoming/`, `docs/archive/`, `docs/_local/`, `inbox/`, or the CC0 kits under `content/_vendor/cc0/`; do not re-materialise `godot/` in the working tree (the web app never referenced it).
- Do not edit generated output: `web/src/ports/*/browser/dist/`, `web/tmp/`, `web/shots/`.
- Do not reformat, rename, or tidy files outside the change requested, and do not touch dependencies.
- Do not rewrite git history or force-push.
- Do not rename slice IDs (`slice1..5`, catalog entries, quest mapping) for presentation reasons, and do not reopen a closed stage gate (F-09).

## Unverified — re-measure before trusting
- Ports 5173–5176 and 5179: read from the launcher `.bat` files, never started by me; only 5178 was verified.
- Playwright: a devDependency used only by the ad-hoc `web/scripts/probe_*.mjs` and `s*_*.mjs` stage
  probes. There is no `playwright` npm script and no E2E suite; README’s old “E2E smoke checks” line was
  corrected on 30.12.
- `npm install` was not run here — `web/node_modules` was already present and the suite/build both worked.
- The Godot half left the disk on 30.12, so nothing about it is measurable here. Treat Godot claims in older docs as unverifiable history, not as a to-do.
- `STATE.md` “Verified facts” used to claim remote master head = the 20.11 S1.3 hero-swap; it now records
  `git log -1` at the time of writing. Trust `git log -1` over any date-stamped sentence.

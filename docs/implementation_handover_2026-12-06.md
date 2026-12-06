# Steel Tycoon — implementation handover (Hermes review v2)

**Authored chat-only via GitHub plugin. Never built, never test-run, never browser-tested — all claims pending Hermes verification gate.**

**Date:** 2026-12-06  
**Branch:** `codex/stability-visual-pass-01`  
**Pull request:** [#1 — Stability + visual polish pass 01](https://github.com/leeblaab/steel-tycoon/pull/1)  
**Target:** `master` (unchanged; PR must remain draft)

## Working contract

- All edits in this handover are on `codex/stability-visual-pass-01`.
- Do not merge, retarget, or push to `master`.
- This is a source-editing pass only. No npm install, build, tests, dev server or browser session was run here.
- All runtime, visual and build claims are pending Hermes verification.
- No simulation engine behavior, Python mirror, parity logic, production formula, save schema or progression rule was intentionally changed.
- Management UI is a pure projection of state. It must not invent tonnage, estimate losses or mutate simulation state.
- Sensory/styling acceptance belongs to Yasser and remains pending.

## Hermes v2 corrections applied

### C1 — Remaining machine-specific path consumers

1. `web/src/hub/main.tsx`
   - Removed the `C:/AI_LAB/SteelX` repository constant and its private `loadJson` glob consumer.
   - Imported the shared `loadContentJson` and changed quest/layout reads to repository-relative keys.
   - Evidence: import at `web/src/hub/main.tsx:33`; quest JSON at line 92; layout JSON at line 110.

2. `web/src/ports/fullplant/browser/equip_index.ts`
   - Changed the sequence reference to `loadContentJson('content/sequence/level1_draft.json')`.
   - Evidence: `web/src/ports/fullplant/browser/equip_index.ts:30`.

3. `web/src/ports/slice4/browser/verify_sim.ts`
   - Kept the explicit `STEELX_REPO` override for callers with a custom checkout path.
   - Replaced the hardcoded Windows fallback with `resolve(process.cwd(), '..')`. The verifier is documented to run from `web/`, so this resolves to the repository root without relying on `import.meta` in the CommonJS package context.
   - This is a Node-side script, not a Vite asset glob.
   - Evidence: Node path import at line 5 and root resolution at `web/src/ports/slice4/browser/verify_sim.ts:10`.
   - Hermes must run the script from the documented working directory and also test the environment-variable override.

### C2 — One owner for loader validation

- `web/src/hub/catalog.ts:15` now imports `loadContentJson` from `content_json.ts`.
- The duplicate glob, path normalization, root validation and JSON parsing block was removed from `catalog.ts`.
- The shared implementation is `web/src/hub/content_json.ts:12-42`.
- The shared loader accepts repository-relative `content/` and `fixtures/` paths, rejects traversal, absolute paths and backslash separators, and reports missing/invalid JSON.
- Note: backslash paths are now deliberately rejected rather than normalized. All callers should use forward-slash repository-relative keys.

### C3 — Loader tests added

Test files added (names only; Hermes measures actual suite count):

- `web/tests/content_json.test.ts`
  - `content/` and `fixtures/` roots
  - traversal, absolute path, wrong root and Windows/backslash rejection
  - parses `content/quests.json` and the seed-11 / 120-tick Slice 3 fixture

- `web/tests/management_kpis.test.ts`
  - advances seeded catalog engine states for 120 ticks
  - asserts every management KPI projection resolves to a finite number
  - checks that a missing KPI field throws rather than silently displaying zero

The test files were authored but **not run**. Do not report a test count from this handover. Hermes owns the baseline comparison (37 files / 322 tests, as supplied in the v2 review) and must report the measured total.

### C4 — KTX2 transcoder URL reasoning

Files read:
- `web/src/ports/fullplant/browser/vite.fullplant.config.ts:7` sets Vite `root` to the directory containing that config: `web/src/ports/fullplant/browser`.
- The config does not set a custom `base`; Vite's default `BASE_URL` is therefore `/`.
- Vite's default `publicDir` is `public` relative to the configured app root. The relevant source assets are under `web/src/ports/fullplant/browser/public/basis/`, not merely `web/public/basis/`.
- `web/src/shared/env_kit.ts:43` now uses `setTranscoderPath(`${import.meta.env.BASE_URL}basis/`)`.

**Hermes must confirm that production build emits `dist/basis/basis_transcoder.js` and `dist/basis/basis_transcoder.wasm`, and that dev + preview requests resolve to those files rather than falling through to the SPA index.** The source tree contains the JS and WASM assets, but this handover does not claim Vite copied or served them.

### C5 — JavaScript compatibility / commit hygiene

- The repository tree has no `web/tsconfig.json`; the package scripts identify Vitest and Vite build as the actual gates. Do not infer a TypeScript target from a missing tsconfig.
- The diagnosis code uses plain indexed array access (for example, `decisions[decisions.length - 1]` in `web/src/ports/fullplant/browser/hud.tsx`) rather than `.at(-1)`.
- No additional compatibility churn was introduced.
- The three historical commits named in the review (`4418209`, `a885459`, `3a5aa29`) remain in the branch history. I did **not** rewrite them: this chat GitHub file-edit path cannot perform a safe local interactive rebase while guaranteeing the repository-local git identity requirement. If Hermes still requires those three commits squashed, do that locally on this branch with the repo's configured identity, preserving all later commits and the current tree. Do not squash unrelated work into one catch-all commit.

### C6 — Management KPI field paths checked against TS engines and Python mirrors

The fullplant session's catalog uses the shared simulation modules, so the relevant sources are the shared TS engines, not only the standalone browser demo replays.

Confirmed paths:

| HUD value | TS source evidence | Python mirror evidence |
|---|---|---|
| Slice 1 raw yard: `s1.yard_stock_t` | `web/src/ops_domain3.ts:25-50` — `OpsState` root field | `mirror/operations_domain3_mirror.py:230` |
| Slice 3 DRI lots: `s3.buffer[].usable_t` | `web/src/ports/slice3/shared/slice3_sim.ts:76-105` — `DriLot.usable_t`, `SimState.buffer` | `mirror/slice3_mirror.py:87-88` — root `buffer` list of lot records |
| Slice 4 billet yard: `s4.billet_yard_t` | `web/src/ports/slice4/shared/slice4_sim.ts:115-125` — `Slice4State` root | `mirror/slice4_mirror.py:87` |
| Slice 4 waits/starvation: `s4.counters.charge_wait_ticks`, `ladle_wait_ticks`, `caster_wait_ticks`, `heats_starved` | `web/src/ports/slice4/shared/slice4_sim.ts:99-113` — `Counters` nested under `Slice4State.counters` | `mirror/slice4_mirror.py:87-99` |
| Slice 5 finished yard: `s5.product_yard_t` | `web/src/ports/slice5/shared/slice5_sim.ts:104-115` — `Slice5State` root | `mirror/slice5_mirror.py:100` |
| Slice 5 mill signals: `s5.counters.mill_starved_ticks`, `mill_wait_ticks` | `web/src/ports/slice5/shared/slice5_sim.ts:85-99` — nested `Counters` | `mirror/slice5_mirror.py:114-115` |

No substitute field names were invented. The listed KPI fields exist in the shared TS state declarations and corresponding Python mirror state. The source review does not establish runtime availability at every onboarding stage; the HUD renders an em dash until all four engine states are present.

Implementation:
- Added `web/src/ports/fullplant/browser/management_kpis.ts` with pure `extractManagementKpis()`.
- The helper rejects missing/non-finite paths rather than defaulting to zero.
- `web/src/ports/fullplant/browser/hud.tsx:108` uses this helper for the four inventory tiles.
- The helper also projects the exact wait/starvation counters used by the constraint panel tests.
- `web/tests/management_kpis.test.ts` advances catalog states for 120 ticks and asserts all paths are finite.

No engine fields or engine behavior were changed. The test and live HUD projection remain pending Hermes execution.

### C7 — Decision engine surface unchanged

- `web/src/ports/fullplant/browser/hud.tsx:128` still calls only `session.applyDecisionToSlice1(verb, target, arg)`.
- The session method delegates to the existing Slice 1 `applyDecision` engine path, which validates and records accepted/rejected decisions.
- No new verbs, multipliers, slice3/4/5 decision controls or bypass paths were added.
- The dashboard must continue to label these as Slice 1 operating decisions, not plant-wide production scheduling.

## Verification gate — Hermes owns execution

Run from `web/` on a fresh checkout of this branch:

```bash
npx vitest run --root .
npm run build:fullplant
```

Then:

1. Compare measured test files and test count with the supplied 37 / 322 baseline. Report exact totals and failures.
2. Confirm `dist/basis/basis_transcoder.js` and `dist/basis/basis_transcoder.wasm` exist.
3. Inspect emitted fingerprinted GLB/KTX2/HDRI URLs and confirm all referenced models/textures are included.
4. Probe both JSON loader consumers in dev and production preview. Check network responses, not just status 200: missing JS/WASM must not receive the SPA HTML fallback.
5. Exercise equipment index and hub quests/layout JSON from a clean checkout.
6. Inspect browser console, failed requests, management KPIs and decision feedback.
7. Confirm save/restore, parity, quest progression, ledger closure and camera/selection behavior.
8. Capture screenshots at desktop and narrow/mobile sizes. Yasser provides the sensory verdict.

## Existing scope and limitations

- Management desk is a read-only projection of engine state plus existing Slice 1 decision controls.
- Bottleneck indicators combine instantaneous state flags and cumulative counters. Cumulative counters are historical evidence, not proof of an active constraint at the current tick.
- No plant-wide production-priority scheduler exists in this pass.
- No major 3D industrial-environment rebuild has been done. This branch retains the existing plant layout and equipment models.
- HUD visual quality is pending Yasser's sensory verdict.

## Hermes next phase — separate visual proposal after the gate

Once this branch passes the technical gate, propose a separate 3D industrial-environment phase (preferably its own branch/PR). Map the physical process chain first:

raw-material berth and stockyard → conveyors / handling → DRP → EAF / LRF / CCM → billet yard → reheating / rolling → finished-product storage and dispatch.

Then stage the scene work around coherent site scale, terrain, roads/rail, sheds, platforms, utilities, cranes, stockpiles, believable lighting/materials, restrained machine motion, legible camera framing and performance budgets. Modulus and Captain of Industry are visual references for composition/readability, not templates to copy.

Do not invent plant-wide scheduling controls in the UI. Design that feature only after an engine-backed decision contract is specified and the Python mirror-first / TS parity workflow is followed.

## Handoff prompt

```text
Continue on codex/stability-visual-pass-01 only. Do not merge, do not touch master.

Read docs/implementation_handover_2026-12-06.md.

The chat-only source pass has made C1-C4 and C6 changes and added two test files. Everything remains pending Hermes verification.

1. Run npx vitest run --root . from web/.
2. Run npm run build:fullplant.
3. Confirm dist/basis/basis_transcoder.js and .wasm exist; probe actual dev/preview responses.
4. Inspect all GLB/KTX2/HDRI URLs and both content loader paths from a clean checkout.
5. Check the new loader tests and 120-tick management KPI projection tests.
6. Validate HUD state values, decision acceptance/rejection feedback, save/restore, parity and quest behavior.
7. Report exact measured test counts, command output, browser errors, screenshots and remaining risks.

Do not change engine behavior, mirrors, parity rules, production formulas, save schema or quest progression in this pass.

If the three historical compatibility commits still need squashing, perform a local history cleanup on this branch only, preserving the repo-local git identity and all later changes. Do not rewrite master.

Keep PR #1 draft. No merge recommendation until the gate is green and Yasser has reviewed the visuals.
```

## Branch / merge policy

Branch: `codex/stability-visual-pass-01`  
PR: [#1](https://github.com/leeblaab/steel-tycoon/pull/1)

Keep PR #1 open and draft. `master` remains untouched. Hermes verifies; Yasser decides whether to merge, request changes, split the PR or close it.

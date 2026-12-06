# Steel Tycoon — implementation handover

**Date:** 2026-12-06  
**Branch:** `codex/stability-visual-pass-01`  
**Pull request:** [#1 — Stability + visual polish pass 01](https://github.com/leeblaab/steel-tycoon/pull/1)  
**Target:** `master` (unchanged; PR remains draft)

## Purpose

This branch is a contained stability and management-interface pass. It is not the major 3D industrial-environment transformation. The next phase should be planned and rendered locally by Hermes, after this branch passes the verification gate.

The current work aims to:
1. Make the full-plant build less dependent on one developer's Windows checkout.
2. Give the player a readable management desk with live inventory snapshots.
3. Surface production-chain constraint signals and expose real operating decisions already supported by the Slice 1 decision engine.
4. Preserve the existing parity engines, ledger checks, save/load behavior and quest progression.

## Branch status and safety

- PR #1 is open, **draft**, and targets `master`.
- The branch is `codex/stability-visual-pass-01`.
- `master` has not been modified by this work.
- The branch has not been locally built or browser-tested in this session.
- Do not merge until the verification checklist below is completed.

## Changes in the branch

### Portability / asset loading

- `web/src/shared/env_kit.ts`
  - Replaced machine-specific KTX2/HDRI `/@fs/C:/AI_LAB/SteelX/...` URLs with Vite URL imports via `import.meta.glob`.
  - The KTX2 transcoder remains at `/basis/`; verify both JS and WASM requests in dev and production preview.

- `web/src/hub/content_json.ts`
  - Replaced the absolute checkout root with validated repository-relative `content/` and `fixtures/` JSON keys.
  - Normalizes Windows separators and rejects traversal / unsupported roots.

- `web/src/hub/catalog.ts`
  - Applied the same repository-relative JSON loading approach to catalog fixtures and content.
  - This is a separate loader from `content_json.ts`; verify both paths through a fresh boot.

- `web/src/ports/fullplant/browser/main.tsx`
  - Changed onboarding JSON references to repository-relative paths.
  - Replaced the remaining absolute Windows GLB prefix with Vite URL imports for shared slice assets (jetty, DRP shaft, EAF, CCM, feed, LRF and rebar mill).

- `web/package.json`
  - Added `dev:fullplant` and `build:fullplant` scripts.

### HUD / management presentation

- `web/src/ports/fullplant/browser/index.html`
  - Improved HUD contrast, hierarchy, focus/hover feedback, scrollbars and responsive positioning.
  - Added styles for KPI tiles, constraint signals and decision feedback.
  - Added reduced-motion handling.
  - This is HUD polish only; it is not a replacement of the factory's 3D scene.

- `web/src/ports/fullplant/browser/hud.tsx`
  - Added management desk KPIs: raw yard, DRI buffer, billet yard and finished-product yard.
  - Added evidence-based signals for raw-material handling, DRP/DRI supply, meltshop waits/starvation and rolling-mill waits/starvation.
  - Added meltshop feed inventory display when that chain exists.
  - Added controls for asset stop/start, preventive-maintenance scheduling and one day of overtime, wired to `GameSession.applyDecisionToSlice1` / the existing Slice 1 decision engine.
  - Renamed the panel sections to **Bottleneck Signals** and **Operating Decisions**. The controls are not a production-priority scheduler.

## Important functional boundaries

1. **No plant-wide scheduling system has been implemented.** The current buttons operate only through the Slice 1 decision API. They do not schedule EAF heats, DRP output, ladles, caster sequences, billet allocation or rolling-mill orders.
2. **Bottleneck signals are not yet a predictive diagnosis engine.** Some values are instantaneous (for example a congestion flag or active trip); wait/starvation counters are accumulated evidence. A historical counter greater than zero does not prove the constraint is active on the current tick. Do not label accumulated evidence as current lost tonnes.
3. **No production rules were intentionally changed.** No changes were intended to production formulas, parity, economy, save/load schema, progression or quest rules.
4. **The 3D environment is not transformed yet.** Existing models/layout remain the basis. The next visual phase is a separate, larger scene-building task for Hermes.

## Verification gate — do not skip

Run from the repository's `web/` directory:

```bash
npm install
npm test
npm run build:fullplant
npm run dev:fullplant
```

Then launch the fullplant app and verify:

### A. Clean boot and portable paths
- Start from a clean checkout on this branch, not the original developer-specific working directory.
- Confirm there are no runtime references to `C:/AI_LAB/SteelX` or `/@fs/C:/AI_LAB/SteelX`.
- Confirm `content/quests.json`, onboarding sequence JSON, onboarding cards, catalog content and fixture JSON all resolve.
- Confirm malformed/missing JSON fails with a useful message rather than silently substituting data.

### B. 3D assets and renderer
- Confirm all referenced GLBs resolve and render: jetty pier, DRP shaft, EAF, CCM, feed, LRF and rebar mill.
- Confirm KTX2 textures and HDRI resolve in both dev and production build/preview.
- Confirm `/basis/basis_transcoder.js` and `/basis/basis_transcoder.wasm` return successfully (no 404).
- Confirm the plant canvas, camera controls, shadows, labels, selection and onboarding/build sequence still work.

### C. Management desk
- Check raw yard, DRI, billet and finished-yard values against the corresponding live session state.
- Check that the feed line appears only after the feed chain exists and displays scrap, DRI and in-transit values correctly.
- Exercise stop/start, preventive maintenance and overtime. Confirm the engine records the decision and displays its actual acceptance/rejection message.
- Advance enough simulation time to observe consequences. Check that rejected decisions do not appear as successful actions.
- Confirm the UI makes clear that these controls are Slice 1 decisions only.

### D. Bottleneck evidence
- Exercise or load states that produce raw-yard congestion, DRP trip / skipped heat, meltshop waits/starvation and mill waits/starvation.
- Verify each displayed number against its source state.
- Distinguish instantaneous flags from accumulated counters in the wording and severity. Do not interpret cumulative counters as current active constraints.
- Confirm the no-signal state is readable and does not imply the plant is guaranteed bottleneck-free.

### E. Regression and layout
- Confirm save/restore, ledger closure, parity tests and quest progression still pass.
- Inspect desktop and narrow/mobile layouts; check panel overlap with camera controls and the canvas.
- Capture screenshots of the management desk, at least one bottleneck state, and the 3D plant at desktop and mobile sizes.
- Record browser console errors and failed network requests.

## Findings from this remote source review (not runtime validation)

- The HUD's operating decision handler reads the latest Slice 1 decision record after invoking the existing decision API; verify that this record is created for both accepted and rejected actions.
- The current diagnosis uses both instantaneous state flags and cumulative counters. Treat counter-based findings as historical/recurring evidence until a proper rolling-window or current-state diagnostic model is designed.
- The GLB, KTX2/HDRI and JSON paths rely on exact Vite glob keys. A successful TypeScript parse alone is not enough; the build and browser network panel are required.
- The app uses a separate fullplant Vite config rooted under `web/src/ports/fullplant/browser`; run the supplied scripts rather than assuming the default Vite root.
- This review did not execute npm, Vitest, Vite, Playwright or a browser. No build/test result is being claimed.

## Recommended next phase for Hermes

After the verification gate is green, create a separate visual implementation plan (and preferably a separate feature branch/PR) for the major industrial scene transformation.

### Visual direction
Aim for a coherent, legible steelworks rather than a collection of isolated equipment models. Use Modulus / Captain of Industry as references for composition and readability, while retaining a distinctive steel-production identity.

Priorities:
1. Establish consistent site scale, terrain, roads, rail, plant boundaries and clear spatial hierarchy.
2. Connect the process physically: raw-material berth and stockyard → handling/conveyors → DRP → EAF/LRF/CCM → billet yard → reheating/rolling → finished-product storage and dispatch.
3. Add industrial structures and supporting infrastructure: sheds, platforms, pipe racks, utilities, substations, cooling systems, dust extraction, cranes and material-handling vehicles.
4. Use believable material palettes, lighting, atmospheric depth, decals and ground treatment without sacrificing readability.
5. Add restrained life: conveyor motion, crane/vehicle movement, smoke/steam where justified, indicator lights and production-state feedback.
6. Preserve interaction clarity: clickable zones, camera framing, selection, onboarding ghosts, labels and HUD must remain usable.
7. Profile performance at realistic camera distances. Prefer instancing, shared materials, LODs and controlled shadow budgets over simply increasing polygon count.

### Gameplay follow-on
- Design a real constraint chain: **source → buffer → consuming process → downstream consequence**.
- Define whether each signal is instantaneous, rolling-window or cumulative; show its time basis in the UI.
- Design a plant-wide priority/scheduling contract with authoritative engine support before adding UI controls. UI must never pretend to control a process that the simulation does not support.
- Make management choices consequential but auditable: show what changed, when it takes effect, expected trade-offs and the actual measured result.
- Add a controlled scenario/tutorial that teaches the player to diagnose and relieve a bottleneck.

## Suggested Hermes handoff prompt

```text
Review PR #1 on branch codex/stability-visual-pass-01.
Read docs/implementation_handover_2026-12-06.md first.

Do not merge yet. Do not modify master.

1. Run npm install, npm test and npm run build:fullplant from web/.
2. Launch the fullplant app locally. Verify all JSON, GLB, KTX2, HDRI and /basis/ assets.
3. Inspect the browser console and network panel; fix actual failures on this branch.
4. Verify management KPIs against session state.
5. Test stop/start, preventive maintenance and overtime, including rejected decisions and downstream consequences.
6. Validate bottleneck signals and explicitly distinguish instantaneous flags from accumulated counters.
7. Check save/restore, parity, quests, desktop and mobile layouts.
8. Capture screenshots and report exact commands, pass/fail results, errors fixed and remaining risks.

Do not change production formulas, parity behavior, save/load schema or quest progression without explicit approval.

After this PR is verified, propose a separate 3D industrial-environment phase. Do not start a wholesale scene rebuild until you have profiled the current scene, mapped the process layout and agreed a staged implementation plan.
Recommend merge only if all gates pass.
```

## Branch / merge policy

This work remains isolated on `codex/stability-visual-pass-01`. Keep PR #1 in draft until Hermes completes local verification. Yasser can then decide to merge, request changes or close the PR. Nothing in this handover authorizes a merge.

# Steel Tycoon — implementation handover

**Date:** 2026-12-06  
**Branch:** `codex/stability-visual-pass-01`  
**Pull request:** [#1 — Stability + visual polish pass 01](https://github.com/leeblaab/steel-tycoon/pull/1)  
**Target:** `master` (unchanged; PR remains draft)

## Intent and scope

This branch is a contained implementation pass toward three gameplay outcomes:

1. A more convincing, readable steelworks presentation.
2. A management experience that exposes constraints and lets the player make real operating decisions.
3. A production view that explains the state of the chain using live simulation evidence.

The branch deliberately does **not** replace the simulation, change production formulas, rebalance the economy, or attempt a wholesale 3D scene rebuild. Those larger tasks remain suitable for Hermes/local development.

## Changes made

### 1. Portability and technical stability

- `web/src/shared/env_kit.ts`
  - Replaced the developer-specific `/@fs/C:/AI_LAB/SteelX/...` asset URLs with Vite `import.meta.glob` URL imports for the existing KTX2 textures and HDRI.
  - This is intended to support both Vite development and production asset fingerprinting.
  - KTX2 transcoder path remains `/basis/`, served from the fullplant app's `public/basis` directory.

- `web/src/hub/content_json.ts`
- `web/src/hub/catalog.ts` and `web/src/hub/catalog.ts`
  - Removed the hard-coded `C:/AI_LAB/SteelX` repository root from both the onboarding loader and the catalog/fixture loader. Both now resolve validated repository-relative `content/` and `fixtures/` paths.
  - Content loader now accepts repository-relative paths under `content/` or `fixtures/`, normalizes Windows separators, rejects traversal, and reports missing/invalid bundled JSON more clearly.
  - Quest document loading now uses `content/quests.json`.

- `web/src/ports/fullplant/browser/main.tsx`
  - Updated onboarding sequence and card JSON references to repository-relative paths.
  - Replaced the remaining absolute Windows `/@fs/C:/AI_LAB/SteelX/web/src/ports/` model prefix with a Vite glob for the shared slice GLB assets (jetty, DRP shaft, EAF, CCM, feed, LRF and rebar mill).

- `web/package.json`
  - Added `npm run dev:fullplant` and `npm run build:fullplant` scripts.

### 2. Factory / HUD visual pass

- `web/src/ports/fullplant/browser/index.html`
  - Improved management-panel depth and contrast, card hierarchy, hover/focus feedback, scrollbars and labels.
  - Added responsive positioning for narrow screens.
  - Added `prefers-reduced-motion` handling.
  - Added styling for the management desk, diagnostic severity, KPI tiles and decision feedback.

This is a restrained presentation pass, not the final art direction. It does not add new 3D assets or change the existing plant layout.

### 3. Live management desk and bottleneck diagnosis

- `web/src/ports/fullplant/browser/hud.tsx`
  - Added a management desk with live inventory snapshots for raw yard, DRI buffer, billet yard and finished-product yard.
  - Added a bottleneck diagnosis list based on existing simulation signals:
    - Slice 1 congestion, unloading blockage and upstream blockage.
    - DRP trip state and skipped latest heat.
    - Meltshop charge, ladle and caster wait counters plus starved heats.
    - Rolling-mill wait and starved-tick counters.
  - Each diagnosis presents the evidence and a suggested inspection target. No invented throughput-loss estimates are displayed.
  - Added operating decision controls wired to `GameSession.applyDecisionToSlice1` and the existing decision engine:
    - Stop / start the selected asset.
    - Queue preventive maintenance for the next plant day.
    - Apply one day of overtime.
  - Decision responses are shown to the player, including engine rejections. The existing simulation rules remain authoritative.

**Important scope note:** The operating decision controls currently expose the existing Slice 1 operations decision API. This is a first usable management surface, not a plant-wide priority scheduler. Hermes can extend the concept to cross-plant production scheduling only after the relevant slice engines expose authoritative priority controls.

## Files changed in this pass

- `web/src/shared/env_kit.ts`
- `web/src/hub/content_json.ts`
- `web/src/ports/fullplant/browser/main.tsx`
- `web/src/ports/fullplant/browser/hud.tsx`
- `web/src/ports/fullplant/browser/index.html`
- `web/package.json`
- `docs/implementation_handover_2026-12-06.md` (this file)

## Local verification required before merge

These changes were authored through GitHub. They have **not** been executed on the MSI/browser environment in this session.

From `web/`:

```bash
npm install
npm test
npm run build:fullplant
npm run dev:fullplant
```

Then verify:

1. Fresh launch works without any `C:/AI_LAB/SteelX` path dependency.
2. `content/quests.json`, onboarding sequence JSON and onboarding card JSON resolve.
3. KTX2 textures, HDRI and `/basis/basis_transcoder.js` + `/basis/basis_transcoder.wasm` load without 404s.
4. GLB model requests resolve to Vite-emitted URLs and all referenced models load (jetty, DRP shaft, EAF, CCM, feed, LRF and rebar mill).
5. The plant renders and the original onboarding/build flow still works.
6. Management desk KPI values update as the simulation advances.
7. Bottleneck diagnoses appear only when their corresponding live signals are present.
8. Stop/start, preventive-maintenance and overtime actions show the engine's success or rejection message and preserve expected simulation consequences.
8. Desktop and narrow-screen layouts remain usable; check for panel overlap with the 3D controls.
9. Existing save/load and parity tests remain green.

## Review cautions / known limitations

- The management dashboard is based on existing state fields and counters; it is diagnostic, not predictive. It does not estimate lost tonnes or automatically change production.
- The asset controls are limited to the existing Slice 1 operations engine. Do not present them as global EAF/DRP/CCM/mill controls.
- The new responsive CSS should be visually checked against the actual camera and overlays. The 3D canvas itself has not been re-laid out.
- Verify Vite glob output for KTX2/HDRI and the exact public transcoder URLs in the production build.
- Do not merge until Hermes has run the commands above and reviewed the rendered result.

## Suggested next work for Hermes

1. Run the verification checklist and fix any build/runtime regressions on this branch.
2. Capture desktop and mobile screenshots for a before/after review.
3. Extend the diagnosis model with a clear source → constraint → downstream consequence chain, while keeping all evidence tied to actual sim fields.
4. Design a proper plant-wide priority/scheduling contract before adding UI controls for EAF, DRP, caster or rolling-mill priorities.
5. Plan the major industrial scene/art pass separately: consistent site scale, connected conveyors and transfer points, yards, utilities, crane/vehicle movement, lighting and visual material hierarchy.
6. Keep simulation parity and save/load gates intact; no silent rule changes in a presentation-only PR.

## Branch / merge policy

This work is isolated on `codex/stability-visual-pass-01`. Nothing has been merged into `master`. Hermes and Yasser can amend the branch, request changes, merge PR #1 after validation, or close the PR to discard the work.

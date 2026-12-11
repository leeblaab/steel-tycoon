# Industrial continuity pass 01

Branch: `codex/industrial-continuity-pass-01`
Base: `master` at `d2900c45fe1483492bf80555ea49f35b4dc23afa`

## Intent

Make the fullplant overview read as one connected industrial site rather than five process islands. This increment adds a shared overhead utility corridor and upgrades the first visibly underdeveloped equipment chapter. It is still a first visual tranche, not a full six-chapter art pass.

## Implemented

- Added `web/src/ports/fullplant/browser/industrial_spine.tsx`.
- Added a continuous elevated pipe rack following the rear edge of the existing Z-shaped plant geography.
- Three color-coded utility runs use the approved visual language: fuel gas (yellow), oxygen (light blue), and cooling water (teal).
- Instanced down-comers connect the overhead corridor back toward each chapter.
- Instanced columns and cross-members keep the support structure low-draw.
- Mounted the component in the fullplant scene between the continuous ground and material-flow strips.
- Replaced the Slice 2 blue/purple blockout with a dedicated scrap-preparation cell using the existing Slice 2 shredder and gantry GLBs.
- Added a reclaim hopper, charge-bucket stations, a roller conveyor, gantry runway rails/sleepers, concrete equipment pad, safety-edge markings, and an instanced low-poly scrap pile.
- Applied a consistent coated-steel / dark machinery / safety-ochre / scrap-steel finish to the new preparation equipment.
- Added a shared equipment PBR finishing pass for the fullplant's generated GLB heroes: preserve authored colors and textures, correct near-black untextured exports, and use named-part role hints for refractory, safety, oxygen, fuel-gas, and water finishes.
- Aligned billet/product-yard steelwork with a lighter coated-steel finish and changed finished rebar bundles from bright green to the stream's steel-blue identity; EAF-to-caster and mill-to-yard flow accents now follow the hot-metal and rebar stream colors.
- Memoized finished GLB clones so material finishing is not repeated on every simulation tick re-render. Model fitting retains the Slice 2 ground-plate exclusion so generated base plates do not bury the equipment.

## Boundaries

- Presentation only. These pipes do not claim to simulate utility capacity, consumption, pressure, or availability.
- No simulation engines, state schemas, quest gates, inventory transfers, or economic rules were changed.
- No existing chapter assets were replaced.
- No changes were made to the hub's separate factory-scene renderer.

## Verification still required

This branch was edited through the GitHub repository API; a local browser/build environment was not available in this pass. Do not treat this as a verified visual/performance gate.

Before merge:
1. Run `cd web && npm run build:fullplant`.
2. Run `cd web && npm test`.
3. Open the fullplant at the home camera and inspect the entire rack route at plant, zone, and close zoom.
4. Confirm no rack segment clips through the jetty, stockyard, DRP, meltshop, caster, mill, or product yard.
5. Measure draw calls and frame rate against the current master baseline. The component adds eight draws (three pipe meshes, three instanced down-comer meshes, two instanced support meshes).
6. Inspect a fresh boot and a late-campaign save; locked-zone veils and chapter unlocks must remain unchanged.

## Next continuity increments (not included)

- Make the existing material-flow strips feel like physical transfer corridors at the critical handoff points, without inventing new sim flows.
- Add a restrained site logistics layer (service access and rail/road geometry) only where it reinforces the actual plant geography.
- Replace the Slice 2 placeholder blockout with process-appropriate preparation-yard equipment when its approved chapter scope is clear.
- Review the whole plant as one camera composition and address scale/spacing mismatches only after a screenshot-based sensory pass.

The first increment is intentionally bounded: establish a shared infrastructure language and bring the scrap-preparation chapter closer to the asset quality of the DRP, meltshop, and mill chapters. The next pass should review the remaining plant assets with screenshots before applying broad material overrides.

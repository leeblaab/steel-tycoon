# Industrial continuity pass 03 — meltshop and caster infrastructure

## Scope

Adds presentation-only support infrastructure around the existing Slice 4 EAF, LRF and CCM hero assets in the fullplant overview.

- Continuous meltshop hardstand tying the furnace, ladle aisle and caster area together.
- High-bay crane columns, runway beams and a static bridge / hoist silhouette over the hot-metal transfer aisle.
- Two ladle transfer cars and aligned runway rails between the EAF / LRF / caster stations.
- Short roller-table extension that visually continues the existing CCM strand runout toward the billet-yard handoff.
- Static cooling-water spray header and nozzles over the runout section.
- Restrained hot-billet cues on the runout and safety-ochre aisle boundaries.
- New in-world labels for the transfer bay, crane bay and caster runout.

## Integration and design boundaries

- Existing EAF heat-cycle and CCM turret / mold / torch animation components remain the source of operational motion.
- New crane, cars, spray headers and runout geometry are static. No ungrounded travel, pouring, water-flow or cooling animation is introduced.
- No changes to the Slice 4 simulation, ladle allocation, charge delivery, caster tonnage, billet inventory, process timing or economics.
- The runout extension is a short visual bridge only; the existing billet-yard inventory remains the source of displayed yard quantity.

## Verification

Source-level review only. A local TypeScript / Vite build, browser render, camera-distance inspection, overlap / clearance check, GLB alignment review and frame-time measurement have not been run. In particular, visually verify the transfer-car wheel / rail contact, crane clearance above the hero assets, and the CCM-to-runout-to-yard connection in the rendered fullplant overview before approving this pass.

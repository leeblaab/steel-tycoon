# Industrial continuity pass 04 — rolling mill and dispatch

## Scope

Adds presentation-only support infrastructure to Slice 5 in the fullplant overview, around the existing rebar-mill hero, finished-product yard and order docks.

- Continuous coated-steel hardstand for the rolling-mill and finishing area.
- Open-frame mill hall with columns, longitudinal beams, roof purlins and a static overhead handling bridge / hoist.
- Dedicated cooling-bed foundation, instanced roller bank, side guides, walking-beam supports and restrained billet cues.
- Cut-to-length / shear station and a tying portal with visible bundle hoops and strapped finished-bundle staging.
- Separate truck dispatch road, lane markings and road-weighbridge deck.
- Reuses the existing Slice 5 flatbed-truck GLB as a parked dispatch vehicle.
- Adds fullplant labels for the mill hall, cooling bed, shear / bundling bay, dispatch / weighbridge and order docks.

## Integration and design boundaries

- Existing rebar-mill hero GLB and its current simulation-driven charge-gate / furnace-glow projection remain unchanged.
- Existing product-yard stock and order-dock presentation remain the source for yard / order information.
- The new crane, cooling-bed support geometry, shear / tying portal, staged bundles, weighbridge and truck are static scene dressing. The parked truck does not imply an active dispatch task.
- No changes to Slice 5 simulation, billet / product inventory, rolling yield, bundle accounting, dispatch task scheduling, orders, revenue, timing or economics.
- No invented roller, crane, truck, cutting, tying or cooling animations.

## Verification

Source-level integration only. A local fullplant build, browser render, camera-distance inspection, GLB orientation / scale review, overlap / clearance check and frame-time measurement have not been run. In particular, visually verify the mill-hall clearances, cooling-bed alignment to the mill runout, bundle-portal placement, parked truck orientation and separation of the dispatch road from the product-yard bays.

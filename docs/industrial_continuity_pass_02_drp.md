# Industrial continuity pass 02 — DRP balance of plant

## Scope

Adds a static balance-of-plant equipment island around the existing DRP shaft-furnace hero in the fullplant overview.

- Reformer furnace packages and a dedicated exhaust stack.
- Gas-cleaning cyclone / scrubber vessel.
- Compressor and pump skid.
- Compact heat-recovery exchanger bank.
- Distinct concrete hardstands for the reformer and compressor / exchanger rows.
- Color-coded process headers for gas, process gas and cooling water.
- Service walkway and safety-ochre guardrail details.
- Equipment labels in the fullplant scene.

## Design intent

The shaft furnace remains the dominant vertical landmark. The added packages sit on the west / rear service side of the Slice 3 footprint, leaving the ore charging side and eastbound DRI discharge / buffer handoff legible. The shared plant palette is retained: coated steel, graphite, safety ochre, and restrained utility colors.

## Boundaries

- Presentation-only geometry. No changes to DRP simulation, gas balance, utilities, inventory, throughput, or economics.
- No invented operating animation or utility availability.
- No changes to Slice 3 standalone scene or its deterministic fixtures.

## Verification

Source-level review only. A local fullplant build, browser render, camera-distance inspection, clipping / overlap check, and performance measurement have not been run. Confirm the reformer / scrubber / compressor clearances and label placement in the rendered overview before treating the pass as visually approved.

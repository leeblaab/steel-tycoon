// S5.4 + S5.5 objective evidence, part 1 of 2: the numbers the renderer is allowed to show.
// These are the SAME pure projections the standalone slice5 scene reads every frame
// (mill_flow.ts / ship_flow.ts) evaluated over the fixture run — no playback state, no clocks.
// The screenshot probes (s54_mill_nod.mjs, s55_shipment_shots.mjs) step the playhead to the
// record indices printed here, so a still and a number describe the same tick.
// Run from web/:  npx tsx scripts/s54_s55_flow_table.ts ../docs/evidence
import { writeFileSync } from 'node:fs';
import { runSlice5, SCENARIO } from '../src/ports/slice5/browser/sim.ts';
import { millFlow, MILL_BANDS, STAND_XS, ELONGATION_TOTAL } from '../src/ports/slice5/browser/mill_flow.ts';
import { yardBundles, weighbridgeTicket, BUNDLE_T } from '../src/ports/slice5/browser/ship_flow.ts';

const OUT = process.argv[2] ?? '../docs/evidence';
const R = runSlice5();
const rollTicks = SCENARIO.rebar_mill.roll_ticks;
const moveTicks = SCENARIO.dispatch_crane.move_ticks;

// ---- mill: busy edges (identical rule to MILL_FLOWS in the standalone main.tsx) ----
const runs: { startIdx: number; startTick: number; frames: any[] }[] = [];
let startIdx: number | null = null;
R.records.forEach((r: any, i: number) => {
  if (r.mill_busy && startIdx === null) { startIdx = i; runs.push({ startIdx: i, startTick: r.tick, frames: [] }); }
  if (!r.mill_busy) startIdx = null;
  if (startIdx !== null) {
    const el = i - (startIdx as number);
    const f = millFlow(true, el, rollTicks);
    (runs[runs.length - 1].frames as any[]).push({
      idx: i, tick: r.tick, elapsed: el, pp: +(el / rollTicks).toFixed(4),
      phase: f.phase, barHeadX: f.barHeadX === null ? null : +f.barHeadX.toFixed(4),
      elongation: +f.elongation.toFixed(3), bedWalk: +f.bedWalk.toFixed(3), glow: +f.glow.toFixed(3),
      shearing: f.shearing, discharging: f.discharging, on_mill_t: r.mill_in_process_t,
    });
  }
});
// A/B still targets: the frame of each phase band closest to mid-band inside one roll cycle.
const phasePick: Record<string, any> = {};
for (const run of runs) for (const f of run.frames) {
  const cur = phasePick[f.phase];
  if (!cur || Math.abs(f.pp - 0.5) < Math.abs(cur.pp - 0.5)) phasePick[f.phase] = f;
}
const millDoc = {
  stage: 'S5.4 - mill nod',
  how: 'web/src/ports/slice5/browser/sim.ts + mill_flow.ts evaluated headless by scripts/s54_s55_flow_table.ts (npx tsx: no browser, no clock, no playback state)',
  scenario: { ticks: SCENARIO.ticks, records: R.records.length, roll_ticks: rollTicks },
  bands: MILL_BANDS, stand_xs: STAND_XS, elongation_total: ELONGATION_TOTAL,
  fixture_verify: { ok: R.verify.ok, lines: R.verify.lines.length },
  roll_cycles: runs,
  phase_pick_for_stills: phasePick,
};

// ---- dispatch: buildDispatchMoves() + truckStateAt(), copied verbatim from the standalone
//      scene (main.tsx:306-330) so the table cannot drift from what the scene computes ----
const moves = new Map<number, { orderIdx: number; tonnage: number }>();
let prevT = 0;
R.records.forEach((r: any, i: number) => {
  if (r.crane_busy_task_type === 'dispatch' && r.product_yard_t < prevT - 1e-9) {
    moves.set(i, { orderIdx: ['O1', 'O2', 'O3'].indexOf(r.crane_busy_order ?? ''), tonnage: prevT - r.product_yard_t });
  }
  prevT = r.product_yard_t;
});
const keys = [...moves.keys()];
const truckStateAt = (idx: number) => {
  for (let s = Math.max(0, idx - moveTicks + 1); s <= idx; s++) {
    const m = moves.get(s);
    if (m) return { slot: keys.indexOf(s) % 3, startIdx: s, orderIdx: m.orderIdx };
  }
  return null;
};
const dispatch = keys.map((s) => {
  const m = moves.get(s)!;
  const frames: any[] = [];
  for (let i = s; i <= s + moveTicks && i < R.records.length; i++) {
    const st = truckStateAt(i);
    const routeT = st ? Math.min(1, (i - st.startIdx + 1) / moveTicks) : 0;
    const yb = yardBundles(R.records[i].product_yard_t);
    frames.push({
      idx: i, tick: R.records[i].tick, truck_slot: st ? st.slot : null, route_t: +routeT.toFixed(3),
      ticket: st && m.tonnage > 0.5 ? weighbridgeTicket(m.tonnage) : null,
      order: R.records[i].crane_busy_order ?? null,
      product_yard_t: +R.records[i].product_yard_t.toFixed(3), bundle_units: yb.units,
      bundle_loose_t: +yb.loose_t.toFixed(3),
    });
  }
  return { startIdx: s, startTick: R.records[s].tick, orderIdx: m.orderIdx, order: ['O1', 'O2', 'O3'][m.orderIdx],
    tonnage: +m.tonnage.toFixed(3), ticket: m.tonnage > 0.5 ? weighbridgeTicket(m.tonnage) : null,
    truck_slot: keys.indexOf(s) % 3, frames };
});
const shipDoc = {
  stage: 'S5.5 - shipment stage',
  how: 'sim.ts + ship_flow.ts, with buildDispatchMoves/truckStateAt copied verbatim from the standalone scene (main.tsx:306-330); evaluated headless by this script',
  scenario: { ticks: SCENARIO.ticks, move_ticks: moveTicks, bundle_t: BUNDLE_T, product_yard_capacity_t: SCENARIO.product_yard.capacity_t },
  moves: dispatch,
  pick_for_stills: dispatch.map((d) => ({ startIdx: d.startIdx, midIdx: d.frames[Math.min(1, d.frames.length - 1)].idx, lastIdx: d.frames[d.frames.length - 1].idx, ticket: d.ticket })),
};

writeFileSync(`${OUT}/s54/s54_flow_table.json`, JSON.stringify(millDoc, null, 1));
writeFileSync(`${OUT}/s55/s55_flow_table.json`, JSON.stringify(shipDoc, null, 1));
console.log(JSON.stringify({
  fixture_verify_ok: R.verify.ok, roll_cycles: runs.length,
  phase_pick: Object.fromEntries(Object.entries(phasePick).map(([k, v]: any) => [k, { idx: v.idx, tick: v.tick, pp: v.pp, elongation: v.elongation, barHeadX: v.barHeadX }])),
  dispatch_moves: dispatch.map((d) => ({ startIdx: d.startIdx, tick: d.startTick, order: d.order, slot: d.truck_slot, ticket: d.ticket })),
}, null, 1));

// Pure management-HUD projection. These paths mirror the authoritative state
// declarations in ops_domain3.ts and the slice3/4/5 simulation state interfaces.
// Missing fields throw rather than silently displaying a misleading zero.
export interface ManagementKpis {
  rawYardT: number;
  driBufferT: number;
  billetYardT: number;
  finishedYardT: number;
  chargeWaitTicks: number;
  ladleWaitTicks: number;
  casterWaitTicks: number;
  heatsStarved: number;
  millStarvedTicks: number;
  millWaitTicks: number;
}

function finite(path: string, value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Management KPI source ${path} is missing or not finite`);
  }
  return value;
}

export function extractManagementKpis(s1: any, s3: any, s4: any, s5: any): ManagementKpis {
  if (!Array.isArray(s3?.buffer)) throw new Error('Management KPI source slice3.buffer is missing or not an array');
  const driBufferT = s3.buffer.reduce((sum: number, lot: any, index: number) =>
    sum + finite(`slice3.buffer[${index}].usable_t`, lot?.usable_t), 0);
  return {
    rawYardT: finite('slice1.yard_stock_t', s1?.yard_stock_t),
    driBufferT: finite('slice3.buffer[].usable_t sum', driBufferT),
    billetYardT: finite('slice4.billet_yard_t', s4?.billet_yard_t),
    finishedYardT: finite('slice5.product_yard_t', s5?.product_yard_t),
    chargeWaitTicks: finite('slice4.counters.charge_wait_ticks', s4?.counters?.charge_wait_ticks),
    ladleWaitTicks: finite('slice4.counters.ladle_wait_ticks', s4?.counters?.ladle_wait_ticks),
    casterWaitTicks: finite('slice4.counters.caster_wait_ticks', s4?.counters?.caster_wait_ticks),
    heatsStarved: finite('slice4.counters.heats_starved', s4?.counters?.heats_starved),
    millStarvedTicks: finite('slice5.counters.mill_starved_ticks', s5?.counters?.mill_starved_ticks),
    millWaitTicks: finite('slice5.counters.mill_wait_ticks', s5?.counters?.mill_wait_ticks),
  };
}

// S5.4 / S5.5 gap evidence, step 3: what the fullplant HOME actually does with the slice5 chain.
// Why this exists: the S5.4/S5.5 stills in docs/evidence were shot in the STANDALONE slice5 port,
// where one scenario run rolls 10 batches and drives one truck. That does not tell us what a player
// sees at home. This probe builds the whole plant the way a player must (the guided sequence is
// quest-gated, so a single build pass stalls at 3 nodes: build and tick have to alternate), then
// samples the home slice5 + slice4 engines tick by tick and counts how often the roll phases and the
// dispatch crane are live, and where the billet tonnage ends up. It writes the trace to
// ../docs/evidence/s54/s5_home_chain.json.
// Run from web/ with a fullplant preview up:
//   npm run build:fullplant
//   npx vite preview --config src/ports/fullplant/browser/vite.fullplant.config.ts --port 4178 --strictPort
//   node scripts/s54_s55_home_chain.mjs http://localhost:4178/ ../docs/evidence
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const URL0 = process.argv[2] ?? 'http://localhost:4178/';
const OUT = process.argv[3] ?? '../docs/evidence';
const SAMPLE_TICKS = Number(process.argv[4] ?? 2000);

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(URL0, { waitUntil: 'networkidle' });
await page.waitForSelector('#scene canvas');
await page.waitForTimeout(3000);

const run = await page.evaluate(async (sampleTicks) => {
  const S = window.__steelxSession;
  // One guided-build pass. 'park' steps keep the plant clock running until the card clears,
  // which is also what a player does; nothing here bypasses the quest gate.
  const buildPass = () => {
    for (let i = 0; i < 80 && S.onboard.index >= 0; i++) {
      const st = S.seqSteps[S.onboard.index];
      if (!st) break;
      if (st.type === 'build') S.confirmBuild();
      else if (st.type === 'park') { for (let k = 0; k < 400 && !S.onboardingComplete(); k++) S.stepPlant(); }
      else S.dismissCard();
    }
  };
  const phases = {};
  const trace = [];
  let phaseTicks = 0, craneTicks = 0, firstPhase = null, firstCrane = null, maxBillet = 0, maxProduct = 0;
  let idleRun = 0, longestIdleRun = 0, rollTicks = 0;
  const note = (st) => {
    const p = (st.mill && st.mill.phase) || null;
    if (p) {
      phases[p] = (phases[p] || 0) + 1; phaseTicks++;
      if (p === 'rolling' || p === 'cooling') rollTicks++;
      if (firstPhase === null) firstPhase = st.tick;
      idleRun = 0;
    } else { idleRun++; if (idleRun > longestIdleRun) longestIdleRun = idleRun; }
    if (st.crane && st.crane.busy_task_id) { craneTicks++; if (firstCrane === null) firstCrane = st.tick; }
    if ((st.billet_yard_t || 0) > maxBillet) maxBillet = st.billet_yard_t;
    if ((st.product_yard_t || 0) > maxProduct) maxProduct = st.product_yard_t;
  };
  let sampled = 0;
  for (let round = 0; round < 12 && sampled < sampleTicks; round++) {
    buildPass();
    for (let i = 0; i < 200 && sampled < sampleTicks; i++) {
      S.stepPlant();
      const st = S.stateOf('slice5');
      if (!st) continue;
      sampled++;
      note(st);
      const be = (st.counters || {}).dispatch_moves_blocked_empty ?? 0;
      if (st.tick % 40 === 0) {
        trace.push({ s5_tick: st.tick, billet_yard_t: st.billet_yard_t, product_yard_t: st.product_yard_t,
          mill_phase: (st.mill && st.mill.phase) || null,
          crane_busy_task_id: (st.crane && st.crane.busy_task_id) || null,
          dispatched_t_total: (st.counters || {}).dispatched_t_total ?? null, blocked_empty: be });
      }
    }
  }
  const s5 = S.stateOf('slice5') || {};
  const s4 = S.stateOf('slice4') || {};
  return {
    plant_tick: S.tick, s5_tick: s5.tick, s4_tick: s4.tick, sampled_ticks: sampled,
    mill_phase_ticks: phaseTicks, roll_phase_ticks: rollTicks, phases, first_phase_s5_tick: firstPhase,
    longest_phaseless_run_ticks: longestIdleRun,
    crane_busy_ticks: craneTicks, first_crane_s5_tick: firstCrane,
    max_billet_yard_t: maxBillet, max_product_yard_t: maxProduct,
    trace,
    s5_counters: s5.counters, s5_orders: s5.orders, s5_balance_error: s5.balance_error,
    s5_billet_yard_t: s5.billet_yard_t, s5_product_yard_t: s5.product_yard_t,
    s4_billet_yard_t: s4.billet_yard_t, s4_counters: s4.counters,
    card_s5: (S.cardFor && S.cardFor('slice5')) || null,
    built_nodes: S.onboard.built,
  };
}, SAMPLE_TICKS);

await browser.close();
const out = { url: URL0, sample_ticks_requested: SAMPLE_TICKS, run, errors };
writeFileSync(join(OUT, 's54', 's5_home_chain.json'), JSON.stringify(out, null, 1) + '\n');
const { trace, ...runHead } = run;
console.log(JSON.stringify({ url: URL0, errors, ...runHead, trace_rows: trace.length }, null, 1));

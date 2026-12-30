// S5.4 / S5.5 gap evidence, step 2b: the two fullplant-home cameras shot while the home sim is
// verifiably mid-roll and mid-dispatch. Why this exists: the first home pair (s54_home_mill_idle_a/b)
// was taken with the mill idle, so its 0-pixel delta only proved 'an idle mill does not move'.
// The chain trace (scripts/s54_s55_home_chain.mjs) measured that the home mill is in a roll phase
// for only 60 of its first 2000 engine ticks, so this probe alternates build passes and tick bursts
// (the plant is quest-gated: one build pass alone never finishes the chain) and stops the moment
// stateOf('slice5').mill.phase is 'rolling' or 'cooling' — the phases where the standalone slice5
// renderer draws the emissive bar in the stands — then shoots a one-tick pair and prints the state
// that justifies each still. Run from web/ with the fullplant preview up (see s54_s55_home_gap.mjs
// header for build + preview + stop):
//   node scripts/s54_s55_home_busy.mjs http://localhost:4178/ ../docs/evidence
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const URL0 = process.argv[2] ?? 'http://localhost:4178/';
const OUT = process.argv[3] ?? '../docs/evidence';
// Cameras identical to scripts/s54_s55_home_gap.mjs (mill = the F-09 pass-06 close-up camera).
const MILL_CAM = { target: [36, 1.5, -8], view: [15, 22, 14] };
const DOCK_CAM = { target: [43.45, 1, -13], view: [0, 24, 12] };

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(URL0, { waitUntil: 'networkidle' });
await page.waitForSelector('#scene canvas');
await page.waitForTimeout(3000);

// One onboarding pass: build cards, park when the card asks, dismiss talk cards.
const buildPass = () => page.evaluate(async () => {
  const S = window.__steelxSession;
  for (let i = 0; i < 80 && S.onboard.index >= 0; i++) {
    const st = S.seqSteps[S.onboard.index];
    if (!st) break;
    if (st.type === 'build') S.confirmBuild();
    else if (st.type === 'park') {
      for (let k = 0; k < 400 && !S.onboardingComplete(); k++) S.stepPlant();
    } else S.dismissCard();
  }
});

// Advance the plant and report the live slice5 state in the same page turn (no race).
const tickAndRead = () => page.evaluate(() => {
  const S = window.__steelxSession;
  S.stepPlant();
  const st = S.stateOf('slice5') || {};
  return {
    plant_tick: S.tick, s5_tick: st.tick ?? null, built: S.sliceBuildDone('slice5'),
    mill: st.mill ?? null, crane: st.crane ?? null, product_yard_t: st.product_yard_t ?? null,
    billet_yard_t: st.billet_yard_t ?? null, dispatched_t_total: (st.counters || {}).dispatched_t_total ?? null,
  };
});

const aim = async (cam) => {
  await page.evaluate(([t, v]) => {
    window.__steelxSetTarget(t[0], t[1], t[2]);
    window.__steelxSetView(v[0], v[1], v[2]);
  }, [cam.target, cam.view]);
  await page.waitForTimeout(1100);
};

const shots = [];
let state = { plant_tick: 0, s5_tick: 0, mill: null, crane: null };
const inRoll = (s) => s.mill && (s.mill.phase === 'rolling' || s.mill.phase === 'cooling');

// --- S5.4: hunt a real roll phase at home (quest-gated build, so build and tick must alternate).
let rollHit = null;
for (let round = 0; round < 12 && !rollHit; round++) {
  await buildPass();
  for (let i = 0; i < 80 && !rollHit; i++) {
    state = await tickAndRead();
    if (inRoll(state)) rollHit = state;
  }
}
if (rollHit) {
  await aim(MILL_CAM);
  const a = await page.evaluate(() => {
    const S = window.__steelxSession;
    const st = S.stateOf('slice5') || {};
    return { plant_tick: S.tick, s5_tick: st.tick, mill: st.mill, billet_yard_t: st.billet_yard_t, rig: window.__steelxRig() };
  });
  await page.screenshot({ path: `${OUT}/s54/s54_home_mill_a.png` });
  const b = await tickAndRead();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/s54/s54_home_mill_b.png` });
  shots.push({ subject: 'mill_home_rolling', cam: MILL_CAM, note: 'one stepPlant() between the two stills', still_a: a, still_b: b });
} else {
  shots.push({ subject: 'mill_home_rolling', cam: MILL_CAM, note: 'no rolling/cooling phase found while alternating build+tick for 12 rounds', state });
}

// --- S5.5: hunt a busy dispatch crane (the state the port uses to start a truck move).
let craneHit = null;
for (let i = 0; i < 400 && !craneHit; i++) {
  state = await tickAndRead();
  if (state.crane && state.crane.busy_task_id) craneHit = state;
}
await aim(DOCK_CAM);
const ca = await page.evaluate(() => {
  const S = window.__steelxSession;
  const st = S.stateOf('slice5') || {};
  return { plant_tick: S.tick, s5_tick: st.tick, crane: st.crane, product_yard_t: st.product_yard_t };
});
await page.screenshot({ path: `${OUT}/s55/s55_home_dispatch_a.png` });
const cb = await tickAndRead();
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/s55/s55_home_dispatch_b.png` });
shots.push({
  subject: 'dispatch_home_crane_busy', cam: DOCK_CAM,
  note: craneHit ? 'crane busy_task_id non-null before the pair' : 'no busy dispatch crane in 400 further ticks; pair taken anyway',
  hunt: craneHit, still_a: ca, still_b: cb,
});

await page.evaluate(() => window.__steelxResetView());
await browser.close();
// The state that justifies each still travels with the still: one JSON per evidence folder.
for (const s of shots) {
  const dir = s.subject.startsWith('mill') ? 's54' : 's55';
  const file = `${OUT}/${dir}/${dir}_home_busy_state.json`;
  writeFileSync(file, JSON.stringify({ url: URL0, script: 'scripts/s54_s55_home_busy.mjs', ...s }, null, 1));
  console.log('wrote', file);
}
console.log(JSON.stringify({ url: URL0, out: OUT, shots, errors }, null, 1));

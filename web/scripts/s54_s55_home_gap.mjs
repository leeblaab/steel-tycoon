// S5.4 + S5.5 gap evidence: the same two subjects (rebar mill, dispatch/weighbridge) shot in the
// PLAY HOME (fullplant) instead of the standalone slice5 port, in one-tick pairs.
//
// Why: DECISIONS.md (owner rulings 30.12) records that the mill roll-phase bar and the dispatch
// truck motion + weighbridge ticket are implemented ONLY in the standalone slice5 renderer; the
// home animates the charge gate + furnace mouth glow + FlowPulse tokens and parks the truck GLB
// (main.tsx:1444-1482, :1496, :1502-1503). That claim used to rest on code reading alone. These
// pairs let scripts/s54_s55_lum_stats.py measure per-ROI motion and hot-pixel (emissive) counts
// on both surfaces, so 'the home has no roll bar and no moving truck' is a number, not prose.
//
// Run from web/ — build the home first, serve it, then probe, then STOP the server:
//   npm run build:fullplant
//   npx vite preview --config src/ports/fullplant/browser/vite.fullplant.config.ts --port 4178 --strictPort
//   node scripts/s54_s55_home_gap.mjs http://localhost:4178/ ../docs/evidence
//   Get-NetTCPConnection -LocalPort 4178 -State Listen   -> kill the owning process
//
// Cameras: mill = the F-09 pass-06 close-up camera (target [36,1.5,-8], az/el/dist [15,22,14]) so
// these stills stay comparable with docs/evidence/f09_pass06/. Dispatch = the weighbridge deck,
// world position = ZONES slice5 [36,0,-8] + deck local [7.45,0.14,-5.0] (rolling_mill_infrastructure.tsx:227).
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const URL0 = process.argv[2] ?? 'http://localhost:4178/';
const OUT = process.argv[3] ?? '../docs/evidence';
const MILL = { target: [36, 1.5, -8], view: [15, 22, 14] };
// Same dock framing as scripts/s54_s55_home_busy.mjs, so the idle pair and the mid-dispatch pair
// are the same picture except for what the sim is doing in it.
const DOCK = { target: [36 + 7.45, 1.0, -8 - 5.0], view: [0, 24, 12] };

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });

await page.goto(URL0, { waitUntil: 'networkidle' });
await page.waitForSelector('#scene canvas');
await page.waitForTimeout(3000);

// Build the plant the way a player has to: the guided sequence is quest-gated, so one build pass
// stalls after 3 nodes and build passes must alternate with tick bursts. Same walk as
// scripts/s54_s55_home_busy.mjs and scripts/s54_s55_home_chain.mjs, so the idle pair and the busy
// pair are shot in the same plant-build state.
await page.evaluate(() => {
  const S = window.__steelxSession;
  const buildPass = () => {
    for (let i = 0; i < 80 && S.onboard.index >= 0; i++) {
      const st = S.seqSteps[S.onboard.index];
      if (!st) break;
      if (st.type === 'build') S.confirmBuild();
      else if (st.type === 'park') { for (let k = 0; k < 400 && !S.onboardingComplete(); k++) S.stepPlant(); }
      else S.dismissCard();
    }
  };
  for (let round = 0; round < 12; round++) {
    buildPass();
    for (let k = 0; k < 120; k++) S.stepPlant();
  }
});
await page.waitForTimeout(2500);

const rig = () => page.evaluate(() => {
  const S = window.__steelxSession;
  const r = window.__steelxRig ? window.__steelxRig() : null;
  return {
    tick: S.tick ?? null,
    slice5_built: S.sliceBuildDone('slice5'),
    slice5_state: !!S.stateOf('slice5'),
    sceneMeshes: r?.sceneMeshes ?? null,
    heroParts: r?.heroParts ?? null,
    // Prove the "idle" label: no mill phase and no crane task at shot time.
    s5_tick: S.stateOf('slice5')?.tick ?? null,
    mill_phase: S.stateOf('slice5')?.mill?.phase ?? null,
    mill_busy: S.stateOf('slice5')?.mill?.busy ?? null,
    crane_busy_task_id: S.stateOf('slice5')?.crane?.busy_task_id ?? null,
    billet_yard_t: S.stateOf('slice5')?.billet_yard_t ?? null,
    product_yard_t: S.stateOf('slice5')?.product_yard_t ?? null,
  };
});

const setCam = (c) => page.evaluate(([t, v]) => {
  window.__steelxSetTarget(t[0], t[1], t[2]);
  window.__steelxSetView(v[0], v[1], v[2]);
}, [c.target, c.view]);

// Park on a verified idle tick before shooting, so the "idle" label is measured, not assumed.
const idleWait = await page.evaluate(() => {
  const S = window.__steelxSession;
  for (let i = 0; i < 2000; i++) {
    const st = S.stateOf('slice5') || {};
    if (!st.mill || !st.mill.phase) return { waited_ticks: i, s5_tick: st.tick ?? null };
    S.stepPlant();
  }
  return { waited_ticks: 2000, s5_tick: (S.stateOf('slice5') || {}).tick ?? null, note: 'never went idle' };
});

const shots = [];
// Idle-state pairs get the _idle_ infix; the busy pairs from s54_s55_home_busy.mjs keep the bare name.
for (const [name, cam, prefix] of [['mill', MILL, `${OUT}/s54/s54_home_mill_idle`], ['dispatch', DOCK, `${OUT}/s55/s55_home_dispatch_idle`]]) {
  await setCam(cam);
  await page.waitForTimeout(1100);
  const a = await rig();
  await page.screenshot({ path: `${prefix}_a.png` });
  await page.evaluate(() => window.__steelxSession.stepPlant());  // exactly one tick between the pair
  await page.waitForTimeout(900);
  const b = await rig();
  await page.screenshot({ path: `${prefix}_b.png` });
  shots.push({ subject: name, cam, before: a, after: b });
}

await page.evaluate(() => window.__steelxResetView());
await browser.close();
for (const s of shots) {
  const dir = s.subject === 'mill' ? 's54' : 's55';
  const file = `${OUT}/${dir}/${dir}_home_idle_state.json`;
  writeFileSync(file, JSON.stringify({ url: URL0, script: 'scripts/s54_s55_home_gap.mjs', idle_wait: idleWait, ...s }, null, 1));
  console.log('wrote', file);
}
console.log(JSON.stringify({ url: URL0, out: OUT, shots, errors }, null, 1));

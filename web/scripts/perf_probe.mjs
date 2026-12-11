// S0.4 perf probe (Playwright): loads the fullplant scene, drives the guided build so all
// slice engines run, then samples renderer.info + fps for the BEFORE baseline / AFTER delta.
// Usage: node scripts/perf_probe.mjs <url> <outfile.json>
// NOTE: hooks.js must be injected as an init script (addInitScript) — it patches the three
// module's createInstance so WebGLRenderer snapshots land on window.__steelxPerf BEFORE
// R3F renders anything; fiber-walking the canvas proved unreliable in R3F v9.
import { chromium } from 'playwright';
import { writeFileSync, readFileSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:5178/';
const out = process.argv[3] ?? 'docs/evidence/s04_perf_before.json';
const hooks = readFileSync(new URL('./perf_hooks.js', import.meta.url), 'utf8');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.addInitScript(hooks);
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForSelector('#scene canvas');
await page.waitForTimeout(4000); // let GLBs load
// SCENE-READY gate: without a wait after the guided build, the stats window can sample an
// empty scene (fps 50-60, draws ~1). Gate on the last guided-build node before measuring.

// Drive the guided build: dismiss cards + confirm every build step (jetty -> ... -> slice5).
const built = await page.evaluate(async () => {
  const S = window.__steelxSession;
  if (!S) return 'NO_SESSION_HOOK';
  const log = [];
  for (let i = 0; i < 60 && S.onboard.index >= 0; i++) {
    const step = S.seqSteps[S.onboard.index];
    if (!step) break;
    if (step.type === 'build') { S.confirmBuild(); log.push('build:' + step.node_id); }
    else if (step.type === 'park') { if (!S.onboardingComplete()) { await new Promise((r) => setTimeout(r, 50)); continue; } }
    else S.dismissCard();
    await new Promise((r) => setTimeout(r, 50));
  }
  return log;
});

// Fast-forward sim: step the plant a lot so engines animate.
const ticks = await page.evaluate(async () => {
  const S = window.__steelxSession;
  if (!S?.onboard.clockRunning) return -1;
  let n = 0;
  try { for (; n < 600; n++) S.stepPlant(); } catch (e) { return `ERR@${n}: ${e.message}`; }
  // park gate: finish quests so all slices commission, then build every remaining step.
  const log2 = [];
  for (let i = 0; i < 80 && S.onboard.index >= 0; i++) {
    const step = S.seqSteps[S.onboard.index];
    if (!step) break;
    if (step.type === 'build') { S.confirmBuild(); log2.push('build:' + step.node_id); }
    else if (step.type === 'park') { S.onboardingComplete(); }
    else S.dismissCard();
    for (let k = 0; k < 10; k++) S.stepPlant(); // keep quests advancing between builds
  }
  // YIELD-TO-PAINT: hand the event loop back once so R3F can actually render
  // before we measure; a synchronous stepPlant() burst starves rAF and freezes the GL counter.
  await new Promise((r) => setTimeout(r, 0));
  return { n, log2 };
});

await page.waitForFunction(() => (window.__steelxSession?.snapshot?.()?.onboarding?.built ?? []).includes('dispatch'), { timeout: 45000 }).catch(() => console.warn('probe: build:dispatch never appeared'));
await page.evaluate(() => { const S = window.__steelxSession; try { S.pausePlant?.(); } catch {} });
await page.waitForTimeout(3000);
// RENDER-ALIVE gate: the GL counter only ticks when something draws. Wait until
// draw calls are actually flowing, else the 2s stats window samples a paused/empty loop.
await page.waitForFunction(() => (window.__steelxPerf?.counts?.calls ?? 0) > 500, { timeout: 45000 }).catch(() => console.warn('probe: no GL draw activity'));

const stats = await page.evaluate(async () => {
  // FRAME-PASS-STATS: over a 3s window, count rAF frames that produced draws (fps) and the
  // average number of render passes per frame (a pass = contiguous run of draws within one
  // rAF stamp; shadow map + main + transparent each form their own run).
  const counts = window.__steelxPerf?.counts ?? null;
  if (!counts) return { fps: null, draw_calls_per_frame: null, tris_per_frame: null };
  const framesBefore = counts.frames.size;
  const calls0 = counts.calls, tris0 = counts.tris;
  const progs = counts.progs.size;
  await new Promise((res) => setTimeout(res, 3000));
  // snapshot frames in the window
  const stamps = [...counts.frames.keys()].sort((a, b) => a - b);
  const winStamps = stamps.filter((t) => t > (stamps[stamps.length - 1] - 3000));
  let passes = 0;
  for (const t of winStamps) passes += Math.max(1, counts.frames.get(t).passes || 1);
  const dtMs = stamps.length ? (winStamps[winStamps.length - 1] - winStamps[0]) || 1 : 1;
  const dCalls = counts.calls - calls0, dTris = counts.tris - tris0;
  return {
    fps: Math.round((winStamps.length / dtMs) * 1000),
    rendered_frames_in_window: winStamps.length,
    draw_calls_per_frame: winStamps.length ? Math.round((dCalls / winStamps.length) * 10) / 10 : null,
    passes_per_frame: winStamps.length ? Math.round((passes / winStamps.length) * 10) / 10 : null,
    tris_per_frame: winStamps.length ? Math.round(dTris / winStamps.length) : null,
    programs: progs,
    gl_total_calls: counts.calls,
  };
});

const download = await page.evaluate(async () => {
  const entries = performance.getEntriesByType('resource');
  let total = 0, glb = 0;
  for (const e of entries) {
    const sz = e.transferSize ?? 0;
    total += sz;
    if (e.name.endsWith('.glb')) glb += sz;
  }
  return { resources_kb: Math.round(total / 1024), glb_kb: Math.round(glb / 1024), count: entries.length };
});

writeFileSync(out, JSON.stringify({ url, built, ticks, ...stats, download, ts: new Date().toISOString() }, null, 2));
const shot = out.replace(/\.json$/, '') + '.png';
await page.screenshot({ path: shot });
console.log(JSON.stringify({ built, ticks, ...stats, download, shot }));
await browser.close();

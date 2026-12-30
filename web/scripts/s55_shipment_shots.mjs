// S5.5 evidence, part 2 of 2: the shipment stage in the STANDALONE slice5 port (truck fleet +
// weighbridge ticket). Same step-driven playhead as s54_mill_nod.mjs, so each still matches a
// record index in s55_flow_table.json. The weighbridge label is DOM text (#labels .blabel), read
// here straight off the page — the ticket number is not transcribed by hand.
//
// Run the port first (from web/), then this probe:
//   npx vite --config src/ports/slice5/browser/vite.slice5.config.ts --port 5210 --strictPort
//   node scripts/s55_shipment_shots.mjs http://localhost:5210/ ../docs/evidence/s55/s55
import { chromium } from 'playwright';

const URL0 = process.argv[2] ?? 'http://localhost:5210/';
const PREFIX = process.argv[3] ?? '../docs/evidence/s55/s55';
// record indices: 66 = roll drop in the yard (no truck yet), 67..70 = the one move the scene
// animates (truck slot 0, ticket 9.8 t), 71 = after delivery.
const IDXS = (process.argv[4] ?? '66,67,68,69,70,71').split(',').map((s) => parseInt(s, 10));
const DOCK_CAM = { target: [6, 1.0, 0], view: [0, 24, 12] }; // product yard -> docks -> weighbridge

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const logs = [];
page.on('console', (m) => logs.push(m.text().slice(0, 160)));
page.on('pageerror', (e) => logs.push('PAGEERROR ' + String(e).slice(0, 160)));
await page.goto(URL0, { waitUntil: 'networkidle' });
await page.waitForSelector('#scene canvas');
await page.waitForTimeout(4000);
await page.evaluate((c) => { window.__steelxSetTarget(...c.target); window.__steelxSetView(...c.view); }, DOCK_CAM);

const stepTo = async (n) => {
  await page.evaluate(async (k) => {
    const btn = [...document.querySelectorAll('#panel button')].find((b) => b.textContent.trim() === 'Step +1');
    if (!btn || btn.disabled) throw new Error('Step +1 not clickable');
    for (let i = 0; i < k; i++) { btn.click(); await new Promise((r) => setTimeout(r, 4)); }
  }, n);
  await page.waitForTimeout(1500); // truck travel eases (dt * 8), settles well inside this
};

const shots = [];
let last = 0;
for (const idx of IDXS) {
  await stepTo(idx - last);
  last = idx;
  const dom = await page.evaluate(() => ({
    overlay: [...document.querySelectorAll('#overlay div')].map((e) => e.textContent.trim()).filter((t) => t).slice(0, 4),
    labels: [...document.querySelectorAll('#labels .blabel')].map((e) => e.textContent.trim()),
  }));
  await page.screenshot({ path: `${PREFIX}_idx${String(idx).padStart(3, '0')}.png` });
  shots.push({ requestIdx: idx, ...dom });
}
await browser.close();
console.log(JSON.stringify({ url: URL0, prefix: PREFIX, dock_cam: DOCK_CAM, shots, verify: logs.filter((t) => /S5 verify/.test(t)), errors: logs.filter((t) => /PAGEERROR|Error/.test(t)).slice(0, 5) }, null, 1));

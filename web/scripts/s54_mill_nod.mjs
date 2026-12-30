// S5.4 evidence, part 2 of 2: phase-locked stills of the rebar mill in the STANDALONE slice5
// port — the only surface where the mill nod animation exists (see DECISIONS.md, owner rulings
// 30.12, S5.4/S5.5 evidence-gap entry). The playhead is driven with the app's own Step +1 button,
// one record per click, so each still is tied to a record index that
// scripts/s54_s55_flow_table.ts already measured numerically (s54_flow_table.json).
//
// Run the port first (from web/), then this probe:
//   npx vite --config src/ports/slice5/browser/vite.slice5.config.ts --port 5210 --strictPort
//   node scripts/s54_mill_nod.mjs http://localhost:5210/ ../docs/evidence/s54/s54
// Stop the server afterwards (Get-NetTCPConnection -LocalPort 5210 -State Listen).
import { chromium } from 'playwright';

const URL0 = process.argv[2] ?? 'http://localhost:5210/';
const PREFIX = process.argv[3] ?? '../docs/evidence/s54/s54';
// record indices to shoot; default = one full roll cycle (6 ticks) plus a second cycle as a repeat
const IDXS = (process.argv[4] ?? '4,5,6,7,8,9,25,26,27,28,29,30').split(',').map((s) => parseInt(s, 10));
const MILL_CAM = { target: [-2, 1.0, 0], view: [0, 22, 9] }; // LAYOUT.mill x=-2; dist clamps to >=8

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const logs = [];
page.on('console', (m) => logs.push(m.text().slice(0, 160)));
page.on('pageerror', (e) => logs.push('PAGEERROR ' + String(e).slice(0, 160)));
await page.goto(URL0, { waitUntil: 'networkidle' });
await page.waitForSelector('#scene canvas');
await page.waitForTimeout(4000); // hero GLB + first frames
await page.evaluate((c) => { window.__steelxSetTarget(...c.target); window.__steelxSetView(...c.view); }, MILL_CAM);

// Step the playhead deterministically: click the app Step +1 button once per record.
const stepTo = async (n) => {
  await page.evaluate(async (k) => {
    const btn = [...document.querySelectorAll('#panel button')].find((b) => b.textContent.trim() === 'Step +1');
    if (!btn || btn.disabled) throw new Error('Step +1 not clickable');
    for (let i = 0; i < k; i++) { btn.click(); await new Promise((r) => setTimeout(r, 4)); }
  }, n);
  await page.waitForTimeout(1500); // charge-gate / travel easing settles (tau 0.8 s)
};

const shots = [];
let last = 0;
for (const idx of IDXS) {
  await stepTo(idx - last);
  last = idx;
  const dom = await page.evaluate(() => ({
    overlay: document.querySelector('#overlay .big')?.textContent?.trim() ?? null,
    mill: [...document.querySelectorAll('#labels .blabel')].map((e) => e.textContent.trim()).filter((t) => /mill|rebar/i.test(t)),
  }));
  await page.screenshot({ path: `${PREFIX}_idx${String(idx).padStart(3, '0')}.png` });
  shots.push({ requestIdx: idx, ...dom });
}
await browser.close();
console.log(JSON.stringify({ url: URL0, prefix: PREFIX, mill_cam: MILL_CAM, shots, verify: logs.filter((t) => /S5 verify/.test(t)), errors: logs.filter((t) => /PAGEERROR|Error/.test(t)).slice(0, 5) }, null, 1));

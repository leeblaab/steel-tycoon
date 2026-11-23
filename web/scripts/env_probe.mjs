// S6.5 visual gate probe (Playwright): drive guided build, verify the ground KTX2 maps +
// HDRI env are live on the material, frame a close-up of the ground, screenshot.
// Usage: node scripts/env_probe.mjs [url]
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:5178/';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', (m) => { if (m.type() === 'error') console.log(`[console.error] ${m.text().slice(0, 200)}`); });
page.on('requestfailed', (r) => console.log(`[reqfail] ${r.url()} :: ${r.failure()?.errorText}`));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForSelector('#scene canvas');
await page.waitForTimeout(4000);
const built = await page.evaluate(async () => {
  const S = window.__steelxSession; if (!S) return 'NO_SESSION_HOOK';
  for (let i = 0; i < 60 && S.onboard.index >= 0; i++) {
    const step = S.seqSteps[S.onboard.index]; if (!step) break;
    if (step.type === 'build') S.confirmBuild(); else if (step.type === 'park') { S.onboardingComplete(); } else S.dismissCard();
    await new Promise((r) => setTimeout(r, 50));
  }
  return 'ok';
});
await page.waitForTimeout(6000); // KTX2 transcode + HDRI PMREM time
const probe = await page.evaluate(() => {
  const h = (window).__steelxS65?.get?.(); if (!h) return { err: 'no s65 hook' };
  const mat = h.mat;
  const info = (src) => src ? { w: src.image?.[0]?.width ?? src.image?.width, compressed: !!src.isCompressedTexture, repeat: src.repeat?.toArray?.(), colorSpace: src.colorSpace } : null;
  let withMap = 0;
  h.scene.traverse((o) => { if (o.isMesh && o.material?.map?.isCompressedTexture) withMap++; });
  return { applied: h.applied, map: info(mat?.map), normalMap: info(mat?.normalMap), roughnessMap: !!mat?.roughnessMap, sceneEnv: !!h.scene?.environment, meshesWithCompressedMap: withMap };
});
console.log(JSON.stringify({ built, probe }, null, 1));
// ground close-up through ViewCamera hooks (dist clamp 12) so the grain is visible
await page.evaluate(() => { window.__steelxSetTarget?.(-2, 0.02, 6); window.__steelxSetView?.(0, 35, 14); });
await page.waitForTimeout(1200);
await page.screenshot({ path: 'docs/evidence/s65/env_probe.png' });
// home framing shot too (the view Yasser actually sees)
await page.evaluate(() => { window.__steelxResetView?.(); });
await page.waitForTimeout(800);
await page.screenshot({ path: 'docs/evidence/s65/env_home.png' });
await browser.close();

# F-09 pass 06 — close-up visual A/B (master `8607b63` vs pass 06 `b19efb6`)

The wide-plate A/B in PR #6 showed the plant silhouette unchanged, which is not enough to answer
the F-09 sensory question: pass 06 removes 49 shadow casters and merges DRP sub-meshes, so what
could change is what a player sees when they zoom in on a hero. This is that check, on owner-owned
equipment only (EAF, meltshop row, DRP island, jetty, rolling mill).

## Method (one script, two builds, identical cameras)
1. Build pass 06 (`b19efb6`), then `git checkout 8607b63 --` the three files pass 06 changed
   (`shadow_budget.tsx`, `drp_support_systems.tsx`, `main.tsx`) to get a pre-06 build on the same
   tree, build it, and restore the three files immediately after. No source is left modified.
2. `npm run build:fullplant` then `vite preview` on port **4178** for each build.
3. `web/tmp/f09_close_shots.mjs <url> <prefix>` drives both runs identically through the page hook
   `window.__steelxSession`: complete the onboarding build sequence, `stepPlant()` 600x, finish the
   second sequence with 10 steps per build, wait 2.5 s, then set five cameras via
   `__steelxSetTarget` / `__steelxSetView` and screenshot 1280x800 each.
4. `web/tmp/f09_close_stats.py` (PIL) compares the pairs: 640x400 sample (every 2nd pixel), signed
   luminance delta (pass 06 minus master), counted where |delta| > 24, split brighter/darker and
   upper/lower half. `web/tmp/f09_close_diff.py` stacks the two frames plus a 3x-contrast diff.

| Camera | target (x,y,z) | view offset (az,el,dist) |
|---|---|---|
| `eaf_close` | 9, 1.8, 2 | 15, 22, 13 |
| `meltshop_row` | 14, 1.5, 2 | 0, 30, 26 |
| `drp_close` | -11.5, 2, 6.5 | 25, 25, 15 |
| `jetty_close` | -38, 2.5, -2 | -25, 25, 18 |
| `mill_close` | 36, 1.5, -8 | 15, 22, 14 |

`main.tsx:1706` keeps `minDist: 12`, so these are as close as the camera rig allows.

## Results (threshold |luminance delta| > 24, sample 256,000 px per camera)
| Camera | changed px | mean signed lum | darker | brighter | upper half | lower half | max delta |
|---|---|---|---|---|---|---|---|
| `mill_close` | 0 (0.00%) | +0.022 | 0 | 0 | 0 | 0 | 22 |
| `meltshop_row` | 874 (0.34%) | +0.390 | 68 | 806 | 98 | 776 | 202 |
| `jetty_close` | 1,204 (0.47%) | +0.871 | 460 | 744 | 26 | 1,178 | 160 |
| `eaf_close` | 3,517 (1.37%) | +0.853 | 328 | 3,189 | 178 | 3,339 | 164 |
| `drp_close` | 22,833 (8.92%) | +1.351 | 9,521 | 13,312 | 13,953 | 8,880 | 182 |

Machine-readable copy: `closeup_luminance.json`.

## How to read this
- `mill_close` is pixel-identical above the threshold: the rolling mill was not touched by pass 06.
- EAF / meltshop row / jetty: small changes, overwhelmingly **lower half** of the frame and
  **brighter** — that is the ground shadow the removed casters used to throw, not a silhouette change.
- DRP island is the exception: 8.92% of sampled pixels change and the shift is **upper-half** weighted.
  That is the colour-family merge unifying metalness/roughness on the DRP supports, so the shaft reads
  lighter up close. **Not claimed as visual parity** — it is a material-finish change and it is the
  one frame that needs the owner's eyes.

## Caveats
- Renderer is headless SwiftShader (`--use-gl=angle --use-angle=swiftshader`): good enough to compare
  pixels between two builds on the same rig, meaningless for absolute fps.
- The two runs reached tick 1417 (pre-06) and 1418 (pass 06): the sim is deterministic but the build
  sequence finishes a step apart, so a handful of animated positions differ. The counted differences
  are dominated by the shadow/material changes above, not by animation.
- Frames are compared, not perf. The perf numbers for this pass are in `perf_*.json` / `fps_*.png`
  pairs in this directory and in `DECISIONS.md`.

## What is committed here and what is not
Committed: the two stacked comparisons that carry the argument — `visual_close_drp_master_vs_pass06.png`
(the material shift that needs a verdict) and `visual_close_eaf_master_vs_pass06.png` (the ground-shadow
loss, 3x diff at the bottom) — each a 1280x800 top frame (master), middle frame (pass 06), 3x-contrast
diff. This method note and `closeup_luminance.json`.
Not committed: the ten 1280x800 raw frames (~7 MB) and the scratch scripts. PR #4 just removed 3 MB of
duplicate PNGs from this repo, so adding 7 MB of near-identical frames would undo that work; the raw
frames stay in gitignored `web/tmp/` and are reproducible with the steps above.

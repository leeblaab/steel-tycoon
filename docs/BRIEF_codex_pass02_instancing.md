# BRIEF — codex/industrial-continuity-pass-01 follow-up: draw-call recovery (pass 02)

**Status:** PR #2 visual direction ACCEPTED by the SME (Yasser) on look. Merge is blocked only on measured performance. This brief fixes that. Do not change the visual design, positions, colours or scope — this is a rendering-efficiency pass, not a redesign.

## Measured problem (same machine, same Playwright harness, back-to-back runs)

Harness: `web/scripts/perf_probe.mjs` against `vite preview` of the production build
(full guided build + 600 sim ticks). Evidence: `docs/evidence/codex_pass02/`
(`perf_master_samebuild.json`, `perf_master_run2.json`, `perf_branch.json`, `perf_branch_run2.json`).

| build | draw calls/frame | tris/frame | fps |
|---|---|---|---|
| master (d2900c4) | 184 | ~8.6k | 9–10 |
| branch bc4af75 | 371–424 | ~21–23k | 5–6 |

The branch's own docs say measurement was never run — that is now done and it fails the F-09 budget (docs/PLAN_FORGED.md). `industrial_spine.tsx` is fine (instanced posts/braces, ~8 draws as claimed). The cost is in the four dressing modules, which emit roughly **216 individual JSX `<mesh>` elements**:

- `drp_support_systems.tsx` — ~64 meshes
- `rolling_mill_infrastructure.tsx` — ~69 meshes
- `meltshop_infrastructure.tsx` — ~46 meshes
- `industrial_equipment.tsx` — ~37 meshes

## Required work

1. **Instance repeated geometry** in those four modules, following the existing pattern in `industrial_spine.tsx` (`THREE.InstancedMesh` built in `useMemo`, `<primitive object={...} />`). Rules:
   - Same geometry + same material → one InstancedMesh (rollers already do this; extend it to posts, braces, guard rails, skid feet, pipe supports, handrail stanchions, wheel sets, I-beam bays, bollards, etc.).
   - Unique parts (vessel shells, hero-adjacent one-offs) may stay individual — but the total new mesh count across the four modules must drop from ~216 to **≤ 40 individual meshes + instanced groups**.
   - Merge same-material static boxes/planes into merged BufferGeometries where instancing doesn't fit (foundations, hardstands).
2. **Tube runs:** keep as-is only if each run is one draw; consider merging the four DRP tube specs into one geometry via `BufferGeometryUtils.mergeGeometries` per material colour.
3. **Do NOT** touch sim/schema/quests/economy (breadth freeze F-07), do not change colours or layout, do not add new dressing.

## Acceptance gate (hard)

Re-run both sides on the same machine and record JSON + PNG into `docs/evidence/codex_pass02/`:

```
node scripts/perf_probe.mjs http://localhost:4178/ ../docs/evidence/codex_pass02/perf_branch_pass02.json
```

- draw_calls_per_frame ≤ **224** (master 184 + 40)
- tris_per_frame ≤ **13,000**
- fps within ~1–2 of the master run on the same machine
- `npx vitest run --root .` stays green (currently 39 files / 332 tests)
- Update the four pass docs to state that build/render/perf measurement HAS been run, with the numbers.

## Merge plan after the gate passes

Squash-merge PR #2 into master, then push. Master currently sits at d2900c4; branch base is already current — a fast rebase/merge is expected.

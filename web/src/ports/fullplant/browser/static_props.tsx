// Static yard-prop batcher (F-09 draw-call budget, PR #2 follow-up).
// WHY: the billet/product-yard gantry legs, sleepers and bundle stacks in main.tsx were
// ~15 individual <mesh> per slice zone (each costs 1 main-pass + 1 shadow-pass draw),
// repeated across slice4 and slice5. Same shapes/positions as the old JSX, merged into
// one geometry per prop type so a whole yard group is 2-3 draws. Gantry/sleepers are
// authored in yard-local space (like the JSX groups were); slice5's bundle bars are
// baked at the exact offsets the JSX used. Slice4 keeps its sim-driven instanced
// BilletRows mesh — only its static gantry/sleepers move here.
import * as THREE from 'three';
import { mergeStatic, type MergePart } from './static_merge.tsx';

/** Gantry legs + top beams (yard-local space). */
export function yardGantryParts(scale: number, bayZ: (i: number) => number): MergePart[] {
  const leg = new THREE.BoxGeometry(0.3, 4.8, 0.3);
  const beam = new THREE.BoxGeometry(0.35, 0.3, 15.2);
  const parts: MergePart[] = [];
  for (const dx of [-2.6, 2.6]) {
    const ox = dx * scale;
    for (const z of [bayZ(0), bayZ(4)]) parts.push({ geo: leg, pos: [ox, 2.4, z] });
    parts.push({ geo: beam, pos: [ox, 4.9, 6.4] });
  }
  return parts;
}

/** The two sleeper pads per bay (yard-local space). */
export function yardSleeperParts(scale: number, bayZ: (i: number) => number): MergePart[] {
  const pad = new THREE.BoxGeometry(0.34, 0.24, 2.6);
  const parts: MergePart[] = [];
  for (const b of [0, 1, 2]) for (const dx of [-1.1, 1.1]) parts.push({ geo: pad, pos: [dx * scale, 0.28, bayZ(b)] });
  return parts;
}

/** Slice5 product-yard bundle bars (18), at the exact yard-local offsets the JSX used. */
export function slice5BundleParts(scale: number, bayZ: (i: number) => number): MergePart[] {
  const bar = new THREE.BoxGeometry(6 * scale, 0.15, 0.15);
  const parts: MergePart[] = [];
  for (let i = 0; i < 18; i++) {
    const bay = Math.floor(i / 9), k = i % 9;
    parts.push({
      geo: bar,
      pos: [-0.85 * scale + (k % 3) * 0.85 * scale, 0.42, bayZ(bay) - 1.1 * scale + Math.floor(k / 3) * 1.1 * scale],
    });
  }
  return parts;
}

/** Merged meshes for one slice's static yard props (gantry + sleepers [+ bundles]). */
export function buildYardProps(
  scale: number,
  bayZ: (i: number) => number,
  opts?: { bundleColor?: string },
): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  if (opts?.bundleColor) {
    const bundles = mergeStatic(slice5BundleParts(scale, bayZ),
      new THREE.MeshStandardMaterial({ color: opts.bundleColor, metalness: 0.55, roughness: 0.52 }), { cast: true });
    if (bundles) out.push(bundles);
  }
  const gantry = mergeStatic(yardGantryParts(scale, bayZ),
    new THREE.MeshStandardMaterial({ color: '#687681', metalness: 0.68, roughness: 0.56 }), { cast: true });
  const sleepers = mergeStatic(yardSleeperParts(scale, bayZ),
    new THREE.MeshStandardMaterial({ color: '#39424e', metalness: 0.55, roughness: 0.5 }));
  if (gantry) out.push(gantry);
  if (sleepers) out.push(sleepers);
  return out;
}

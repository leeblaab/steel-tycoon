// Shared static batcher for fullplant infrastructure components.
// WHY: each infrastructure component (rolling mill, meltshop, scrap prep) painted ~30-56
// individual <mesh> elements that share only a handful of materials. Every mesh costs one
// draw call in the main pass AND one in the shadow pass, which blew the F-09 gate
// (branch 443 draws/frame vs master 184). This helper merges all static boxes/cylinders/
// tori that share a material into ONE BufferGeometry per component+material, so ~50 meshes
// become ~6 draws. Mirrors the proven pattern in drp_support_systems.tsx (mergeGeometries).
//
// RULES: batch only STATIC geometry (never a mesh animated from sim state), never touch
// hero GLB assets, and keep the visual result identical to the pre-batch JSX.
import * as THREE from 'three';

export interface BatchPart {
  geo: THREE.BufferGeometry;
  pos?: [number, number, number];
  rot?: [number, number, number];
}

/** Bake a part's local transform into its geometry and return the transformed clone. */
function bake(part: BatchPart): THREE.BufferGeometry {
  const g = part.geo.clone();
  if (part.rot || part.pos) {
    const m = new THREE.Matrix4();
    m.compose(
      new THREE.Vector3(...(part.pos ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(part.rot ?? [0, 0, 0]))),
      new THREE.Vector3(1, 1, 1),
    );
    g.applyMatrix4(m);
  }
  return g;
}

/**
 * Merge every part that shares a material into one mesh. Returns one primitive-ready mesh
 * per material (cast/receive shadow flags come from the batch spec). All geometries must be
 * non-indexed-compatible for mergeGeometries — box/cylinder/torus/cone/plane all qualify.
 */
export function buildBatches(
  batches: Record<string, { mat: THREE.Material; parts: BatchPart[]; cast?: boolean; receive?: boolean }>,
): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  for (const spec of Object.values(batches)) {
    // Build ONE merged geometry directly: every part writes into shared position/normal
    // arrays, so a material with N parts costs exactly one draw call instead of N.
    const geos = spec.parts.map(bake);
    let total = 0;
    for (const g of geos) total += g.index ? g.index.count : g.attributes.position.count;
    const pos = new Float32Array(total * 3);
    const nor = new Float32Array(total * 3);
    let off = 0;
    for (let gi = 0; gi < geos.length; gi++) {
      // Index-aware copy: indexed primitives (box/cylinder/torus are all indexed) must be
      // expanded through their index buffer or the merge scrambles triangle order.
      const g = geos[gi];
      const pArr = g.attributes.position.array as Float32Array;
      const nArr = g.attributes.normal ? g.attributes.normal.array as Float32Array : null;
      if (g.index) {
        const idx = g.index.array;
        for (let i = 0; i < idx.length; i++) {
          const v = idx[i] * 3, o = (off + i) * 3;
          pos[o] = pArr[v]; pos[o + 1] = pArr[v + 1]; pos[o + 2] = pArr[v + 2];
          if (nArr) { nor[o] = nArr[v]; nor[o + 1] = nArr[v + 1]; nor[o + 2] = nArr[v + 2]; }
        }
        off += idx.length;
      } else {
        const c = g.attributes.position.count;
        pos.set(pArr, off * 3);
        if (nArr) nor.set(nArr, off * 3);
        off += c;
      }
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const mesh = new THREE.Mesh(merged, spec.mat);
    mesh.castShadow = !!spec.cast;
    mesh.receiveShadow = !!spec.receive;
    out.push(mesh);
  }
  return out;
}

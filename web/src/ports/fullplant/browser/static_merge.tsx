// Shared static-merge helper (F-09 draw-call budget).
// WHY: infrastructure components and yard props painted dozens of individual <mesh> that
// share a handful of materials; each mesh costs one main-pass draw AND one shadow-pass
// draw. This merges all STATIC parts that share a material into one BufferGeometry per
// group, so the shapes stay identical but cost one draw each. Mirrors the proven pattern
// in drp_support_systems.tsx (mergeGeometries) and static_batch.ts.
import * as THREE from 'three';

export interface MergePart {
  geo: THREE.BufferGeometry;
  pos?: [number, number, number];
  rot?: [number, number, number];
}

/** Bake a part's local transform into a clone of its geometry. */
function bake(part: MergePart): THREE.BufferGeometry {
  const g = part.geo.clone();
  if (part.pos || part.rot) {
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
 * Merge `parts` into ONE static mesh (material shared). Returns null when there is
 * nothing to merge. Caller owns the returned mesh; source geometries are cloned.
 */
export function mergeStatic(
  parts: MergePart[],
  mat: THREE.Material,
  opts?: { cast?: boolean; receive?: boolean },
): THREE.Mesh | null {
  if (!parts.length) return null;
  const geos = parts.map(bake);
  // Index-aware copy (static_batch.ts pattern): indexed primitives must be expanded
  // through their index buffer or a naive merge scrambles triangle order.
  let total = 0;
  for (const g of geos) total += g.index ? g.index.count : g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  let off = 0;
  for (const g of geos) {
    const pArr = g.attributes.position.array as Float32Array;
    const nArr = g.attributes.normal ? (g.attributes.normal.array as Float32Array) : null;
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
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = !!opts?.cast;
  mesh.receiveShadow = !!opts?.receive;
  return mesh;
}

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * F-09 draw-budget tool: merge every static sub-mesh of a loaded GLB that shares the
 * same material into one BufferGeometry, so each hero costs ~1 draw call per material
 * instead of one per sub-mesh. Animated named nodes (pivot_*, charge_gate, torch_head,
 * ladle/bath/lamp...) are NEVER merged — they keep their own transforms.
 *
 * Safe for our heroes: GLTFLoader gives every node an identity local transform at
 * load time (node TRS is baked into geometry by the exporter), so baking each static
 * child's world matrix into its geometry reproduces the exact silhouette. The merge
 * runs on a fresh clone before any animation code touches transforms, and world
 * matrices are computed explicitly so no stale parent matrix can skew results.
 */

/** True when the object must keep its own transform: the code that owns each hero
 * marks its animated nodes with userData.animated = true before calling the merger. */
function isAnimated(obj: THREE.Object3D): boolean {
  return !!obj.userData?.animated;
}

/**
 * Merge static meshes of `root` in place, grouped by material.
 * Returns the number of draw calls saved (meshes removed). Meshes whose geometry has
 * no 'position' attribute, non-mesh branches and animated nodes are left untouched.
 */
export function mergeStaticMeshesByMaterial(root: THREE.Object3D): number {
  root.updateMatrixWorld(true);
  const identity = new THREE.Matrix4();
  const groups = new Map<THREE.Material | string, THREE.Mesh[]>();

  // Collect static meshes; skip subtrees of animated nodes entirely.
  const visit = (obj: THREE.Object3D) => {
    for (const child of obj.children) {
      if (isAnimated(child)) continue;
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh && !Array.isArray(mesh.material) &&
          mesh.geometry?.attributes?.position && mesh.visible) {
        const key: any = mesh.material;
        const bucket = groups.get(key);
        if (bucket) bucket.push(mesh); else groups.set(key, [mesh]);
        continue; // merged later; do not descend into a merged mesh
      }
      visit(child);
    }
  };
  visit(root);

  let removed = 0;
  for (const [material, meshes] of groups) {
    if (meshes.length < 2) continue;
    const parts: THREE.BufferGeometry[] = [];
    let mergedMat: THREE.Material | null = material;
    for (const mesh of meshes) {
      // Bake the authored transform into the geometry, relative to the merge anchor.
      const anchor = mesh.parent ?? root;
      const rel = new THREE.Matrix4().copy(anchor.matrixWorld).invert().multiply(mesh.matrixWorld);
      if (!rel.equals(identity)) {
        const g = mesh.geometry.clone();
        g.applyMatrix4(rel);
        parts.push(g);
      } else {
        parts.push(mesh.geometry);
      }
    }
    let merged: THREE.BufferGeometry | null = null;
    try {
      merged = mergeGeometries(parts, false);
    } catch (err) {
      console.warn('mergeStaticMeshesByMaterial: merge failed, keeping originals:', err);
    }
    if (!merged) { parts.forEach((p) => p !== meshes[0].geometry && p.dispose()); continue; }
    // Drop quantization-artifact geometry (same guard as the Glb loader).
    const pos = merged.attributes.position;
    if (pos && Math.max(Math.abs(pos.array[0] ?? 0), Math.abs(pos.array[1] ?? 0), Math.abs(pos.array[2] ?? 0)) > 30000) {
      merged.dispose(); parts.forEach((p) => p !== meshes[0].geometry && p.dispose()); continue;
    }
    const keep = meshes[0];
    // Preserve the first mesh's authored local transform as the merge anchor.
    if (keep.geometry !== parts[0]) parts[0].dispose();
    keep.geometry = merged;
    for (let i = 1; i < meshes.length; i++) {
      const m = meshes[i];
      m.removeFromParent();
      removed++;
    }
    // Merge may have consolidated materials if inputs differed slightly — keep first.
    if (mergedMat) keep.material = mergedMat;
  }
  return removed;
}

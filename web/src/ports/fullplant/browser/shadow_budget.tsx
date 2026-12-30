import * as React from 'react';
import * as THREE from 'three';

/**
 * Shadow-budget wrapper (F-09 perf gate, PR #2 follow-up).
 *
 * The branch's infrastructure modules put castShadow on most of their meshes. With a
 * 2048px shadow map that alone roughly doubles the per-frame draw count (175 -> 424),
 * which is what pushed the continuity pass over gate. This wrapper keeps the authored
 * look — silhouettes still cast — while capping how many meshes participate in the
 * shadow pass, oldest-built first inside each group.
 */

/** Max meshes per group that keep castShadow (0 disables all but explicit keeps).
 * Pass 06 note: 6 -> 4. The F-09 gate is 224 draws/frame and one directional light
 * doubles every caster into the shadow pass; measured 92 shadow draws against 184 main.
 */
export const SHADOW_CAST_BUDGET = 4;
/** Max meshes per group that keep receiveShadow. */
export const SHADOW_RECEIVE_BUDGET = 3;

/**
 * Traverse a built subtree and enforce the shadow budget deterministically:
 * meshes are visited in scene-graph order, so hero/primary geometry (authored first)
 * keeps its shadows and decorative repeats lose them. Meshes marked
 * `userData.keepShadow = true` are never downgraded. InstancedMeshes count once.
 */
export function applyShadowBudget(
  root: THREE.Object3D,
  castBudget = SHADOW_CAST_BUDGET,
  receiveBudget = SHADOW_RECEIVE_BUDGET,
): void {
  let casts = 0;
  let receives = 0;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.userData?.keepShadow) return;
    if (mesh.castShadow) {
      if (casts >= castBudget) mesh.castShadow = false;
      else casts += 1;
    }
    if (mesh.receiveShadow) {
      if (receives >= receiveBudget) mesh.receiveShadow = false;
      else receives += 1;
    }
  });
}

/** Max meshes per hero GLB that keep castShadow (area-ranked; see below). */
export const HERO_CAST_BUDGET = 3;

/**
 * F-09 pass 06: cap castShadow inside ONE built asset by world-space FOOTPRINT AREA
 * rather than scene-graph order. finishIndustrialAsset turns every GLB sub-mesh into a
 * shadow caster, so even after the per-material merge each hero still cost ~10 draws in
 * the shadow pass (93 casters plant-wide against a single directional light). The
 * largest meshes of an asset are its silhouette - vessel shell, ship hull, crane mast -
 * and those are exactly the long shadows the visual spec asks for, so keep the N biggest
 * casting and stop the rest. InstancedMeshes count once (their box spans all instances,
 * so an instanced caster is normally kept). The name tie-break keeps the order
 * deterministic across rebuilds. Returns the number of casters dropped.
 */
export function applyHeroShadowBudget(root: THREE.Object3D, budget = HERO_CAST_BUDGET): number {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const casters: Array<{ mesh: THREE.Mesh; area: number }> = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.castShadow || mesh.visible === false) return;
    if (mesh.userData?.keepShadow) return;
    if (!mesh.geometry?.attributes?.position) return;
    box.setFromObject(mesh);
    if (box.isEmpty()) return;
    box.getSize(size);
    casters.push({ mesh, area: 2 * (size.x * size.y + size.y * size.z + size.z * size.x) });
  });
  casters.sort((a, b) => b.area - a.area || String(a.mesh.name).localeCompare(String(b.mesh.name)));
  let dropped = 0;
  for (let i = Math.max(0, budget); i < casters.length; i++) { casters[i].mesh.castShadow = false; dropped += 1; }
  return dropped;
}

/** Wrap a subtree: budget is applied once, after children mount. */
export function ShadowBudget({
  cast = SHADOW_CAST_BUDGET,
  receive = SHADOW_RECEIVE_BUDGET,
  children,
}: {
  cast?: number;
  receive?: number;
  children: React.ReactNode;
}) {
  const ref = React.useRef<THREE.Group>(null);
  React.useEffect(() => {
    if (ref.current) applyShadowBudget(ref.current, cast, receive);
  }, [cast, receive]);
  return <group ref={ref}>{children}</group>;
}

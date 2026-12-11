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

/** Max meshes per group that keep castShadow (0 disables all but explicit keeps). */
export const SHADOW_CAST_BUDGET = 6;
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

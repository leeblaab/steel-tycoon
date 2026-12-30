import * as React from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergeStatic, type MergePart } from './static_merge.tsx';

const STEEL = '#687681';
const GRAPHITE = '#343b42';
const OCHRE = '#d2a13c';
const GAS = '#d9c14a';
const WATER = '#3fa8a0';
const PROCESS = '#9fc6e8';

/** Build one InstancedMesh from local-space geometry + per-instance world matrices. */
function inst(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], shadows = true): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((mx, i) => m.setMatrixAt(i, mx));
  m.instanceMatrix.needsUpdate = true;
  m.castShadow = shadows;
  m.receiveShadow = shadows;
  return m;
}
const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
/** Translation + rotation matrix (Euler XYZ), matching JSX rotation prop semantics. */
const TR = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(1, 1, 1),
  );

/**
 * DRP balance-of-plant dressing for the fullplant overview.
 * The shaft-furnace GLB remains the hero asset; these static process skids make
 * the reforming / gas-cleaning / compression circuit legible around it.
 * Presentation only: no utility capacity or process state is implied.
 * Perf pass 02: repeated parts (feet, guard stanchions, pump motors, exchanger
 * shells/fins) render as InstancedMesh; hardstands merge into one plane draw.
 * Perf pass 06 (F-09): the 17 remaining unique parts are collected per colour family
 * and merged into one mesh each (17 draws -> 7, 7 shadow casters -> 4). Shapes and
 * positions are unchanged; parts that shared a colour but not an exact
 * metalness/roughness now share that family's dominant finish - the same trade
 * glb_merge.ts already makes for the hero assets.
 */
export function DrpSupportSystems() {
  const scene = React.useMemo(() => {
    const items: THREE.Object3D[] = [];
    // Unique parts, bucketed by colour and merged at the end of this memo.
    const unique: Record<'steel' | 'graphite' | 'ochre' | 'gas' | 'process', MergePart[]> = {
      steel: [], graphite: [], ochre: [], gas: [], process: [],
    };

    // Hardstands merged into a single instanced plane (same material).
    items.push(inst(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: '#50575d', roughness: 0.94 }),
      [TR(-12.15, 0.035, -3.45, -Math.PI / 2, 0, 0).scale(new THREE.Vector3(5.6, 5.9, 1)),
       TR(-6.7, 0.035, -5.0, -Math.PI / 2, 0, 0).scale(new THREE.Vector3(8.0, 4.3, 1))],
      false,
    ));

    // Reformer furnace packages (x2): casing, cap, burner disc and legs instanced.
    const reformerMats = [-4.65, -2.85].map((z) => T(-13.0, 0, z));
    {
      const casingG = new THREE.BoxGeometry(2.15, 2.05, 1.35).translate(0, 1.12, 0);
      const capG = new THREE.BoxGeometry(2.25, 0.12, 1.45).translate(0, 2.18, 0);
      const legG = new THREE.BoxGeometry(0.16, 0.9, 0.16);
      const mergedCasing = mergeGeometries([casingG, capG]); // 1 draw instead of 2 per package
      items.push(inst(mergedCasing,
        new THREE.MeshStandardMaterial({ color: GRAPHITE, metalness: 0.55, roughness: 0.65 }),
        reformerMats));
      items.push(inst(
        new THREE.CylinderGeometry(0.34, 0.34, 0.08, 12),
        new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.52, roughness: 0.55 }),
        reformerMats.map((m) => m.clone().multiply(T(1.09, 1.12, 0))),
      ));
      items.push(inst(legG,
        new THREE.MeshStandardMaterial({ color: GRAPHITE, metalness: 0.62, roughness: 0.55 }),
        reformerMats.flatMap((m) => [m.clone().multiply(T(-0.72, 0.48, 0)), m.clone().multiply(T(0.72, 0.48, 0))]),
      ));
    }

    // Gas-cleaning cyclone / scrubber (unique vessel). The old group origin is baked
    // into the part positions so the silhouette is identical.
    const scrubX = -10.0, scrubZ = -4.6;
    unique.steel.push(
      { geo: new THREE.CylinderGeometry(0.72, 0.72, 2.55, 16), pos: [scrubX, 1.75, scrubZ] },
      { geo: new THREE.CylinderGeometry(0.16, 0.2, 0.75, 10), pos: [scrubX, 3.48, scrubZ] },
    );
    unique.graphite.push({ geo: new THREE.CylinderGeometry(0.32, 0.72, 1.0, 16), pos: [scrubX, 0.48, scrubZ] });
    unique.ochre.push({ geo: new THREE.TorusGeometry(0.7, 0.075, 8, 24), pos: [scrubX, 3.08, scrubZ] });
    unique.process.push({ geo: new THREE.CylinderGeometry(0.12, 0.12, 0.7, 10), pos: [scrubX + 0.74, 2.15, scrubZ] });

    // Reformer exhaust stack + transition duct (unique).
    unique.steel.push({ geo: new THREE.CylinderGeometry(0.27, 0.34, 5.9, 12), pos: [-13.15, 3.35, -1.1] });
    unique.ochre.push({ geo: new THREE.TorusGeometry(0.31, 0.07, 8, 16), pos: [-13.15, 6.35, -1.1] });
    unique.graphite.push({ geo: new THREE.BoxGeometry(0.9, 0.5, 0.9), pos: [-13.15, 0.48, -1.1] });

    // Compressor / pump skid: deck joins the graphite merge, the guard keeps its own
    // darker steel finish; motors and chocks stay instanced.
    const skidX = -5.1, skidZ = -4.25;
    unique.graphite.push({ geo: new THREE.BoxGeometry(3.0, 0.3, 1.65), pos: [skidX, 0.18, skidZ] });
    const guard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.82, 0.48), new THREE.MeshStandardMaterial({ color: '#53616b', metalness: 0.68, roughness: 0.5 }));
    guard.position.set(skidX, 0.72, skidZ - 0.58); guard.castShadow = true; items.push(guard);
    const skidM = new THREE.Matrix4().makeTranslation(-5.1, 0, -4.25);
    items.push(inst(
      new THREE.CylinderGeometry(0.42, 0.42, 0.9, 14),
      new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.72, roughness: 0.42 }),
      [-0.85, 0.65].map((x) => skidM.clone().multiply(T(x, 0.72, 0))),
    ));
    items.push(inst(
      new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.6, roughness: 0.45 }),
      [-0.85, 0.65].map((x) => skidM.clone().multiply(T(x, 1.2, 0))),
    ));
    items.push(inst(
      new THREE.BoxGeometry(0.12, 0.62, 0.12),
      new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.4, roughness: 0.68 }),
      [-1.2, 1.2].map((x) => skidM.clone().multiply(T(x, 0.48, 0.68))),
    ));

    // Heat-recovery exchanger bank: 3 shells + 15 fins instanced; header unique.
    const hxM = new THREE.Matrix4().makeTranslation(-8.0, 0, -5.75);
    items.push(inst(
      new THREE.CylinderGeometry(0.34, 0.34, 1.75, 12),
      new THREE.MeshStandardMaterial({ color: '#77858f', metalness: 0.68, roughness: 0.48 }),
      [0, 0.85, 1.7].map((x) => hxM.clone().multiply(T(x, 1.0, 0))),
    ));
    items.push(inst(
      new THREE.TorusGeometry(0.35, 0.035, 6, 16),
      new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.72, roughness: 0.42 }),
      [0, 0.85, 1.7].flatMap((x) => [-0.58, -0.25, 0.08, 0.41, 0.72].map((y) => hxM.clone().multiply(T(x, 1.0 + y, 0)))),
    ));
    // Heat-exchanger header: same gas-yellow finish as the two gas pipes.
    unique.gas.push({ geo: new THREE.BoxGeometry(2.5, 0.16, 0.16), pos: [-7.15, 2.0, -5.75] });

    // Pipework ties the support island back to the shaft and to its own skids.
    const pipeSpecs: Array<{ points: [number, number, number][]; radius: number; color: string }> = [
      { points: [[-13.1, 2.6, -0.2], [-11.9, 3.1, -0.2], [-10.1, 3.1, -0.2], [-9.0, 3.5, -0.2]], radius: 0.105, color: GAS },
      { points: [[-13.1, 1.75, -3.6], [-12.0, 2.35, -3.6], [-10.4, 2.35, -3.6], [-9.1, 3.0, -1.8]], radius: 0.085, color: PROCESS },
      { points: [[-4.8, 1.25, -3.7], [-4.1, 1.9, -3.7], [-3.0, 1.9, -2.5], [-2.4, 1.9, -1.4]], radius: 0.075, color: WATER },
      { points: [[-12.8, 3.45, -4.8], [-11.3, 3.8, -4.8], [-9.6, 3.8, -4.0], [-8.9, 3.7, -2.5]], radius: 0.065, color: GAS },
    ];
    // Gas and product runs merge into their colour families; the single water run
    // keeps its own material (merging across colours would repaint it).
    for (const spec of pipeSpecs) {
      const curve = new THREE.CatmullRomCurve3(spec.points.map((p) => new THREE.Vector3(...p)));
      const part: MergePart = { geo: new THREE.TubeGeometry(curve, 24, spec.radius, 7, false) };
      if (spec.color === GAS) unique.gas.push(part);
      else if (spec.color === PROCESS) unique.process.push(part);
      else {
        const m = new THREE.Mesh(part.geo, new THREE.MeshStandardMaterial({ color: spec.color, metalness: 0.58, roughness: 0.48 }));
        m.castShadow = true; items.push(m);
      }
    }

    // Service walkway + guardrails: deck and top rail join the merges; stanchions instanced.
    unique.graphite.push({ geo: new THREE.BoxGeometry(7.9, 0.16, 0.62), pos: [-9.0, 0.72, -6.55] });
    unique.ochre.push({ geo: new THREE.BoxGeometry(7.9, 0.09, 0.09), pos: [-9.0, 1.78, -6.55] });
    const postXs = [-12.75, -11.0, -9.25, -7.5, -5.25];
    items.push(inst(
      new THREE.BoxGeometry(0.09, 1.1, 0.09),
      new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.48, roughness: 0.6 }),
      postXs.map((x) => T(x, 1.25, -6.55)),
    ));
    items.push(inst(
      new THREE.BoxGeometry(0.09, 0.09, 0.09),
      new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.48, roughness: 0.6 }),
      postXs.map((x) => T(x, 1.78, -6.55)),
    ));

    // One merged mesh per colour family (finish = the dominant part of that family).
    const mergeFamily = (color: string, metalness: number, roughness: number, parts: MergePart[], cast: boolean) => {
      const mesh = mergeStatic(parts, new THREE.MeshStandardMaterial({ color, metalness, roughness }), { cast });
      if (mesh) items.push(mesh);
    };
    mergeFamily(STEEL, 0.62, 0.5, unique.steel, true); // scrubber shell + stacks
    mergeFamily(GRAPHITE, 0.58, 0.68, unique.graphite, true); // hopper, skid deck, walkway deck
    mergeFamily(OCHRE, 0.55, 0.5, unique.ochre, false); // bands + top rail: never cast
    mergeFamily(GAS, 0.58, 0.48, unique.gas, true); // gas pipes + HX header
    mergeFamily(PROCESS, 0.58, 0.48, unique.process, true); // product pipe + scrubber outlet

    return items;
  }, []);

  return <group>{scene.map((o, i) => <primitive key={i} object={o} />)}</group>;
}

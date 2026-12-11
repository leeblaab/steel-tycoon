import * as React from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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
 */
export function DrpSupportSystems() {
  const scene = React.useMemo(() => {
    const items: THREE.Object3D[] = [];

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

    // Gas-cleaning cyclone / scrubber (unique vessel — stays individual).
    const scrub = new THREE.Group();
    scrub.position.set(-10.0, 0, -4.6);
    {
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.55, 16), new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.62, roughness: 0.5 }));
      shell.position.set(0, 1.75, 0); shell.castShadow = true; scrub.add(shell);
      const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.72, 1.0, 16), new THREE.MeshStandardMaterial({ color: GRAPHITE, metalness: 0.52, roughness: 0.64 }));
      hopper.position.set(0, 0.48, 0); hopper.castShadow = true; scrub.add(hopper);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.075, 8, 24), new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.55, roughness: 0.5 }));
      band.position.set(0, 3.08, 0); scrub.add(band);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.75, 10), new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.65, roughness: 0.48 }));
      stack.position.set(0, 3.48, 0); scrub.add(stack);
      const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 10), new THREE.MeshStandardMaterial({ color: PROCESS, metalness: 0.58, roughness: 0.45 }));
      outlet.position.set(0.74, 2.15, 0); scrub.add(outlet);
    }
    items.push(scrub);

    // Reformer exhaust stack + transition duct (unique).
    {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.34, 5.9, 12), new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.58, roughness: 0.56 }));
      stack.position.set(-13.15, 3.35, -1.1); stack.castShadow = true; items.push(stack);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.07, 8, 16), new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.52, roughness: 0.55 }));
      band.position.set(-13.15, 6.35, -1.1); items.push(band);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), new THREE.MeshStandardMaterial({ color: GRAPHITE, metalness: 0.45, roughness: 0.72 }));
      base.position.set(-13.15, 0.48, -1.1); items.push(base);
    }

    // Compressor / pump skid: skid deck + guard unique; motors and chocks instanced.
    const skid = new THREE.Group();
    skid.position.set(-5.1, 0, -4.25);
    {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.3, 1.65), new THREE.MeshStandardMaterial({ color: GRAPHITE, metalness: 0.58, roughness: 0.68 }));
      deck.position.set(0, 0.18, 0); skid.add(deck);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.82, 0.48), new THREE.MeshStandardMaterial({ color: '#53616b', metalness: 0.68, roughness: 0.5 }));
      guard.position.set(0.0, 0.72, -0.58); guard.castShadow = true; skid.add(guard);
    }
    items.push(skid);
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
    {
      const header = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 0.16), new THREE.MeshStandardMaterial({ color: GAS, metalness: 0.58, roughness: 0.48 }));
      header.position.set(-7.15, 2.0, -5.75); items.push(header);
    }

    // Pipework ties the support island back to the shaft and to its own skids.
    const pipeSpecs: Array<{ points: [number, number, number][]; radius: number; color: string }> = [
      { points: [[-13.1, 2.6, -0.2], [-11.9, 3.1, -0.2], [-10.1, 3.1, -0.2], [-9.0, 3.5, -0.2]], radius: 0.105, color: GAS },
      { points: [[-13.1, 1.75, -3.6], [-12.0, 2.35, -3.6], [-10.4, 2.35, -3.6], [-9.1, 3.0, -1.8]], radius: 0.085, color: PROCESS },
      { points: [[-4.8, 1.25, -3.7], [-4.1, 1.9, -3.7], [-3.0, 1.9, -2.5], [-2.4, 1.9, -1.4]], radius: 0.075, color: WATER },
      { points: [[-12.8, 3.45, -4.8], [-11.3, 3.8, -4.8], [-9.6, 3.8, -4.0], [-8.9, 3.7, -2.5]], radius: 0.065, color: GAS },
    ];
    for (const spec of pipeSpecs) {
      const curve = new THREE.CatmullRomCurve3(spec.points.map((p) => new THREE.Vector3(...p)));
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, spec.radius, 7, false), new THREE.MeshStandardMaterial({ color: spec.color, metalness: 0.58, roughness: 0.48 }));
      m.castShadow = true; items.push(m);
    }

    // Service walkway + guardrails: deck and top rail unique; stanchions instanced.
    {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.16, 0.62), new THREE.MeshStandardMaterial({ color: GRAPHITE, metalness: 0.62, roughness: 0.58 }));
      deck.position.set(-9.0, 0.72, -6.55); items.push(deck);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.48, roughness: 0.6 }));
      rail.position.set(-9.0, 1.78, -6.55); items.push(rail);
    }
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

    return items;
  }, []);

  return <group>{scene.map((o, i) => <primitive key={i} object={o} />)}</group>;
}

import * as React from 'react';
import * as THREE from 'three';
import { buildBatches } from './static_batch';

const STEEL = '#687681';
const DARK = '#343b42';
const OCHRE = '#d2a13c';
const WATER = '#3fa8a0';
const HOT = '#d98040';

function RollerRunout() {
  const rollers = React.useMemo(() => {
    const mesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.105, 0.105, 1.15, 10),
      new THREE.MeshStandardMaterial({ color: '#84919b', metalness: 0.72, roughness: 0.42 }),
      12,
    );
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    const scale = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < 12; i++) {
      position.set(7.75 + i * 0.18, 0.72, 0);
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }, []);

  const billets = React.useMemo(() => {
    const mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.9, 0.13, 0.13),
      new THREE.MeshStandardMaterial({ color: HOT, metalness: 0.5, roughness: 0.5, emissive: HOT, emissiveIntensity: 0.12 }),
      3,
    );
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < 3; i++) {
      matrix.makeTranslation(8.35 + i * 0.2, 0.91 + i * 0.015, (i - 1) * 0.28);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    return mesh;
  }, []);

  // WHY: the runout's static pipework and rails were ~14 individual meshes (2 draws each
  // with shadows). Same JSX shapes, merged per material into one draw each. The two
  // InstancedMeshes stay as-is.
  const batched = React.useMemo(() => buildBatches({
    hardstand: {
      mat: new THREE.MeshStandardMaterial({ color: '#50575d', roughness: 0.94 }),
      parts: [{ geo: new THREE.PlaneGeometry(4.4, 3.4), pos: [8.85, 0.025, 0], rot: [-Math.PI / 2, 0, 0] }],
      receive: true,
    },
    dark: {
      mat: new THREE.MeshStandardMaterial({ color: DARK, metalness: 0.62, roughness: 0.62 }),
      parts: [{ geo: new THREE.BoxGeometry(4.2, 0.16, 1.55), pos: [8.85, 0.53, 0] }],
      cast: true,
    },
    steel: {
      mat: new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.64, roughness: 0.5 }),
      parts: [-0.67, 0.67].map((z) => ({ geo: new THREE.BoxGeometry(4.15, 0.18, 0.1), pos: [8.85, 0.92, z] })),
    },
    water: {
      mat: new THREE.MeshStandardMaterial({ color: WATER, metalness: 0.62, roughness: 0.44 }),
      parts: [
        { geo: new THREE.BoxGeometry(3.7, 0.12, 0.12), pos: [8.75, 2.05, 0] },
        ...Array.from({ length: 7 }, (_, i) => [
          { geo: new THREE.CylinderGeometry(0.045, 0.045, 0.85, 8), pos: [7.25 + i * 0.5, 1.55, 0] },
          { geo: new THREE.ConeGeometry(0.12, 0.22, 8), pos: [7.25 + i * 0.5, 1.1, 0] },
        ]).flat(),
      ].flat(),
    },
  }), []);

  return (
    <group>
      {/* Extension of the caster's authored roller table toward the billet-yard handoff. */}
      {batched.map((mesh, i) => <primitive key={i} object={mesh} />)}
      <primitive object={rollers} />
      <primitive object={billets} />
    </group>
  );
}

function LadleTransferCars() {
  // WHY: cars + rails were ~40 meshes; merged per material, one draw each. Visuals identical.
  const batched = React.useMemo(() => buildBatches({
    carDeck: {
      mat: new THREE.MeshStandardMaterial({ color: DARK, metalness: 0.62, roughness: 0.56 }),
      parts: [-4.1, 0.8].map((x) => ({ geo: new THREE.BoxGeometry(2.15, 0.48, 1.45), pos: [x, 0.42, 3.15] })),
      cast: true,
    },
    carWheels: {
      mat: new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.72, roughness: 0.4 }),
      parts: [-4.1, 0.8].flatMap((x) => [-0.72, 0.72].map((z) => (
        { geo: new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12), pos: [x, 0.14, 3.15 + z], rot: [Math.PI / 2, 0, 0] }
      ))),
    },
    ladleShell: {
      mat: new THREE.MeshStandardMaterial({ color: '#4b555e', metalness: 0.5, roughness: 0.68 }),
      parts: [-4.1, 0.8].map((x) => ({ geo: new THREE.CylinderGeometry(0.48, 0.38, 0.95, 12), pos: [x, 1.12, 3.15] })),
      cast: true,
    },
    ladleRim: {
      mat: new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.52, roughness: 0.55 }),
      parts: [-4.1, 0.8].map((x) => ({ geo: new THREE.TorusGeometry(0.43, 0.07, 8, 20), pos: [x, 1.62, 3.15] })),
    },
    carBase: {
      mat: new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.36, roughness: 0.68 }),
      parts: [-4.1, 0.8].map((x) => ({ geo: new THREE.BoxGeometry(2.5, 0.08, 1.8), pos: [x, 0.05, 3.15] })),
    },
    rails: {
      mat: new THREE.MeshStandardMaterial({ color: '#39434b', metalness: 0.74, roughness: 0.4 }),
      parts: [-0.72, 0.72].map((z) => ({ geo: new THREE.BoxGeometry(14.2, 0.16, 0.16), pos: [-1.5, 0.12, 3.15 + z] })),
      cast: true,
    },
    sleepers: {
      mat: new THREE.MeshStandardMaterial({ color: '#59636c', metalness: 0.52, roughness: 0.72 }),
      parts: [-0.72, 0.72].flatMap((z) => Array.from({ length: 15 }, (_, i) => (
        { geo: new THREE.BoxGeometry(0.32, 0.08, 0.34), pos: [-8.2 + i * 0.95, 0.045, 3.15 + z] }
      ))),
    },
  }), []);

  return (
    <group>
      {batched.map((mesh, i) => <primitive key={i} object={mesh} />)}
      {/* Two continuous rails keep the transfer route visually legible. */}
    </group>
  );
}

function MeltshopCraneBay() {
  // WHY: columns, runway beams and the static bridge crane were ~16 meshes; merged per material.
  const batched = React.useMemo(() => buildBatches({
    columns: {
      mat: new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.68, roughness: 0.5 }),
      parts: [-7.4, 7.4].flatMap((x) => [-4.4, 4.4].map((z) => (
        { geo: new THREE.BoxGeometry(0.34, 6.7, 0.34), pos: [x, 3.35, z] }
      ))),
      cast: true,
    },
    columnCaps: {
      mat: new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.4, roughness: 0.62 }),
      parts: [-7.4, 7.4].flatMap((x) => [-4.4, 4.4].map((z) => (
        { geo: new THREE.BoxGeometry(0.72, 0.16, 0.72), pos: [x, 6.75, z] }
      ))),
    },
    runwayBeams: {
      mat: new THREE.MeshStandardMaterial({ color: DARK, metalness: 0.72, roughness: 0.46 }),
      parts: [-4.4, 4.4].map((z) => ({ geo: new THREE.BoxGeometry(15.0, 0.34, 0.38), pos: [0, 6.7, z] })),
      cast: true,
    },
    craneGirder: {
      mat: new THREE.MeshStandardMaterial({ color: OCHRE, metalness: 0.55, roughness: 0.48 }),
      parts: [
        { geo: new THREE.BoxGeometry(0.48, 0.34, 9.0), pos: [1.2, 7.15, 0] },
        { geo: new THREE.TorusGeometry(0.28, 0.07, 8, 16), pos: [1.2, 4.78, 0] },
      ],
      cast: true,
    },
    craneTrolley: {
      mat: new THREE.MeshStandardMaterial({ color: '#4b555e', metalness: 0.62, roughness: 0.5 }),
      parts: [{ geo: new THREE.BoxGeometry(0.9, 1.45, 0.75), pos: [1.2, 6.25, 0] }],
    },
    craneHookBar: {
      mat: new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.7, roughness: 0.4 }),
      parts: [{ geo: new THREE.CylinderGeometry(0.055, 0.055, 1.1, 8), pos: [1.2, 5.35, 0] }],
    },
  }), []);

  return (
    <group>
      {/* High-bay columns and longitudinal runway beams frame the EAF / LRF / caster aisle. */}
      {batched.map((mesh, i) => <primitive key={i} object={mesh} />)}
      {/* Static bridge crane at the ladle-transfer bay; no fabricated travel animation. */}
    </group>
  );
}

/**
 * Static meltshop support infrastructure around the existing EAF / LRF / CCM hero assets.
 * All geometry is presentation-only; the EAF and caster continue to animate from live sim
 * state through their existing components. Every static element is batched per material
 * (F-09 draw-call budget) — the JSX meshes this replaces were visually identical.
 */
export function MeltshopInfrastructure() {
  const batched = React.useMemo(() => buildBatches({
    hardstand: {
      mat: new THREE.MeshStandardMaterial({ color: '#50575d', roughness: 0.94, metalness: 0.04 }),
      parts: [{ geo: new THREE.PlaneGeometry(19.4, 10.2), pos: [-0.2, 0.018, 0], rot: [-Math.PI / 2, 0, 0] }],
      receive: true,
    },
    // Safety lines define the hot-metal transfer exclusion aisle.
    safetyLines: {
      mat: new THREE.MeshBasicMaterial({ color: OCHRE }),
      parts: [-4.8, 4.8].map((z) => ({ geo: new THREE.PlaneGeometry(18.8, 0.1), pos: [-0.2, 0.04, z], rot: [-Math.PI / 2, 0, 0] })),
    },
  }), []);

  return (
    <group>
      {/* One continuous hardstand under the meltshop and its ladle-transfer aisle. */}
      {batched.map((mesh, i) => <primitive key={i} object={mesh} />)}
      <MeltshopCraneBay />
      <LadleTransferCars />
      <RollerRunout />
    </group>
  );
}

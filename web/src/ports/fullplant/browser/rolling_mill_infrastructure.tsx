import * as React from 'react';
import * as THREE from 'three';
import { buildBatches } from './static_batch.ts';

const STEEL = '#687681';
const GRAPHITE = '#343b42';
const OCHRE = '#d2a13c';
const REBAR = '#5b7c99';

const std = (color: string, metalness: number, roughness: number) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });

// Merged static batch for the shear / cut-to-length station and bundle tying bay — a 1:1
// transcription of the JSX this replaces (same positions, sizes, materials, cast flags).
function BundlingStatic() {
  const meshes = React.useMemo(() => buildBatches({
    pad: {
      mat: std('#50575d', 0, 0.94),
      parts: [{ geo: new THREE.PlaneGeometry(2.5, 3.5), pos: [6.05, 0.04, -2.55], rot: [-Math.PI / 2, 0, 0] }],
    },
    shearBody: {
      mat: std(GRAPHITE, 0.64, 0.52), cast: true,
      parts: [{ geo: new THREE.BoxGeometry(0.22, 1.8, 2.9), pos: [5.15, 1.15, -2.55] }],
    },
    ochre: {
      mat: std(OCHRE, 0.55, 0.46), cast: true,
      parts: [
        { geo: new THREE.BoxGeometry(0.85, 0.2, 3.1), pos: [5.15, 2.1, -2.55] },   // shear head beam
        { geo: new THREE.BoxGeometry(0.2, 0.18, 2.55), pos: [7.05, 2.92, -2.55] }, // portal top beam
        { geo: new THREE.BoxGeometry(0.035, 0.25, 0.32), pos: [6.52, 0.67, -3.15] }, // bundle straps (9)
        { geo: new THREE.BoxGeometry(0.035, 0.25, 0.32), pos: [7.0, 0.67, -3.15] },
        { geo: new THREE.BoxGeometry(0.035, 0.25, 0.32), pos: [7.48, 0.67, -3.15] },
        { geo: new THREE.BoxGeometry(0.035, 0.25, 0.32), pos: [6.52, 0.67, -2.57] },
        { geo: new THREE.BoxGeometry(0.035, 0.25, 0.32), pos: [7.0, 0.67, -2.57] },
        { geo: new THREE.BoxGeometry(0.035, 0.25, 0.32), pos: [7.48, 0.67, -2.57] },
        { geo: new THREE.BoxGeometry(0.035, 0.25, 0.32), pos: [6.52, 0.67, -1.99] },
        { geo: new THREE.BoxGeometry(0.035, 0.25, 0.32), pos: [7.0, 0.67, -1.99] },
        { geo: new THREE.BoxGeometry(0.035, 0.25, 0.32), pos: [7.48, 0.67, -1.99] },
      ],
    },
    shearTable: {
      mat: std('#9aa4ab', 0.76, 0.38),
      parts: [{ geo: new THREE.BoxGeometry(0.42, 0.18, 2.8), pos: [5.15, 0.72, -2.55] }],
    },
    portalUprights: {
      mat: std(STEEL, 0.68, 0.48), cast: true,
      parts: [
        { geo: new THREE.BoxGeometry(0.16, 2.9, 0.16), pos: [7.05, 1.45, -3.72] },
        { geo: new THREE.BoxGeometry(0.16, 2.9, 0.16), pos: [7.05, 1.45, -1.38] },
      ],
    },
    hoops: {
      mat: std('#aab3ba', 0.72, 0.42),
      parts: [
        { geo: new THREE.TorusGeometry(0.36, 0.035, 6, 18), pos: [6.55, 0.8, -2.55], rot: [0, Math.PI / 2, 0] },
        { geo: new THREE.TorusGeometry(0.36, 0.035, 6, 18), pos: [7.05, 0.8, -2.55], rot: [0, Math.PI / 2, 0] },
        { geo: new THREE.TorusGeometry(0.36, 0.035, 6, 18), pos: [7.55, 0.8, -2.55], rot: [0, Math.PI / 2, 0] },
      ],
    },
    bundles: {
      mat: std(REBAR, 0.68, 0.46), cast: true,
      parts: [
        { geo: new THREE.BoxGeometry(1.65, 0.22, 0.28), pos: [7.0, 0.55, -3.15] },
        { geo: new THREE.BoxGeometry(1.65, 0.22, 0.28), pos: [7.0, 0.55, -2.57] },
        { geo: new THREE.BoxGeometry(1.65, 0.22, 0.28), pos: [7.0, 0.55, -1.99] },
      ],
    },
  }), []);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
}

function CoolingBedStatic() {
  const meshes = React.useMemo(() => buildBatches({
    pads: { // cooling-bed foundation (shear pad moved into BundlingStatic)
      mat: std('#50575d', 0, 0.94), receive: true,
      parts: [{ geo: new THREE.PlaneGeometry(5.25, 3.5), pos: [3.25, 0.035, -2.55], rot: [-Math.PI / 2, 0, 0] }],
    },
    graphite: {
      mat: std(GRAPHITE, 0.62, 0.6), cast: true,
      parts: [{ geo: new THREE.BoxGeometry(4.65, 0.2, 2.75), pos: [3.25, 0.54, -2.55] }], // bed deck
    },
    frameGrey: {
      mat: std('#48535d', 0.62, 0.62),
      parts: [
        { geo: new THREE.BoxGeometry(4.7, 0.18, 0.16), pos: [3.25, 0.28, -3.47] }, // walking-beam frames
        { geo: new THREE.BoxGeometry(4.7, 0.18, 0.16), pos: [3.25, 0.28, -1.63] },
      ],
    },
    midGrey: {
      mat: std('#59646e', 0.55, 0.68), cast: true,
      parts: [
        { geo: new THREE.BoxGeometry(4.5, 0.12, 0.12), pos: [3.25, 0.48, -3.5] },  // bed stringers
        { geo: new THREE.BoxGeometry(4.5, 0.12, 0.12), pos: [3.25, 0.48, -2.55] },
        { geo: new THREE.BoxGeometry(4.5, 0.12, 0.12), pos: [3.25, 0.48, -1.6] },
      ],
    },
    bedRails: {
      mat: std(STEEL, 0.67, 0.49), cast: true,
      parts: [
        { geo: new THREE.BoxGeometry(4.75, 0.16, 0.12), pos: [3.25, 0.98, -3.67] },
        { geo: new THREE.BoxGeometry(4.75, 0.16, 0.12), pos: [3.25, 0.98, -1.43] },
      ],
    },
    billetCues: {
      mat: std(REBAR, 0.67, 0.46), cast: true,
      parts: [
        { geo: new THREE.BoxGeometry(2.2, 0.1, 0.1), pos: [2.35, 1.04, -3.23] },
        { geo: new THREE.BoxGeometry(2.2, 0.1, 0.1), pos: [2.73, 1.055, -2.89] },
        { geo: new THREE.BoxGeometry(2.2, 0.1, 0.1), pos: [3.11, 1.07, -2.55] },
      ],
    },
  }), []);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
}

function CoolingBed() {
  const rollers = React.useMemo(() => {
    const count = 14;
    const mesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.12, 0.12, 2.45, 10),
      new THREE.MeshStandardMaterial({ color: '#89949c', metalness: 0.72, roughness: 0.42 }),
      count,
    );
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    const scale = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < count; i++) {
      position.set(1.25 + i * 0.31, 0.88, -2.55);
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }, []);

  return (
    <group>
      <CoolingBedStatic />
      <primitive object={rollers} />
    </group>
  );
}

function BundlingAndShearBay() {
  return (
    <group>
      {/* Perf refactor (F-09 gate): the shear/bundling meshes below are merged into one
          batch per material — a 1:1 transcription of the previous JSX markup. */}
      <BundlingStatic />
    </group>
  );
}

function MillHallStatic() {
  const meshes = React.useMemo(() => buildBatches({
    columns: {
      mat: std(STEEL, 0.68, 0.5), cast: true,
      parts: [
        { geo: new THREE.BoxGeometry(0.28, 6.7, 0.28), pos: [-5.8, 3.35, -3.35] },
        { geo: new THREE.BoxGeometry(0.28, 6.7, 0.28), pos: [-5.8, 3.35, 3.35] },
        { geo: new THREE.BoxGeometry(0.28, 6.7, 0.28), pos: [1.1, 3.35, -3.35] },
        { geo: new THREE.BoxGeometry(0.28, 6.7, 0.28), pos: [1.1, 3.35, 3.35] },
      ],
    },
    columnCaps: {
      mat: std(OCHRE, 0.42, 0.6),
      parts: [
        { geo: new THREE.BoxGeometry(0.58, 0.14, 0.58), pos: [-5.8, 6.78, -3.35] },
        { geo: new THREE.BoxGeometry(0.58, 0.14, 0.58), pos: [-5.8, 6.78, 3.35] },
        { geo: new THREE.BoxGeometry(0.58, 0.14, 0.58), pos: [1.1, 6.78, -3.35] },
        { geo: new THREE.BoxGeometry(0.58, 0.14, 0.58), pos: [1.1, 6.78, 3.35] },
      ],
    },
    runways: {
      mat: std(GRAPHITE, 0.72, 0.46), cast: true,
      parts: [
        { geo: new THREE.BoxGeometry(7.0, 0.32, 0.34), pos: [-2.35, 6.55, -3.35] },
        { geo: new THREE.BoxGeometry(7.0, 0.32, 0.34), pos: [-2.35, 6.55, 3.35] },
      ],
    },
    purlins: {
      mat: std('#53616b', 0.66, 0.5),
      parts: [
        { geo: new THREE.BoxGeometry(0.16, 0.14, 6.55), pos: [-4.4, 6.82, 0] },
        { geo: new THREE.BoxGeometry(0.16, 0.14, 6.55), pos: [-2.2, 6.82, 0] },
        { geo: new THREE.BoxGeometry(0.16, 0.14, 6.55), pos: [0, 6.82, 0] },
      ],
    },
    craneBridge: {
      mat: std(OCHRE, 0.56, 0.48), cast: true,
      parts: [{ geo: new THREE.BoxGeometry(0.42, 0.32, 6.5), pos: [-1.1, 5.85, 0] }],
    },
    craneCab: {
      mat: std('#4b555e', 0.62, 0.5),
      parts: [{ geo: new THREE.BoxGeometry(0.7, 1.05, 0.58), pos: [-1.1, 5.15, 0] }],
    },
    craneRope: {
      mat: std(STEEL, 0.7, 0.42),
      parts: [{ geo: new THREE.CylinderGeometry(0.055, 0.055, 0.85, 8), pos: [-1.1, 4.48, 0] }],
    },
    craneHook: {
      mat: std(OCHRE, 0.55, 0.5),
      parts: [{ geo: new THREE.TorusGeometry(0.24, 0.06, 8, 16), pos: [-1.1, 4.04, 0] }],
    },
  }), []);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
}

function DispatchStatic() {
  const meshes = React.useMemo(() => buildBatches({
    road: {
      mat: std('#343d46', 0, 0.92), receive: true,
      parts: [{ geo: new THREE.PlaneGeometry(7.2, 3.1), pos: [9.1, 0.025, -5.0], rot: [-Math.PI / 2, 0, 0] }],
    },
    roadLines: {
      mat: new THREE.MeshBasicMaterial({ color: OCHRE }),
      parts: [
        { geo: new THREE.PlaneGeometry(7.0, 0.09), pos: [9.1, 0.04, -6.15], rot: [-Math.PI / 2, 0, 0] },
        { geo: new THREE.PlaneGeometry(7.0, 0.09), pos: [9.1, 0.04, -3.85], rot: [-Math.PI / 2, 0, 0] },
      ],
    },
    weighbridgeDeck: {
      mat: std('#59646e', 0.52, 0.78), cast: true,
      parts: [{ geo: new THREE.BoxGeometry(1.9, 0.2, 2.25), pos: [7.45, 0.14, -5.0] }],
    },
    kerbs: {
      mat: std(OCHRE, 0.42, 0.62),
      parts: [
        { geo: new THREE.BoxGeometry(2.0, 0.12, 0.12), pos: [7.45, 0.28, -6.0] },
        { geo: new THREE.BoxGeometry(2.0, 0.12, 0.12), pos: [7.45, 0.28, -4.0] },
      ],
    },
  }), []);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
}

function MillHallAndCrane() {
  // Perf refactor (F-09 gate): hall frame and crane meshes merged per material.
  return <MillHallStatic />;
}

function DispatchRoadAndWeighbridge() {
  // Perf refactor (F-09 gate): road, weighbridge and kerb meshes merged per material.
  return <DispatchStatic />;
}

/**
 * Rolling-mill support systems for the fullplant overview.
 * The mill GLB and its live simulation-driven charge-gate / furnace glow remain untouched.
 * New geometry is static presentation only; no new process state or inventory is implied.
 */
export function RollingMillInfrastructure() {
  return (
    <group>
      <mesh position={[-2.1, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[15.8, 13.2]} />
        <meshStandardMaterial color="#50575d" roughness={0.94} />
      </mesh>
      <MillHallAndCrane />
      <CoolingBed />
      <BundlingAndShearBay />
      <DispatchRoadAndWeighbridge />
    </group>
  );
}

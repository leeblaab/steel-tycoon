import * as React from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const ASSETS = import.meta.glob('../../slice2/browser/assets/*.glb', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function useEquipmentModel(file: string) {
  const [model, setModel] = React.useState<THREE.Group | null>(null);
  React.useEffect(() => {
    const url = ASSETS[`../../slice2/browser/assets/${file}`];
    if (!url) {
      console.error(`Missing scrap-preparation asset: ${file}`);
      return;
    }
    let alive = true;
    const loader = new GLTFLoader();
    loader.load(url, (gltf) => {
      if (alive) setModel(gltf.scene);
    }, undefined, (error) => console.error(`Equipment model failed to load (${file}):`, error));
    return () => { alive = false; };
  }, [file]);
  return model;
}

/**
 * Fit the source GLBs to a real-world footprint and seat them on grade.
 * Some generated assets contain a broad, flat ground plate below the actual machine;
 * ignore that plate when finding the machine's foot plane, matching the proven Slice 2
 * fitting method rather than relying on Box3.min.y (which buries these models).
 */
function fitEquipment(source: THREE.Group, target: number, axis: 'x' | 'z') {
  const root = source.clone(true);
  const initial = new THREE.Box3().setFromObject(root);
  const dimensions = new THREE.Vector3();
  initial.getSize(dimensions);
  const axisSize = axis === 'x' ? dimensions.x : dimensions.z;
  if (!Number.isFinite(axisSize) || axisSize <= 0) return root;
  root.scale.setScalar(target / axisSize);
  root.updateMatrixWorld(true);

  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const bands = new Map<number, [number, number, number, number]>();
  const point = new THREE.Vector3();
  const bandSize = 0.4;
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return;
    const positions = mesh.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
      minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
      minZ = Math.min(minZ, point.z); maxZ = Math.max(maxZ, point.z);
      const band = Math.floor(point.y / bandSize) * bandSize;
      const extent = bands.get(band) ?? [Infinity, -Infinity, Infinity, -Infinity];
      extent[0] = Math.min(extent[0], point.x); extent[1] = Math.max(extent[1], point.x);
      extent[2] = Math.min(extent[2], point.z); extent[3] = Math.max(extent[3], point.z);
      bands.set(band, extent);
    }
  });

  const spanX = maxX - minX, spanZ = maxZ - minZ;
  const sorted = [...bands.keys()].sort((a, b) => a - b);
  let baseY = sorted[0] ?? 0;
  for (const band of sorted) {
    const extent = bands.get(band)!;
    const coversWholeFootprint =
      (extent[1] - extent[0]) > 0.8 * spanX &&
      (extent[3] - extent[2]) > 0.8 * spanZ;
    if (!coversWholeFootprint) { baseY = band; break; }
  }

  const bounds = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3();
  bounds.getCenter(center);
  root.position.set(-center.x, -baseY, -center.z);
  root.updateMatrixWorld(true);

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const tune = (sourceMaterial: THREE.Material) => {
      const material = sourceMaterial.clone();
      if (material instanceof THREE.MeshStandardMaterial) {
        const name = `${mesh.name} ${material.name}`.toLowerCase();
        if (/guard|rail|ladder|handrail|safety/.test(name)) {
          material.color.set('#d2a13c');
          material.metalness = 0.48;
          material.roughness = 0.62;
        } else if (/belt|rubber|tyre|tire/.test(name)) {
          material.color.set('#303840');
          material.metalness = 0.04;
          material.roughness = 0.92;
        } else if (!material.map) {
          // The source preparation GLBs are untextured; give them a legible coated-steel finish.
          material.color.set('#8795a2');
          material.metalness = 0.56;
          material.roughness = 0.58;
        } else {
          material.metalness = Math.max(material.metalness, 0.32);
          material.roughness = Math.max(material.roughness, 0.42);
        }
      }
      return material;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(tune) : tune(mesh.material);
  });
  return root;
}

function FittedEquipment({ file, target, axis, position }: {
  file: string;
  target: number;
  axis: 'x' | 'z';
  position: [number, number, number];
}) {
  const source = useEquipmentModel(file);
  const fitted = React.useMemo(() => source ? fitEquipment(source, target, axis) : null, [source, target, axis]);
  return fitted ? <group position={position}><primitive object={fitted} /></group> : null;
}

function ConcretePad({ position, size }: { position: [number, number, number]; size: [number, number] }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial color="#555b60" roughness={0.94} metalness={0.04} />
    </mesh>
  );
}

function ScrapPile() {
  const pile = React.useMemo(() => {
    const count = 18;
    const mesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.52, 0),
      new THREE.MeshStandardMaterial({ color: '#8a9298', metalness: 0.62, roughness: 0.82 }),
      count,
    );
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const colors = ['#697680', '#89939b', '#a0a5a7', '#765b49'];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / 6);
      const col = i % 6;
      const x = -4.5 + col * 0.52 + (row % 2) * 0.18;
      const z = 0.2 + row * 0.48;
      const s = 0.58 + ((i * 7) % 5) * 0.12;
      position.set(x, 0.25 + (row % 3) * 0.12, z);
      rotation.setFromEuler(new THREE.Euler(i * 0.37, i * 0.71, i * 0.23));
      scale.set(s, 0.62 + (i % 4) * 0.12, s * 0.82);
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }, []);
  return <primitive object={pile} />;
}

function ScrapConveyor() {
  return (
    <group position={[-0.7, 0, -2.3]} rotation={[0, -0.28, 0]}>
      <mesh castShadow position={[0, 1.05, 0]}>
        <boxGeometry args={[5.6, 0.22, 1.35]} />
        <meshStandardMaterial color="#303941" metalness={0.58} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.19, 0]}>
        <boxGeometry args={[5.45, 0.045, 1.16]} />
        <meshStandardMaterial color="#20272d" roughness={0.96} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} castShadow position={[-2.45 + i * 0.61, 0.82, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.105, 0.105, 1.48, 10]} />
          <meshStandardMaterial color="#7d8994" metalness={0.72} roughness={0.42} />
        </mesh>
      ))}
      {[-0.59, 0.59].map((z) => (
        <mesh key={z} position={[0, 0.52, z]}>
          <boxGeometry args={[5.2, 0.95, 0.12]} />
          <meshStandardMaterial color="#59636c" metalness={0.58} roughness={0.62} />
        </mesh>
      ))}
      {[-2.1, 0, 2.1].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-0.53, 0.53].map((z) => (
            <mesh key={z} position={[0, 0.28, z]}>
              <boxGeometry args={[0.14, 0.56, 0.14]} />
              <meshStandardMaterial color="#d2a13c" metalness={0.38} roughness={0.68} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Scrap-preparation cell: actual Slice 2 GLB assets, scaled to the fullplant footprint. */
export function ScrapPreparationPlant() {
  return (
    <group>
      <ConcretePad position={[-0.1, 0.018, 0.1]} size={[12.2, 10.8]} />
      {/* Shredder building occupies the rear/right of the cell. */}
      <FittedEquipment file="shredder.glb" target={6.5} axis="z" position={[3.7, 0, -2.25]} />
      {/* Yard gantry spans the receiving and sorting lanes. */}
      <FittedEquipment file="gantry.glb" target={8.8} axis="x" position={[-0.6, 0, 1.65]} />
      {/* Twin runway rails under the gantry legs; the crane spans the sorting lanes. */}
      {[-1.15, 4.45].map((z) => (
        <group key={z} position={[-0.6, 0, z]}>
          <mesh castShadow position={[0, 0.18, 0]}>
            <boxGeometry args={[9.5, 0.28, 0.38]} />
            <meshStandardMaterial color="#39434b" metalness={0.72} roughness={0.42} />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i} position={[-4.25 + i * 0.78, 0.035, 0]}>
              <boxGeometry args={[0.38, 0.07, 0.58]} />
              <meshStandardMaterial color="#59636c" metalness={0.52} roughness={0.72} />
            </mesh>
          ))}
        </group>
      ))}
      <ScrapPile />
      <ScrapConveyor />
      {/* Reclaim hopper and three charge-bucket stations are intentionally legible
          silhouettes; their colors identify equipment, not material-flow state. */}
      <group position={[-4.15, 0, -2.45]}>
        <mesh castShadow position={[0, 1.65, 0]}>
          <cylinderGeometry args={[1.05, 0.48, 2.25, 8, 1, true]} />
          <meshStandardMaterial color="#687681" metalness={0.55} roughness={0.64} side={THREE.DoubleSide} />
        </mesh>
        <mesh castShadow position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.48, 0.32, 0.55, 8]} />
          <meshStandardMaterial color="#303941" metalness={0.5} roughness={0.7} />
        </mesh>
        <mesh position={[0, 2.82, 0]}>
          <torusGeometry args={[0.98, 0.08, 8, 24]} />
          <meshStandardMaterial color="#d2a13c" metalness={0.52} roughness={0.55} />
        </mesh>
      </group>
      {[-2.8, -0.55, 1.7].map((x, i) => (
        <group key={x} position={[x, 0, 3.05]}>
          <mesh castShadow position={[0, 0.95, 0]}>
            <cylinderGeometry args={[0.7, 0.55, 1.75, 12]} />
            <meshStandardMaterial color="#667581" metalness={0.62} roughness={0.55} />
          </mesh>
          <mesh castShadow position={[0, 1.88, 0]}>
            <torusGeometry args={[0.66, 0.07, 8, 20]} />
            <meshStandardMaterial color="#d2a13c" metalness={0.48} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.48, 0.48, 0.12, 12]} />
            <meshStandardMaterial color={i === 0 ? '#8a5a3c' : '#77838e'} roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* Yellow/black edge marking defines safe equipment boundaries without a UI-like glow. */}
      {[-5.85, 5.65].map((x) => (
        <mesh key={x} position={[x, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.12, 9.5]} />
          <meshBasicMaterial color="#d2a13c" />
        </mesh>
      ))}
    </group>
  );
}

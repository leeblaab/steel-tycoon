import * as React from 'react';
import * as THREE from 'three';

const STEEL = '#687681';
const GRAPHITE = '#343b42';
const OCHRE = '#d2a13c';
const REBAR = '#5b7c99';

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
      {/* Dedicated cooling-bed foundation, separate from the main mill pad. */}
      <mesh position={[3.25, 0.035, -2.55]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.25, 3.5]} />
        <meshStandardMaterial color="#50575d" roughness={0.94} />
      </mesh>
      <mesh castShadow position={[3.25, 0.54, -2.55]}>
        <boxGeometry args={[4.65, 0.2, 2.75]} />
        <meshStandardMaterial color={GRAPHITE} metalness={0.62} roughness={0.62} />
      </mesh>
      <primitive object={rollers} />
      {[-1.12, 1.12].map((z) => (
        <mesh key={z} position={[3.25, 0.98, -2.55 + z]}>
          <boxGeometry args={[4.75, 0.16, 0.12]} />
          <meshStandardMaterial color={STEEL} metalness={0.66} roughness={0.5} />
        </mesh>
      ))}
      {/* Walking-beam rails and support frames beneath the roller deck. */}
      {[-0.92, 0.92].map((z) => (
        <mesh key={z} position={[3.25, 0.28, -2.55 + z]}>
          <boxGeometry args={[4.7, 0.18, 0.16]} />
          <meshStandardMaterial color="#48535d" metalness={0.62} roughness={0.62} />
        </mesh>
      ))}
      {[-0.95, 0, 0.95].map((z) => (
        <mesh key={z} position={[3.25, 0.48, -2.55 + z]}>
          <boxGeometry args={[4.5, 0.12, 0.12]} />
          <meshStandardMaterial color="#59646e" metalness={0.62} roughness={0.58} />
        </mesh>
      ))}
      {/* Static billet cues only; live hot-bar animation remains in the mill hero. */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} castShadow position={[2.35 + i * 0.38, 1.04, -2.55 + (i - 1) * 0.34]}>
          <boxGeometry args={[2.2, 0.1, 0.1]} />
          <meshStandardMaterial color={REBAR} metalness={0.66} roughness={0.46} />
        </mesh>
      ))}
    </group>
  );
}

function BundlingAndShearBay() {
  return (
    <group>
      {/* Shear / cut-to-length station immediately after the cooling bed. */}
      <mesh position={[6.05, 0.04, -2.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.5, 3.5]} />
        <meshStandardMaterial color="#50575d" roughness={0.94} />
      </mesh>
      <mesh castShadow position={[5.15, 1.15, -2.55]}>
        <boxGeometry args={[0.22, 1.8, 2.9]} />
        <meshStandardMaterial color={GRAPHITE} metalness={0.64} roughness={0.52} />
      </mesh>
      <mesh castShadow position={[5.15, 2.1, -2.55]}>
        <boxGeometry args={[0.85, 0.2, 3.1]} />
        <meshStandardMaterial color={OCHRE} metalness={0.52} roughness={0.5} />
      </mesh>
      <mesh position={[5.15, 0.72, -2.55]}>
        <boxGeometry args={[0.42, 0.18, 2.8]} />
        <meshStandardMaterial color="#9aa4ab" metalness={0.76} roughness={0.38} />
      </mesh>

      {/* Bundle tying portal: two uprights, top beam and visible tying hoops. */}
      {[-3.72, -1.38].map((z) => (
        <mesh key={z} castShadow position={[7.05, 1.45, z]}>
          <boxGeometry args={[0.16, 2.9, 0.16]} />
          <meshStandardMaterial color={STEEL} metalness={0.68} roughness={0.48} />
        </mesh>
      ))}
      <mesh castShadow position={[7.05, 2.92, -2.55]}>
        <boxGeometry args={[0.2, 0.18, 2.55]} />
        <meshStandardMaterial color={OCHRE} metalness={0.52} roughness={0.5} />
      </mesh>
      {[6.55, 7.05, 7.55].map((x) => (
        <mesh key={x} position={[x, 0.8, -2.55]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.36, 0.035, 6, 18]} />
          <meshStandardMaterial color="#aab3ba" metalness={0.72} roughness={0.42} />
        </mesh>
      ))}
      {/* Finished strapped bundles staged on the dispatch-side transfer table. */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[7.0, 0.55, -3.15 + i * 0.58]}>
          <mesh castShadow>
            <boxGeometry args={[1.65, 0.22, 0.28]} />
            <meshStandardMaterial color={REBAR} metalness={0.68} roughness={0.46} />
          </mesh>
          {[ -0.48, 0, 0.48 ].map((x) => (
            <mesh key={x} position={[x, 0.12, 0]}>
              <boxGeometry args={[0.035, 0.25, 0.32]} />
              <meshStandardMaterial color={OCHRE} metalness={0.58} roughness={0.42} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function MillHallAndCrane() {
  return (
    <group>
      {/* Open-frame mill hall keeps the rebar-mill hero visible from the overview camera. */}
      {[-5.8, 1.1].map((x) => [-3.35, 3.35].map((z) => (
        <group key={`${x}-${z}`}>
          <mesh castShadow position={[x, 3.35, z]}>
            <boxGeometry args={[0.28, 6.7, 0.28]} />
            <meshStandardMaterial color={STEEL} metalness={0.68} roughness={0.5} />
          </mesh>
          <mesh position={[x, 6.78, z]}>
            <boxGeometry args={[0.58, 0.14, 0.58]} />
            <meshStandardMaterial color={OCHRE} metalness={0.42} roughness={0.6} />
          </mesh>
        </group>
      )))}
      {[-3.35, 3.35].map((z) => (
        <mesh key={z} castShadow position={[-2.35, 6.55, z]}>
          <boxGeometry args={[7.0, 0.32, 0.34]} />
          <meshStandardMaterial color={GRAPHITE} metalness={0.72} roughness={0.46} />
        </mesh>
      ))}
      {[-4.4, -2.2, 0].map((x) => (
        <mesh key={x} position={[x, 6.82, 0]}>
          <boxGeometry args={[0.16, 0.14, 6.55]} />
          <meshStandardMaterial color="#53616b" metalness={0.66} roughness={0.5} />
        </mesh>
      ))}
      {/* Static overhead handling bridge; no invented crane travel or load state. */}
      <mesh castShadow position={[-1.1, 5.85, 0]}>
        <boxGeometry args={[0.42, 0.32, 6.5]} />
        <meshStandardMaterial color={OCHRE} metalness={0.56} roughness={0.48} />
      </mesh>
      <mesh position={[-1.1, 5.15, 0]}>
        <boxGeometry args={[0.7, 1.05, 0.58]} />
        <meshStandardMaterial color="#4b555e" metalness={0.62} roughness={0.5} />
      </mesh>
      <mesh position={[-1.1, 4.48, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.85, 8]} />
        <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.42} />
      </mesh>
      <mesh position={[-1.1, 4.04, 0]}>
        <torusGeometry args={[0.24, 0.06, 8, 16]} />
        <meshStandardMaterial color={OCHRE} metalness={0.55} roughness={0.5} />
      </mesh>
    </group>
  );
}

function DispatchRoadAndWeighbridge() {
  return (
    <group>
      {/* Dedicated truck route outside the product storage bays. */}
      <mesh position={[9.1, 0.025, -5.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7.2, 3.1]} />
        <meshStandardMaterial color="#343d46" roughness={0.92} />
      </mesh>
      {[-6.15, -3.85].map((z) => (
        <mesh key={z} position={[9.1, 0.04, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7.0, 0.09]} />
          <meshBasicMaterial color={OCHRE} />
        </mesh>
      ))}
      {/* Road weighbridge deck and low approach kerbs. */}
      <mesh castShadow position={[7.45, 0.14, -5.0]}>
        <boxGeometry args={[1.9, 0.2, 2.25]} />
        <meshStandardMaterial color="#59646e" metalness={0.52} roughness={0.78} />
      </mesh>
      {[-1.0, 1.0].map((z) => (
        <mesh key={z} position={[7.45, 0.28, -5.0 + z]}>
          <boxGeometry args={[2.0, 0.12, 0.12]} />
          <meshStandardMaterial color={OCHRE} metalness={0.42} roughness={0.62} />
        </mesh>
      ))}
    </group>
  );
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

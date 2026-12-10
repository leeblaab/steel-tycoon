import * as React from 'react';
import * as THREE from 'three';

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

  return (
    <group>
      {/* Extension of the caster's authored roller table toward the billet-yard handoff. */}
      <mesh position={[8.85, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 3.4]} />
        <meshStandardMaterial color="#50575d" roughness={0.94} />
      </mesh>
      <mesh castShadow position={[8.85, 0.53, 0]}>
        <boxGeometry args={[4.2, 0.16, 1.55]} />
        <meshStandardMaterial color={DARK} metalness={0.62} roughness={0.62} />
      </mesh>
      <primitive object={rollers} />
      {[-0.67, 0.67].map((z) => (
        <mesh key={z} position={[8.85, 0.92, z]}>
          <boxGeometry args={[4.15, 0.18, 0.1]} />
          <meshStandardMaterial color={STEEL} metalness={0.64} roughness={0.5} />
        </mesh>
      ))}
      <primitive object={billets} />
      {/* Cooling-water spray header; static pipework, not a claim of active cooling. */}
      <mesh position={[8.75, 2.05, 0]}>
        <boxGeometry args={[3.7, 0.12, 0.12]} />
        <meshStandardMaterial color={WATER} metalness={0.62} roughness={0.44} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <group key={i} position={[7.25 + i * 0.5, 0, 0]}>
          <mesh position={[0, 1.55, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.85, 8]} />
            <meshStandardMaterial color={WATER} metalness={0.55} roughness={0.48} />
          </mesh>
          <mesh position={[0, 1.1, 0]}>
            <coneGeometry args={[0.12, 0.22, 8]} />
            <meshStandardMaterial color={WATER} metalness={0.38} roughness={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function LadleTransferCars() {
  return (
    <group>
      {[-4.1, 0.8].map((x) => (
        <group key={x} position={[x, 0, 3.15]}>
          <mesh castShadow position={[0, 0.42, 0]}>
            <boxGeometry args={[2.15, 0.48, 1.45]} />
            <meshStandardMaterial color={DARK} metalness={0.62} roughness={0.56} />
          </mesh>
          {[-0.72, 0.72].map((z) => (
            <mesh key={z} position={[0, 0.14, z]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.16, 12]} />
              <meshStandardMaterial color={STEEL} metalness={0.72} roughness={0.4} />
            </mesh>
          ))}
          <mesh castShadow position={[0, 1.12, 0]}>
            <cylinderGeometry args={[0.48, 0.38, 0.95, 12]} />
            <meshStandardMaterial color="#4b555e" metalness={0.5} roughness={0.68} />
          </mesh>
          <mesh position={[0, 1.62, 0]}>
            <torusGeometry args={[0.43, 0.07, 8, 20]} />
            <meshStandardMaterial color={OCHRE} metalness={0.52} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[2.5, 0.08, 1.8]} />
            <meshStandardMaterial color={OCHRE} metalness={0.36} roughness={0.68} />
          </mesh>
        </group>
      ))}
      {/* Two continuous rails keep the transfer route visually legible. */}
      {[-0.72, 0.72].map((z) => (
        <group key={z}>
          <mesh castShadow position={[-1.5, 0.12, 3.15 + z]}>
            <boxGeometry args={[14.2, 0.16, 0.16]} />
            <meshStandardMaterial color="#39434b" metalness={0.74} roughness={0.4} />
          </mesh>
          {Array.from({ length: 15 }, (_, i) => (
            <mesh key={i} position={[-8.2 + i * 0.95, 0.045, 3.15 + z]}>
              <boxGeometry args={[0.32, 0.08, 0.34]} />
              <meshStandardMaterial color="#59636c" metalness={0.52} roughness={0.72} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function MeltshopCraneBay() {
  return (
    <group>
      {/* High-bay columns and longitudinal runway beams frame the EAF / LRF / caster aisle. */}
      {[-7.4, 7.4].map((x) => [-4.4, 4.4].map((z) => (
        <group key={`${x}-${z}`}>
          <mesh castShadow position={[x, 3.35, z]}>
            <boxGeometry args={[0.34, 6.7, 0.34]} />
            <meshStandardMaterial color={STEEL} metalness={0.68} roughness={0.5} />
          </mesh>
          <mesh position={[x, 6.75, z]}>
            <boxGeometry args={[0.72, 0.16, 0.72]} />
            <meshStandardMaterial color={OCHRE} metalness={0.4} roughness={0.62} />
          </mesh>
        </group>
      )))}
      {[-4.4, 4.4].map((z) => (
        <mesh key={z} castShadow position={[0, 6.7, z]}>
          <boxGeometry args={[15.0, 0.34, 0.38]} />
          <meshStandardMaterial color={DARK} metalness={0.72} roughness={0.46} />
        </mesh>
      ))}
      {/* Static bridge crane at the ladle-transfer bay; no fabricated travel animation. */}
      <mesh castShadow position={[1.2, 7.15, 0]}>
        <boxGeometry args={[0.48, 0.34, 9.0]} />
        <meshStandardMaterial color={OCHRE} metalness={0.55} roughness={0.48} />
      </mesh>
      <mesh position={[1.2, 6.25, 0]}>
        <boxGeometry args={[0.9, 1.45, 0.75]} />
        <meshStandardMaterial color="#4b555e" metalness={0.62} roughness={0.5} />
      </mesh>
      <mesh position={[1.2, 5.35, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 1.1, 8]} />
        <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[1.2, 4.78, 0]}>
        <torusGeometry args={[0.28, 0.07, 8, 16]} />
        <meshStandardMaterial color={OCHRE} metalness={0.52} roughness={0.5} />
      </mesh>
    </group>
  );
}

/**
 * Static meltshop support infrastructure around the existing EAF / LRF / CCM hero assets.
 * All geometry is presentation-only; the EAF and caster continue to animate from live sim
 * state through their existing components.
 */
export function MeltshopInfrastructure() {
  return (
    <group>
      {/* One continuous hardstand under the meltshop and its ladle-transfer aisle. */}
      <mesh position={[-0.2, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[19.4, 10.2]} />
        <meshStandardMaterial color="#50575d" roughness={0.94} metalness={0.04} />
      </mesh>
      <MeltshopCraneBay />
      <LadleTransferCars />
      <RollerRunout />
      {/* Safety lines define the hot-metal transfer exclusion aisle. */}
      {[-4.8, 4.8].map((z) => (
        <mesh key={z} position={[-0.2, 0.04, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[18.8, 0.1]} />
          <meshBasicMaterial color={OCHRE} />
        </mesh>
      ))}
    </group>
  );
}

import * as React from 'react';
import * as THREE from 'three';

const STEEL = '#687681';
const GRAPHITE = '#343b42';
const OCHRE = '#d2a13c';
const GAS = '#d9c14a';
const WATER = '#3fa8a0';
const PROCESS = '#9fc6e8';

/**
 * DRP balance-of-plant dressing for the fullplant overview.
 * The shaft-furnace GLB remains the hero asset; these static process skids make
 * the reforming / gas-cleaning / compression circuit legible around it.
 * Presentation only: no utility capacity or process state is implied.
 */
export function DrpSupportSystems() {
  const pipes = React.useMemo(() => {
    const specs: Array<{ points: [number, number, number][]; radius: number; color: string }> = [
      { points: [[-13.1, 2.6, -0.2], [-11.9, 3.1, -0.2], [-10.1, 3.1, -0.2], [-9.0, 3.5, -0.2]], radius: 0.105, color: GAS },
      { points: [[-13.1, 1.75, -3.6], [-12.0, 2.35, -3.6], [-10.4, 2.35, -3.6], [-9.1, 3.0, -1.8]], radius: 0.085, color: PROCESS },
      { points: [[-4.8, 1.25, -3.7], [-4.1, 1.9, -3.7], [-3.0, 1.9, -2.5], [-2.4, 1.9, -1.4]], radius: 0.075, color: WATER },
      { points: [[-12.8, 3.45, -4.8], [-11.3, 3.8, -4.8], [-9.6, 3.8, -4.0], [-8.9, 3.7, -2.5]], radius: 0.065, color: GAS },
    ];
    return specs.map((spec) => {
      const curve = new THREE.CatmullRomCurve3(spec.points.map((p) => new THREE.Vector3(...p)));
      return {
        geometry: new THREE.TubeGeometry(curve, 24, spec.radius, 7, false),
        material: new THREE.MeshStandardMaterial({ color: spec.color, metalness: 0.58, roughness: 0.48 }),
      };
    });
  }, []);

  return (
    <group>
      {/* Shared hardstand for the reformer / gas-cleaning service island. */}
      <mesh position={[-12.15, 0.035, -3.45]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.6, 5.9]} />
        <meshStandardMaterial color="#50575d" roughness={0.94} />
      </mesh>

      {/* Separate equipment hardstand carries the compressor and heat-recovery row. */}
      <mesh position={[-6.7, 0.035, -5.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8.0, 4.3]} />
        <meshStandardMaterial color="#50575d" roughness={0.94} />
      </mesh>

      {/* Reformer furnace package: refractory hot-face, steel casing and burner end. */}
      {[-4.65, -2.85].map((z) => (
        <group key={z} position={[-13.0, 0, z]}>
          <mesh castShadow position={[0, 1.12, 0]}>
            <boxGeometry args={[2.15, 2.05, 1.35]} />
            <meshStandardMaterial color={GRAPHITE} metalness={0.48} roughness={0.7} />
          </mesh>
          <mesh position={[1.09, 1.12, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 0.08, 12]} />
            <meshStandardMaterial color={OCHRE} metalness={0.52} roughness={0.55} />
          </mesh>
          <mesh position={[0, 2.18, 0]}>
            <boxGeometry args={[2.25, 0.12, 1.45]} />
            <meshStandardMaterial color={STEEL} metalness={0.68} roughness={0.52} />
          </mesh>
          {[ -0.72, 0.72 ].map((x) => (
            <mesh key={x} position={[x, 0.48, 0]}>
              <boxGeometry args={[0.16, 0.9, 0.16]} />
              <meshStandardMaterial color={GRAPHITE} metalness={0.62} roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Gas-cleaning cyclone / scrubber vessel with conical lower section. */}
      <group position={[-10.0, 0, -4.6]}>
        <mesh castShadow position={[0, 1.75, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 2.55, 16]} />
          <meshStandardMaterial color={STEEL} metalness={0.62} roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.32, 0.72, 1.0, 16]} />
          <meshStandardMaterial color={GRAPHITE} metalness={0.52} roughness={0.64} />
        </mesh>
        <mesh position={[0, 3.08, 0]}>
          <torusGeometry args={[0.7, 0.075, 8, 24]} />
          <meshStandardMaterial color={OCHRE} metalness={0.55} roughness={0.5} />
        </mesh>
        <mesh position={[0, 3.48, 0]}>
          <cylinderGeometry args={[0.16, 0.2, 0.75, 10]} />
          <meshStandardMaterial color={STEEL} metalness={0.65} roughness={0.48} />
        </mesh>
        <mesh position={[0.74, 2.15, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.7, 10]} />
          <meshStandardMaterial color={PROCESS} metalness={0.58} roughness={0.45} />
        </mesh>
      </group>

      {/* Reformer exhaust stack and transition duct. */}
      <mesh castShadow position={[-13.15, 3.35, -1.1]}>
        <cylinderGeometry args={[0.27, 0.34, 5.9, 12]} />
        <meshStandardMaterial color={STEEL} metalness={0.58} roughness={0.56} />
      </mesh>
      <mesh position={[-13.15, 6.35, -1.1]}>
        <torusGeometry args={[0.31, 0.07, 8, 16]} />
        <meshStandardMaterial color={OCHRE} metalness={0.52} roughness={0.55} />
      </mesh>
      <mesh position={[-13.15, 0.48, -1.1]}>
        <boxGeometry args={[0.9, 0.5, 0.9]} />
        <meshStandardMaterial color={GRAPHITE} metalness={0.45} roughness={0.72} />
      </mesh>

      {/* Compressor / pump skid: motor, coupling guard and two process pumps. */}
      <group position={[-5.1, 0, -4.25]}>
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[3.0, 0.3, 1.65]} />
          <meshStandardMaterial color={GRAPHITE} metalness={0.58} roughness={0.68} />
        </mesh>
        {[-0.85, 0.65].map((x) => (
          <group key={x} position={[x, 0.72, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.9, 14]} />
              <meshStandardMaterial color={STEEL} metalness={0.72} roughness={0.42} />
            </mesh>
            <mesh position={[0, 0.48, 0]}>
              <cylinderGeometry args={[0.14, 0.14, 0.12, 12]} />
              <meshStandardMaterial color={OCHRE} metalness={0.6} roughness={0.45} />
            </mesh>
          </group>
        ))}
        <mesh castShadow position={[0.0, 0.72, -0.58]}>
          <boxGeometry args={[1.15, 0.82, 0.48]} />
          <meshStandardMaterial color="#53616b" metalness={0.68} roughness={0.5} />
        </mesh>
        {[-1.2, 1.2].map((x) => (
          <mesh key={x} position={[x, 0.48, 0.68]}>
            <boxGeometry args={[0.12, 0.62, 0.12]} />
            <meshStandardMaterial color={OCHRE} metalness={0.4} roughness={0.68} />
          </mesh>
        ))}
      </group>

      {/* Compact heat-recovery exchanger bank: headers and finned shells. */}
      <group position={[-8.0, 0, -5.75]}>
        {[0, 0.85, 1.7].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh castShadow position={[0, 1.0, 0]}>
              <cylinderGeometry args={[0.34, 0.34, 1.75, 12]} />
              <meshStandardMaterial color="#77858f" metalness={0.68} roughness={0.48} />
            </mesh>
            {[-0.58, -0.25, 0.08, 0.41, 0.72].map((y) => (
              <mesh key={y} position={[0, 1.0 + y, 0]}>
                <torusGeometry args={[0.35, 0.035, 6, 16]} />
                <meshStandardMaterial color={STEEL} metalness={0.72} roughness={0.42} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0.85, 2.0, 0]}>
          <boxGeometry args={[2.5, 0.16, 0.16]} />
          <meshStandardMaterial color={GAS} metalness={0.58} roughness={0.48} />
        </mesh>
      </group>

      {/* Pipework ties the support island back to the shaft and to its own skids. */}
      {pipes.map((pipe, i) => <mesh key={i} geometry={pipe.geometry} material={pipe.material} castShadow />)}

      {/* Service walkway and guardrails along the accessible face of the skid row. */}
      <mesh position={[-9.0, 0.72, -6.55]}>
        <boxGeometry args={[7.9, 0.16, 0.62]} />
        <meshStandardMaterial color={GRAPHITE} metalness={0.62} roughness={0.58} />
      </mesh>
      {[-12.75, -11.0, -9.25, -7.5, -5.25].map((x) => (
        <group key={x} position={[x, 0, -6.55]}>
          <mesh position={[0, 1.25, 0]}>
            <boxGeometry args={[0.09, 1.1, 0.09]} />
            <meshStandardMaterial color={OCHRE} metalness={0.48} roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.78, 0]}>
            <boxGeometry args={[0.09, 0.09, 0.09]} />
            <meshStandardMaterial color={OCHRE} metalness={0.48} roughness={0.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[-9.0, 1.78, -6.55]}>
        <boxGeometry args={[7.9, 0.09, 0.09]} />
        <meshStandardMaterial color={OCHRE} metalness={0.48} roughness={0.6} />
      </mesh>
    </group>
  );
}

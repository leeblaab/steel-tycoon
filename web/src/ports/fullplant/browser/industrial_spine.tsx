import * as React from 'react';
import * as THREE from 'three';

/**
 * Plant-wide utility spine.
 *
 * A single elevated pipe-rack corridor follows the rear edge of all five fullplant
 * zones. It is deliberately presentation-only: no utility capacity, consumption, or
 * availability is implied by these pipes. The rack gives the six process chapters a
 * shared physical backbone instead of making each chapter read as an isolated diorama.
 *
 * Draw-call discipline: three continuous tube meshes + two instanced support meshes.
 */
export function IndustrialSpine() {
  const rack = React.useMemo(() => {
    const route = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-40, 0, 7.4),
      new THREE.Vector3(-22, 0, 14.0),
      new THREE.Vector3(-6, 0, 18.8),
      new THREE.Vector3(14, 0, 11.6),
      new THREE.Vector3(36, 0, 1.2),
    ]);

    const pipeSpecs = [
      { y: 3.55, color: '#d9c14a', radius: 0.16, metalness: 0.62 }, // fuel gas
      { y: 4.05, color: '#9fc6e8', radius: 0.13, metalness: 0.58 }, // oxygen
      { y: 4.50, color: '#3fa8a0', radius: 0.13, metalness: 0.52 }, // cooling water
    ];

    const pipes = pipeSpecs.map((spec) => {
      const curve = new THREE.CatmullRomCurve3(
        route.points.map((p) => new THREE.Vector3(p.x, spec.y, p.z)),
      );
      const geometry = new THREE.TubeGeometry(curve, 96, spec.radius, 7, false);
      const material = new THREE.MeshStandardMaterial({
        color: spec.color,
        metalness: spec.metalness,
        roughness: 0.48,
      });
      return new THREE.Mesh(geometry, material);
    });

    // Five short down-comers tie the overhead service corridor back into each chapter.
    // They are instanced per utility so the branch connections cost only three draws.
    const drops = pipeSpecs.map((spec) => {
      const mesh = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(spec.radius * 0.72, spec.radius * 0.72, spec.y - 0.38, 7),
        new THREE.MeshStandardMaterial({ color: spec.color, metalness: spec.metalness, roughness: 0.48 }),
        route.points.length,
      );
      const matrix = new THREE.Matrix4();
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scale = new THREE.Vector3(1, 1, 1);
      route.points.forEach((point, i) => {
        pos.set(point.x, (spec.y + 0.38) / 2, point.z);
        matrix.compose(pos, quat, scale);
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      return mesh;
    });

    const supportCount = 13;
    const columns = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.20, 3.35, 0.20),
      new THREE.MeshStandardMaterial({ color: '#59636c', metalness: 0.68, roughness: 0.56 }),
      supportCount * 2,
    );
    const crossbars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.22, 0.22, 3.15),
      new THREE.MeshStandardMaterial({ color: '#68737c', metalness: 0.68, roughness: 0.52 }),
      supportCount,
    );
    const p = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3(1, 1, 1);
    const matrix = new THREE.Matrix4();
    const columnGeo = new THREE.BoxGeometry(0.20, 3.35, 0.20);
    const crossGeo = new THREE.BoxGeometry(0.22, 0.22, 3.15);
    const columnQuat = new THREE.Quaternion();
    const crossQuat = new THREE.Quaternion();

    for (let i = 0; i < supportCount; i++) {
      const u = i / (supportCount - 1);
      route.getPointAt(u, p);
      route.getTangentAt(u, tangent).normalize();
      normal.set(tangent.z, 0, -tangent.x).normalize();

      for (let side = -1; side <= 1; side += 2) {
        position.set(p.x + normal.x * 1.38 * side, 1.675, p.z + normal.z * 1.38 * side);
        matrix.compose(position, columnQuat, scale);
        columns.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), matrix);
      }

      // The crossbar's local Z axis follows the perpendicular to the route.
      crossQuat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      position.set(p.x, 3.25, p.z);
      matrix.compose(position, crossQuat, scale);
      crossbars.setMatrixAt(i, matrix);
    }
    columns.instanceMatrix.needsUpdate = true;
    crossbars.instanceMatrix.needsUpdate = true;
    columns.castShadow = true;
    columns.receiveShadow = true;
    crossbars.castShadow = true;

    // Reuse the route's geometry for all three pipes; keep resources owned by this component.
    return { pipes, drops, columns, crossbars };
  }, []);

  return (
    <group>
      {rack.pipes.map((pipe, i) => <primitive key={`pipe-${i}`} object={pipe} />)}
      {rack.drops.map((drop, i) => <primitive key={`drop-${i}`} object={drop} />)}
      <primitive object={rack.columns} />
      <primitive object={rack.crossbars} />
    </group>
  );
}

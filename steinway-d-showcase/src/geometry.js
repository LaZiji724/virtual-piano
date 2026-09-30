import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// World units are metres. Keyboard faces -Z; the straight bass rim is on -X.
export function outline(scale = 1) {
  const s = new THREE.Shape();
  const p = (x,z) => [x * scale, -z * scale];
  s.moveTo(...p(-.78, -1.06));
  s.lineTo(...p(.78, -1.06));
  s.lineTo(...p(.78, -.64));
  s.bezierCurveTo(...p(.78, -.16), ...p(.32, .1), ...p(.245, .46));
  s.bezierCurveTo(...p(.215, .65), ...p(.255, .88), ...p(.19, 1.04));
  s.bezierCurveTo(...p(.09, 1.29), ...p(-.09, 1.32), ...p(-.34, 1.32));
  s.bezierCurveTo(...p(-.65, 1.32), ...p(-.78, 1.19), ...p(-.78, .97));
  s.lineTo(...p(-.78, -1.06));
  return s;
}

export function extrude(shape, height, bevel = .003) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: bevel > 0, bevelSegments: 3, steps: 1, bevelSize: bevel, bevelThickness: bevel, curveSegments: 48 });
  geometry.rotateX(-Math.PI / 2);
  // Continuous metre-scale UVs: wood grain follows the instrument's length.
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .7, uv.getY(i) * .45);
  return geometry;
}

export function mesh(parent, name, geometry, material, position = [0,0,0]) {
  const m = new THREE.Mesh(geometry, material);
  m.name = name;
  m.position.set(...position);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function box(parent, name, size, position, material, radius = .003) {
  return mesh(parent, name, new RoundedBoxGeometry(...size, 2, Math.min(radius, ...size.map(v => v * .23))), material, position);
}

export function beam(parent, name, start, end, radius, material, radiusEnd = radius) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const m = mesh(parent, name, new THREE.CylinderGeometry(radiusEnd, radius, a.distanceTo(b), 12), material);
  m.position.copy(a).add(b).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), b.sub(a).normalize());
  return m;
}

export function instances(parent, name, geometry, material, transforms, shadow = true) {
  const m = new THREE.InstancedMesh(geometry, material, transforms.length);
  m.name = name;
  const dummy = new THREE.Object3D();
  transforms.forEach((t, i) => {
    dummy.position.set(...t.position);
    dummy.scale.set(...(t.scale || [1,1,1]));
    dummy.quaternion.identity();
    if (t.quaternion) dummy.quaternion.copy(t.quaternion);
    dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
  });
  m.castShadow = shadow; m.receiveShadow = true;
  m.computeBoundingSphere(); parent.add(m);
  return m;
}

export function segmentTransform(a, b, radius) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  return { position: start.clone().add(end).multiplyScalar(.5).toArray(), scale: [radius, start.distanceTo(end), radius], quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), end.sub(start).normalize()) };
}

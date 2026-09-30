import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { SPEC } from './spec.js';

// World units are metres. Keyboard faces -Z; the straight bass rim is on -X.
export function outline(scale = 1, front = SPEC.bodyFront) {
  const s = new THREE.Shape();
  const p = (x,z) => [x, -z];
  const half=SPEC.width/2-.003;
  s.moveTo(...p(-half, front));s.lineTo(...p(half, front));
  s.lineTo(...p(half, -.59));
  s.bezierCurveTo(...p(half, -.35), ...p(.685, -.30), ...p(.575, -.22));
  s.bezierCurveTo(...p(.435, -.075), ...p(.315, .04), ...p(.247, .24));
  s.bezierCurveTo(...p(.193, .415), ...p(.168, .70), ...p(.12, .89));
  s.bezierCurveTo(...p(.062, 1.185), ...p(-.118, SPEC.tail), ...p(-.36, SPEC.tail));
  s.bezierCurveTo(...p(-.665, SPEC.tail), ...p(-half, 1.19), ...p(-half, 1.045));
  s.lineTo(...p(-half, front));
  if(scale===1)return s;
  // A true constant-distance inset: uniform scaling made the old rim's wall
  // thickness and front edge drift with the instrument's length.
  const points=s.getPoints(64);points.pop();
  const clockwise=THREE.ShapeUtils.area(points)<0, distance=(1-scale)*half;
  const inset=points.map((p,i)=>{
    const previous=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
    const a=p.clone().sub(previous).normalize(),b=next.clone().sub(p).normalize();
    const na=new THREE.Vector2(a.y,-a.x),nb=new THREE.Vector2(b.y,-b.x);
    if(!clockwise){na.negate();nb.negate();}
    return p.clone().addScaledVector(na.add(nb),distance/Math.max(.2,1+a.dot(b)));
  });
  return new THREE.Shape(inset);
}

export function extrude(shape, height, bevel = .003) {
  let geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: bevel > 0, bevelSegments: 3, steps: 1, bevelSize: bevel, bevelThickness: bevel, curveSegments: 64 });
  geometry.rotateX(-Math.PI / 2);
  // Continuous metre-scale UVs: wood grain follows the instrument's length.
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .7, uv.getY(i) * .45);
  geometry.deleteAttribute('normal');geometry=mergeVertices(geometry,.00001);geometry.computeVertexNormals();
  return geometry;
}

export function profileExtrude(shape, depth, bevel=.003) {
  let geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:48});
  geometry.rotateY(-Math.PI/2);
  geometry.deleteAttribute('normal');geometry=mergeVertices(geometry,.00001);geometry.computeVertexNormals();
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

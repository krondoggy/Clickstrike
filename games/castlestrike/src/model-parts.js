import * as THREE from '../vendor/three.module.js';

// Every model is original, made from shared low-poly geometry. Vertex colours let
// an entire articulated body part render in a single draw call.
export const armyMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .13, flatShading: true });
const geometries = new Map();

const matrix = new THREE.Matrix4();
const quaternion = new THREE.Quaternion();
const position = new THREE.Vector3();
const scaling = new THREE.Vector3();
const euler = new THREE.Euler();

export function geometry(kind = 'box') {
  if (!geometries.has(kind)) {
    let g;
    if (kind === 'box') g = new THREE.BoxGeometry(1, 1, 1);
    else if (kind === 'sphere') g = new THREE.IcosahedronGeometry(.5, 1);
    else if (kind === 'foliage') g = new THREE.IcosahedronGeometry(.5, 2);
    else if (kind === 'rock') g = new THREE.IcosahedronGeometry(.5, 0);
    else if (kind === 'cone') g = new THREE.ConeGeometry(.5, 1, 7);
    else if (kind === 'pyramid') g = new THREE.ConeGeometry(.5, 1, 4);
    else if (kind === 'cylinder') g = new THREE.CylinderGeometry(.5, .5, 1, 8);
    else if (kind === 'taper') g = new THREE.CylinderGeometry(.35, .5, 1, 7);
    else if (kind === 'torus') g = new THREE.TorusGeometry(.5, .075, 4, 12);

    else if (kind === 'armor') {
      // Broad planes and a narrow bevel catch the light at map scale.
      g = new THREE.LatheGeometry([[0,-.5],[.36,-.5],[.5,-.3],[.5,.26],[.35,.5],[0,.5]]
        .map(([x,y])=>new THREE.Vector2(x,y)), 8, Math.PI/8);
    } else if (profiles[kind]) {
      const shape = new THREE.Shape(profiles[kind].map(([x,y])=>new THREE.Vector2(x,y)));
      g = new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});
      g.translate(0,0,-.5);
    } else if (kind === 'blade') {
      const shape = new THREE.Shape();
      shape.moveTo(-.13, 0); shape.lineTo(-.12, .78); shape.lineTo(0, 1); shape.lineTo(.12, .78); shape.lineTo(.13, 0); shape.closePath();
      g = new THREE.ExtrudeGeometry(shape, { depth: .045, bevelEnabled: false });
    } else g = new THREE.BoxGeometry(1, 1, 1);
    geometries.set(kind, g.index ? g.toNonIndexed() : g);
  }
  return geometries.get(kind);
}

export function part(parts, kind, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  parts.push({ kind, color, x, y, z, sx, sy, sz, rx, ry, rz });
}

export function bake(parts) {
  const vertices = [], normals = [], colors = [], uvs = [];
  const normalMatrix = new THREE.Matrix3();
  const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  for (const p of parts) {
    position.set(p.x, p.y, p.z); scaling.set(p.sx, p.sy, p.sz);
    quaternion.setFromEuler(euler.set(p.rx, p.ry, p.rz));
    matrix.compose(position, quaternion, scaling); normalMatrix.getNormalMatrix(matrix);
    const g = geometry(p.kind), a = g.attributes.position, b = g.attributes.normal, uv = g.attributes.uv;
    c.set(p.color);
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(matrix);
      n.fromBufferAttribute(b, i).applyNormalMatrix(normalMatrix);
      vertices.push(v.x, v.y, v.z); normals.push(n.x, n.y, n.z); colors.push(c.r, c.g, c.b);
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
  }
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  result.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  result.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  result.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  result.computeBoundingSphere();
  return result;
}

export function bakedMesh(parts, material = armyMaterial) {
  const mesh = new THREE.Mesh(bake(parts), material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

const profiles = {
  shield: [[0,-.68],[-.44,-.22],[-.5,.34],[0,.54],[.5,.34],[.44,-.22]],
  mantle: [[-.44,0],[-.55,-1.11],[-.25,-.95],[0,-1.2],[.24,-.95],[.54,-1.11],[.44,0]],
  axe: [[-.26,-.14],[-.16,.26],[.27,.46],[.59,.38],[.5,.26],[.57,-.25],[.24,-.46],[.26,-.21]],
  pinion: [[0,.12],[.55,.17],[1,.06],[.84,-.07],[.37,-.14],[0,-.12]],
  sail: [[0,.15],[.98,.28],[.72,-.09],[.65,-.47],[.4,-.3],[0,-.58]],
  web: [[0,.23],[.96,.38],[1,-.52],[.78,-.34],[.67,-.73],[.32,-.51],[.01,-.6]],
  sash: [[-.5,.4],[.5,.4],[.36,-.29],[0,-.65],[-.36,-.29]],
};

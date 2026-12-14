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
    else if (kind === 'drum') g = new THREE.CylinderGeometry(.5, .5, 1, 8, 1, false, Math.PI/8);
    else if (kind === 'spire') g = new THREE.ConeGeometry(.5, 1, 8, 1, false, Math.PI/8);
    else if (kind === 'taper') g = new THREE.CylinderGeometry(.35, .5, 1, 7);
    else if (kind === 'torus') g = new THREE.TorusGeometry(.5, .075, 4, 12);

    else if (kind === 'facet') g = new THREE.CylinderGeometry(.5, .5, 1, 6, 1, false, Math.PI/6);
    else if (kind === 'band') g = new THREE.TorusGeometry(.5, .075, 3, 7);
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

export function bake(parts, finish) {
  // Write straight into the final attributes. Growing JS arrays and copying
  // them to floats duplicates the largest scenery batches during startup.
  let count = 0;
  for (const p of parts) count += geometry(p.kind).attributes.position.count;
  const vertices = new THREE.Float32BufferAttribute(count * 3, 3);
  const normals = new THREE.Float32BufferAttribute(count * 3, 3);
  const colors = new THREE.Float32BufferAttribute(count * 3, 3);
  const uvs = new THREE.Float32BufferAttribute(count * 2, 2);
  const surfaces = finish ? new THREE.Float32BufferAttribute(count * 2, 2) : null;
  const normalMatrix = new THREE.Matrix3();
  const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  let vertex = 0;
  for (const p of parts) {
    position.set(p.x, p.y, p.z); scaling.set(p.sx, p.sy, p.sz);
    quaternion.setFromEuler(euler.set(p.rx, p.ry, p.rz));
    matrix.compose(position, quaternion, scaling); normalMatrix.getNormalMatrix(matrix);
    const g = geometry(p.kind), a = g.attributes.position, b = g.attributes.normal, uv = g.attributes.uv;
    c.set(p.color);
    const surface=finish?.(p);
    if (uv) uvs.array.set(uv.array, vertex * 2);
    for (let i = 0; i < a.count; i++, vertex++) {
      v.fromBufferAttribute(a, i).applyMatrix4(matrix);
      n.fromBufferAttribute(b, i).applyNormalMatrix(normalMatrix);
      vertices.setXYZ(vertex, v.x, v.y, v.z);
      normals.setXYZ(vertex, n.x, n.y, n.z);
      if(surface){
        // Darken the underside of each painted piece and pick out its bevel.
        const height=Math.min(.5,Math.max(-.5,(v.y-p.y)/Math.max(.01,p.sy)));
        let value=surface.light ? 1 : .87+.52*height+.15*n.y;
        if(surface.fabric){
          // Paint a deeper hem into the cloth once. The local height also
          // follows the long points of the mantles below the piece origin.
          const fall=(v.y-p.y)/Math.max(.01,p.sy);
          value=Math.max(.33,1.06+.576*fall+.106*n.y);
        }
        colors.setXYZ(vertex,c.r*value,c.g*value,c.b*(.15+.85*value));
        surfaces.setXY(vertex,surface.metal,surface.light);
      }else colors.setXYZ(vertex,c.r,c.g,c.b);
    }
  }
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', vertices);
  result.setAttribute('normal', normals);
  result.setAttribute('color', colors);
  result.setAttribute('uv', uvs);
  if(surfaces)result.setAttribute('finish',surfaces);
  result.computeBoundingSphere();
  return result;
}

export function bakedMesh(parts, material = armyMaterial) {
  const mesh = new THREE.Mesh(bake(parts), material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

const profiles = {
  arch: [[-.5,-.5],[-.5,.14],[-.43,.31],[-.25,.43],[0,.5],[.25,.43],[.43,.31],[.5,.14],[.5,-.5]],
  bolt: [[.08,.53],[-.35,-.05],[-.06,-.05],[-.18,-.56],[.38,.13],[.07,.13],[.3,.53]],
  leaf: [[0,-.52],[-.25,-.15],[-.22,.22],[0,.57],[.22,.22],[.25,-.15]],
  fang: [[-.24,.45],[.22,.52],[.17,.07],[-.16,-.57],[-.07,-.05]],
  brow: [[-.54,.38],[0,.13],[.54,.38],[.46,.02],[0,-.32],[-.46,.02]],
  shield: [[0,-.68],[-.44,-.22],[-.5,.34],[0,.54],[.5,.34],[.44,-.22]],
  mantle: [[-.44,0],[-.55,-1.11],[-.25,-.95],[0,-1.2],[.24,-.95],[.54,-1.11],[.44,0]],
  axe: [[-.26,-.14],[-.16,.26],[.27,.46],[.59,.38],[.5,.26],[.57,-.25],[.24,-.46],[.26,-.21]],
  pinion: [[0,.12],[.55,.17],[1,.06],[.84,-.07],[.37,-.14],[0,-.12]],
  sail: [[0,.15],[.98,.28],[.72,-.09],[.65,-.47],[.4,-.3],[0,-.58]],
  web: [[0,.23],[.96,.38],[1,-.52],[.78,-.34],[.67,-.73],[.32,-.51],[.01,-.6]],
  sash: [[-.5,.4],[.5,.4],[.36,-.29],[0,-.65],[-.36,-.29]],
};

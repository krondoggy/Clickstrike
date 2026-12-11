import * as THREE from '../vendor/three.module.js';
import { part, bakedMesh, createUnitModel, animateUnit } from '../src/unit-models.js';
import { muster } from './muster.js';

// The six sites flank the keep and line up with the two rows in the builder.
const xAt = i => -31 + (i % 3) * 5.1;
const zAt = i => i < 3 ? -11.5 : 11.5;
export function reserveGround(x,z,radius) {
  if (x < xAt(0)-2.5-radius || x > xAt(2)+2.5+radius) return false;
  // Leave a deeper clearing on the near bank for tree canopies.
  return z > -15-radius && z < 15+radius+(radius === 3 ? 6 : 0);
}

function house(type, faction) {
  const p = [], roof = faction === 'alliance' ? '#377fb7' : '#995030';
  const stone = '#bcb59a', oak = '#684527', gold = '#e6b14f';
  const box = (color,...xyz) => part(p,'box',color,...xyz);
  const spire = (x,z,h) => {
    part(p,'taper',stone,x,h/2,z,1.55,h,1.55);
    part(p,'cylinder',oak,x,h,z,1.7,.25,1.7);
    part(p,'cone',roof,x,h+.8,z,2.2,1.6,2.2);
    part(p,'sphere',gold,x,h+1.65,z,.3,.3,.3);
  };
  box('#79786a',0,.04,0,4.4,.22,4.3);
  box(stone,0,.97,0,3.5,1.85,2.9);
  box(oak,0,1.84,0,3.85,.22,3.2);
  part(p,'pyramid',roof,0,2.6,0,5.7,1.6,5.1,0,Math.PI/4);
  box('#342621',0,.79,1.48,.92,1.4,.15);
  for (const x of [-1.23,1.23]) {
    box(oak,x,1,1.46,.23,1.8,.2);
    box('#ffcd67',x*.67,1.25,1.49,.28,.42,.1);
  }
  if (type === 'shrine') {
    spire(0,-.55,3.6);
    part(p,'rock','#88f1ef',0,5.55,-.55,.6,1,.6);
  } else if (type === 'works') {
    for (const x of [-1,1]) box('#665a50',x,2.2,-.55,.75,4.5,.75);
    part(p,'torus',oak,1.1,1,1.65,1.65,1.65,.5);
    box('#fc974c',0,.5,1.6,.7,.9,.15);
  } else if (type === 'range') {
    spire(1.4,-.6,2.75);
    for (let i=0;i<3;i++) part(p,'cylinder',i===1?'#f6e7bb':'#a23424',-.8,1,1.62+i*.11,1.6-i*.54,.12,1.6-i*.54,Math.PI/2);
  } else if (type === 'yard') {
    for (let x=-1.5;x<=1.5;x+=.75) {
      part(p,'cylinder',oak,x,1.6,1.8,.13,3.2,.13);
      part(p,'cone','#d3d7c9',x,3.5,1.8,.42,.96,.42);
    }
  } else if (type === 'stable') {
    box(oak,0,1,1.5,3.3,1.65,.1);
    for (let x=-1.4;x<=1.4;x+=.9) box('#b68e54',x,.6,1.8,.16,1.4,.18);
    box(gold,0,.95,1.86,3.8,.16,.16);
  } else {
    spire(-1.4,-.6,2.55);
    spire(1.4,-.6,2.55);
    box(roof,0,1.95,1.7,.92,1.35,.1);
    box(gold,0,1.95,1.77,.13,.94,.05);
  }
  return bakedMesh(p);
}

export function addDistrict(field) {
  if (!field.scene || field.fallback) return { sync() {}, pick() { return -1; } };
  const tiles = [], templates = new Map(), line = new THREE.Group();
  const reserve = new Map();
  field.scene.add(line);
  for (let i=0;i<6;i++) {
    const tile = new THREE.Group();
    tile.position.set(xAt(i),0,zAt(i));
    const pad = new THREE.Mesh(new THREE.BoxGeometry(4.65,.13,4.6), new THREE.MeshStandardMaterial({color:'#767653'}));
    pad.position.y = .02;
    tile.add(pad);
    const cross = new THREE.Group();
    for (const r of [0,Math.PI/2]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(.35,.1,1.7),new THREE.MeshBasicMaterial({color:'#f7dda4'}));
      arm.rotation.y = r; arm.position.y = .16; cross.add(arm);
    }
    tile.add(cross); field.scene.add(tile); tiles.push({tile,pad,cross});
  }
  return {
    pick(x,z) {
      return tiles.findIndex(({tile, key}) => {
        const dz = z - tile.position.z;
        // A roof projects onto the ground behind the footprint.
        return Math.abs(tile.position.x-x)<2.45 && dz > (key ? -4.6 : -2.55) && dz < 2.55;
      });
    },
    sync(city,selected) {
      city.plots.forEach((plot,i) => {
        const site = tiles[i], key = plot && city.faction+plot.type;
        if (site.key !== key) {
          if (site.mesh) site.tile.remove(site.mesh);
          if (plot) {
            if (!templates.has(key)) templates.set(key,house(plot.type,city.faction));
            site.mesh = templates.get(key).clone();
            site.tile.add(site.mesh);
          }
          site.key = key;
        }
        site.cross.visible = !plot;
        site.pad.material.color.set(i===selected ? '#ffcd58' : plot ? '#908566' : '#747452');
      });
      const waiting = muster(city).troops;
      const seen = new Set();
      waiting.forEach(({unit,front},i) => {
        const key = i + '-' + unit.id; seen.add(key);
        if (!reserve.has(key)) {
          const model = createUnitModel(unit.model,'player');
          model.rotation.y = Math.PI/2;
          line.add(model); reserve.set(key,model);
        }
        const model = reserve.get(key);
        model.position.set(-34 - Math.floor(i/7)*2 + (front?1:0),0,(i%7-3)*1.45);
        animateUnit(model,{id:key,unitId:unit.id,hp:unit.hp,maxHp:unit.hp,action:'idle'},0);
      });
      for (const [key,model] of reserve) if (!seen.has(key)) { line.remove(model); reserve.delete(key); }
    },
  };
}

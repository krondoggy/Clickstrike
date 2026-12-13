import * as THREE from '../vendor/three.module.js';
import { FIELD } from './board.js';
import { bridgeHeight } from '../src/render-motion.js';

const MAX = 144, TILE = 192, TAU = 2*Math.PI;
const tile = {blood:0,ichor:1,scorch:2,bone:3};

// One small texture for the entire match. Draw the ragged edges and isolated
// drops here so that each stain on the ground only needs one textured patch.
function paintAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE*2;
  const c = canvas.getContext('2d');
  let seed = 893;
  const r = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  function oval(x,y,w,h,a,color){
    c.fillStyle=color;
    c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill();
  }
  for (const [key,index] of Object.entries(tile)) {
    c.save();
    c.translate(TILE*(index%2+.5),TILE*(Math.floor(index/2)+.5));
    if (key==='blood'||key==='ichor') {
      const [edge,body,fresh,glint] = key==='blood'
        ? ['#460811','#840b17','#b20c18','#ee5542'] : ['#190d27','#402038','#742544','#c95c69'];
      for (let n=0;n<92;n++) {
        const a=r()*TAU, d=19+r()*63, w=1+r()**3*4.4;
        oval(Math.cos(a)*d,Math.sin(a)*d,w*(1+r()),w*.75,a,n%3?body:edge);
      }
      for (let n=0;n<21;n++) {
        const a=r()*TAU, d=28+r()*41;
        oval(Math.cos(a)*d*.56,Math.sin(a)*d*.56,d*.52,1+r()*4,a,body);
      }
      for (const [size,color] of [[1,edge],[.9,body],[.61,fresh]]) {
        c.fillStyle=color;c.beginPath();
        for (let j=0;j<84;j++) {
          const a=j*TAU/84, k=(32+Math.sin(a*5)*4+Math.sin(a*9)*3+r()*6)*size;
          c.lineTo(Math.cos(a)*k,Math.sin(a)*k);
        }
        c.fill();
      }
      for (let n=0;n<10;n++) oval(r()*40-20,r()*20-17,1+r()*4,.3+r()*.8,-.3,glint);
    } else {
      if (key==='scorch') {
        const soot=c.createRadialGradient(0,0,3,0,0,89);
        soot.addColorStop(0,'#160f0beb');soot.addColorStop(.55,'#301b13ad');soot.addColorStop(1,'#301b1300');
        c.fillStyle=soot;c.fillRect(-90,-90,180,180);
      }
      for(let j=0;j<(key==='scorch'?85:18);j++){
        const a=r()*TAU, d=r()*78, x=Math.cos(a)*d, y=Math.sin(a)*d;
        const w=1+r()*8;
        oval(x,y+2,w,2,a,'#160c0cab');
        oval(x,y,w,1+r()*2,a,key==='bone'?'#e2cca2':j%3?'#331f1699':'#140c08a1');
      }
    }
    c.restore();
  }
  return canvas;
}

// Batch all the transparent patches in one depth-tested draw, under models,
// rings and the bridge parapets. The extra row of vertices follows the crown.
export class Scars {
  constructor(scene) {
    this.list=[];
    this.atlas=paintAtlas();
    if (!scene) return;
    const map=new THREE.CanvasTexture(this.atlas);
    map.colorSpace=THREE.SRGBColorSpace;map.flipY=false;
    const g=this.geometry=new THREE.BufferGeometry(), indices=[];
    for (const [name,stride] of [['position',3],['color',4],['uv',2]]) {
      g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(MAX*9*stride),stride).setUsage(THREE.DynamicDrawUsage));
    }
    for (let n=0;n<MAX;n++) for(const j of [0,1,3,4]) {
      const v=9*n+j;
      indices.push(v,v+3,v+1,v+1,v+3,v+4);
    }
    g.setIndex(indices);g.setDrawRange(0,0);
    const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,vertexColors:true,
      transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));
    mesh.frustumCulled=false;mesh.renderOrder=-2;
    scene.add(mesh);
  }
  add(type,x,z,size,angle,time,life) {
    if(this.list.length>=MAX)this.list.shift();
    this.list.push({type,x,z,size,angle,time,life,stretch:.56+Math.random()*.32});
  }
  update(now,field) {
    this.list=this.list.filter(m=>now<m.time+m.life);
    const g=this.geometry;
    let count=0;
    for (const m of this.list) {
      const age=now-m.time;
      if (age<0) continue;
      const fade=Math.min(1,(m.life-age)/Math.min(5,m.life*.48));
      const wet=Math.max(.62,1-age*.054);
      const size=m.size*(field.reducedMotion?1:.54+.46*(1-Math.exp(-age*7)));
      const ox=tile[m.type]%2, oy=Math.floor(tile[m.type]/2);
      if (field.fallback) {
        const p=field.project(m.x,m.z), scale=field.viewWidth/field.width, ctx=field.ink;
        ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale,scale*.75);ctx.rotate(m.angle);
        ctx.globalAlpha=fade*.66;
        ctx.drawImage(this.atlas,ox*TILE,oy*TILE,TILE,TILE,-size/2,-size*m.stretch/2,size,size*m.stretch);
        ctx.restore();continue;
      }
      const cs=Math.cos(m.angle),sn=Math.sin(m.angle);
      const {position,uv,color}=g.attributes;
      for (let j=0;j<9;j++) {
        const v=count*9+j, a=j%3-1, b=Math.floor(j/3)-1;
        const x=m.x+size*.5*(cs*a-sn*b*m.stretch), z=m.z+size*.5*(sn*a+cs*b*m.stretch);
        position.setXYZ(v,x,bridgeHeight(x,z,FIELD.bridgeZ)+.017,z);
        uv.setXY(v,(ox+.5+a*.485)*.5,(oy+.5+b*.485)*.5);
        color.setXYZW(v,wet,wet,wet,fade*.93);
      }
      count++;
    }
    if (!g)return;
    g.setDrawRange(0,count*24);
    if (count)for(const attr of Object.values(g.attributes))attr.needsUpdate=true;
  }
}

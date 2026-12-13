import { FIELD } from './board.js';
import * as THREE from '../vendor/three.module.js';

const TAU=2*Math.PI;
const brass='#d5aa5b';

// A fine, repeating grain above the low-resolution terrain texture. Everything
// else, including the bridge and boot shadows, sits above this single plane.
function gravel(scene){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  let n=5938;
  const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
  for(let i=0;i<22000;i++){
    const x=rand()*512,y=rand()*512,r=rand()**5;
    if(r>.65){c.fillStyle='#ffe0af38';c.fillRect(x,y-1,2+r*3,r*2);}
    c.fillStyle=i%3?'#1a120f43':'#ffc99850';
    c.fillRect(x,y,1+r*4,.94+r*2.3);
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(10,FIELD.bridgeZ/9.3);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(184,FIELD.bridgeZ*2-.2),
    new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=-.096;mesh.renderOrder=-5;scene.add(mesh);
}

// A bronze compass inlaid in the crossing. Only acquired territory fills
// the full ring, using the same threshold as the gold bonus.
export function crossing(scene,world){
  gravel(scene);
  world.ring.visible=false;
  const art=document.createElement('canvas');art.width=art.height=512;
  const c=art.getContext('2d');c.translate(256,256);
  const circle=(radius,color,width)=>{
    c.beginPath();c.arc(0,0,radius,0,TAU);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  c.fillStyle='#1f2e3b99';c.beginPath();c.arc(0,0,218,0,TAU);c.fill();
  for(const r of [142,198,216]){
    circle(r,'#211913da',9);circle(r,brass,4);
  }
  for(let n=0;n<32;n++){
    c.rotate(TAU/32);
    c.fillStyle=n%4?'#f6d79eac':'#fff1b7';c.fillRect(-2,201,4,11);
    if(n%4!==0)continue;
    const reach=n%8?135:188;
    for(const d of [-1,1]){
      c.fillStyle=d>0?'#957040':'#f6d487';
      c.beginPath();c.moveTo(0,-reach);c.lineTo(32*d,-76);c.lineTo(0,-59);c.fill();
    }
  }
  circle(73,'#2f241b',14);circle(73,brass,6);
  c.beginPath();c.moveTo(-48,-26);c.lineTo(-24,-10);c.lineTo(0,-42);
  c.lineTo(24,-10);c.lineTo(48,-26);c.lineTo(34,19);c.lineTo(-34,19);c.closePath();
  c.fillStyle='#f2ce88';c.fill();c.fillRect(-34,25,68,8);
  const tex=new THREE.CanvasTexture(art);tex.colorSpace=THREE.SRGBColorSpace;
  const seal=new THREE.Mesh(new THREE.PlaneGeometry(6.9,6.9),
    new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:.76,depthWrite:false,toneMapped:false}));
  seal.position.y=.302;seal.rotation.x=-Math.PI/2;seal.renderOrder=-2;scene.add(seal);
  const arc=new THREE.Mesh(new THREE.RingGeometry(2.7,2.88,100,1,Math.PI/2),
    new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));
  arc.rotation.x=-Math.PI/2;arc.position.y=.316;arc.renderOrder=-1;scene.add(arc);
  return (control,t,contested)=>{
    const owned=Math.abs(control)>.7;
    arc.geometry.setDrawRange(0,6*(owned?100:Math.floor(Math.abs(control)*140)));
    arc.material.color.set(contested?'#e1bc75':control>0?'#60d4ff':'#ff7c62');
    arc.material.opacity=owned&&!contested?.86+.12*Math.cos(t*3):.82;
  };
}

export function drawSiege(field,structures,t,scale){
  if(scale<3)return;
  const c=field.ink;
  c.save();
  for(const b of structures){
    const hp=b.hp/b.maxHp;
    if(hp>.6||hp<=0||Math.abs(b.x-field.center.x)>field.width*.53+5)continue;
    const tower=b.kind==='tower',y=tower?4.55:6.1;
    const count=hp<.25?3:1;
    for(let j=0;j<count;j++){
      const x=b.x+(tower?.68:2.54)*Math.cos(j*2.1+b.z);
      const z=b.z+(tower?.86:2.18)*Math.sin(j*2.1+b.z);
      for(let k=0;k<7;k++){
        const a=(t*.48+k/7+j*.14)%1;
        const p=field.project(x+a*1.6+Math.sin(k)*.36,z,y+1+a*4.6);
        c.fillStyle='#302625';c.globalAlpha=.38*(1-a);
        c.beginPath();c.arc(p.x,p.y,scale*(.39+a*.97),0,TAU);c.fill();
      }
      c.globalCompositeOperation='lighter';
      field.glow(x,z,y,'#f85d15',scale*1.5,.63);
      for(let k=0;k<7;k++){
        const a=(t*1.28+k/7)%1;
        field.glow(x+Math.cos(k)*.34+a*.17,z,y+a*1.9,'#ff871f',scale*(.45-a*.38),.82-a*.55);
      }
      c.globalCompositeOperation='source-over';
    }
  }
  c.restore();
}

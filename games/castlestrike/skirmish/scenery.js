import * as THREE from '../vendor/three.module.js';
import { part, bakedMesh } from '../src/model-parts.js';

const TAU=2*Math.PI;
const brass='#d5aa5b',slate='#40414a',bone='#bfb398';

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
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(10,1);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(184,18.4),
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
  return (control,t)=>{
    const owned=Math.abs(control)>.7;
    arc.geometry.setDrawRange(0,6*(owned?100:Math.floor(Math.abs(control)*140)));
    arc.material.color.set(control>0?'#60d4ff':'#ff7c62');
    arc.material.opacity=owned?.86+.12*Math.cos(t*3):.82;
  };
}

export function dressFort(root,structure){
  const tower=structure.kind==='tower',p=[],trim=structure.team==='player'?'#256bb2':'#ac2e30';
  if(tower){
    // Tie the plain stone shaft into the ramparts with courses and buttresses.
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      const x=Math.sin(a),z=Math.cos(a);
      part(p,'box',k%2?bone:'#978675',x*1.03,.76,z*1.03,.39,1.24,.44,0,a);
      part(p,'box',slate,x*.852,3.03,z*.852,.24,.74,.12,0,a);
      part(p,'box',brass,x*.919,2.99,z*.919,.082,.43,.025,0,a);
      part(p,'box',trim,x*.97,2.08,z*.97,.54,.89,.095,0,a);
      part(p,'box',brass,x*1.03,2.08,z*1.03,.23,.23,.061,0,a,.785);
    }
    for(let i=1;i<=8;i++){
      const r=2.23-i*.074;
      part(p,'cylinder',i%3?slate:brass,0,i*.45,0,r,.071,r);
    }
    part(p,'cylinder',brass,0,4.12,0,2.58,.1,2.58);
    part(p,'cone',trim,0,5.65,0,2.9,1.94,2.9);
    part(p,'sphere',brass,0,6.6,0,.28,.34,.28);
    root.userData.flags[0].position.y=6.43;
  }else{
    for(const d of [-1,1]){
      for(const y of [2,5.47]){
        part(p,'box',slate,d*1.96,y,1.11,.56,.82,.17);
        part(p,'box','#ffc26a',d*1.96,y,1.23,.25,.51,.11);
      }
      for(let j=-2;j<=2;j++){
        const a=j*1.18;
        part(p,'box',trim,4.54*d,2.14,a,.19,1.97,.79);
        part(p,'box',brass,4.64*d,2.28,a,.085,.37,.37,.785);
      }
    }
  }
  root.add(bakedMesh(p));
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

import * as THREE from '../vendor/three.module.js';
import { part, bake } from '../src/model-parts.js';
import { UNIT_MAP } from '../src/data.js';

// Add trim to the animated limb itself. Share the upgraded geometry across
// troops, leaving the original mesh and the number of draw calls unchanged.
const fittings=new WeakMap();
const devices={
  alliance:['leaf','#ffe1a0'], horde:['fang','#ff864a'], undead:['fang','#daaaff'],
  grove:['leaf','#9ad56a'], storm:['bolt','#9bdeff'], oath:['shield','#f18069'],
};
function fitted(base,key,name,rank,branch,faction,compact){
  if(!fittings.has(base))fittings.set(base,new Map());
  const cache=fittings.get(base);
  if(cache.has(key))return cache.get(key);
  const trim=rank===2?'#c6d5e7':'#ffcf61';
  const [device,enamel]=devices[faction];
  const plate=compact?'facet':'armor';
  const gem=branch===2?'#ff7141':branch===1?'#76f5ff':'#d7eeff';
  const parts=[];
  base.computeBoundingBox();
  const {max,min}=base.boundingBox;
  const w=max.x-min.x;
  const shoulder=name.startsWith('arm');
  const hand=name.startsWith('hand');
  const result=base.clone();
  if(shoulder){
    const d=name==='armR'?1:-1;
    // Wrap just the crown of the pauldron so the team band stays exposed.
    const span=Math.min(w,1.07);
    part(parts,plate,trim,0,.233,0,span*1.1,.181,span*1.19,0,0,-d*.23);
    part(parts,plate,'#303047',0,.314,0,span*.89,.134,span*.99,0,0,-d*.23);
    if(rank===3){
      const lift=branch===2?.635:.5;
      const tilt=(device==='fang'?Math.PI:0)-d*.705;
      part(parts,device,trim,d*span*.46,.411,-.033,.56,lift,.155,-.26,d*.15,tilt);
      part(parts,device,enamel,d*span*.46,.411,.012,.387,lift*.82,.136,-.26,d*.15,tilt);
      part(parts,'rock',gem,d*span*.37,.272,.224,.228,.287,.271);
    }
  }else if(hand||name==='weapon'){
    // Refinish only metal. Keep cloth, enamel, hands and magic intact, and
    // keep bow tips and launchers aligned with their separate moving parts.
    const {color:c,finish}=result.attributes;
    const metal=new THREE.Color(trim);
    for(let i=0;finish&&i<c.count;i++){
      if(finish.getX(i)<.8||finish.getY(i)>0)continue;
      const tone=rank===3?.58:.34;
      const value=.43+.57*Math.max(c.getX(i),c.getY(i),c.getZ(i));
      c.setXYZ(i,c.getX(i)*(1-tone)+tone*value*metal.r,c.getY(i)*(1-tone)+tone*value*metal.g,c.getZ(i)*(1-tone)+tone*value*metal.b);
    }
    if(hand){
      part(parts,plate,trim,0,.01,0,.43,.22,.45);
      if(rank===3)part(parts,'rock',gem,0,.02,.225,.19,.2,.16);
    }else{
      for(const d of [-1,1])part(parts,plate,trim,d*w*.21,max.y*.76,0,.16,.24,1.2);
      part(parts,'rock',gem,0,max.y,.03,.5,.5,.68);
    }
  }else{
    // Beast, spider and flying rigs wear a ridged chanfron.
    const h=(max.y-min.y)*.39;
    part(parts,plate,trim,0,h,.23,w*1.06,.23,.59);
    if(rank===3){
      for(const d of [-1,1])part(parts,'cone',trim,d*w*.33,h+.26,.18,.19,.71,.25,-.37,0,-d*.39);
      part(parts,'rock',gem,0,h+.08,.56,.32,.42,.3);
    }
  }
  if(parts.length){
    // Some rigs carry a metal/glow channel in addition to vertex colors.
    const finish=p=>({metal:p.color===trim?.88:.17,light:p.color===gem?.38:0});
    const extra=bake(parts,base.attributes.finish?finish:undefined);
    for(const [key,a] of Object.entries(result.attributes)){
      const b=extra.attributes[key];
      const data=new Float32Array(a.array.length+b.array.length);
      data.set(a.array);data.set(b.array,a.array.length);
      result.setAttribute(key,new THREE.BufferAttribute(data,a.itemSize));
    }
    extra.dispose();
  }
  result.computeBoundingBox();result.computeBoundingSphere();
  cache.set(key,result);
  return result;
}

export function equip(root,{rank=1,branch=0}={}){
  const d=root.userData,key=rank*3+branch;
  if(d.gear===key)return;
  d.gear=key;
  const limbs=d.limbs;
  const names=limbs.armL?['armL','armR','handL','handR']:limbs.weapon?['weapon']:limbs.head?['head']:['beast'];
  for(const name of names){
    const limb=limbs[name];
    if(!limb)continue;
    const base=limb.userData.plain??=limb.geometry;
    limb.geometry=rank>=2?fitted(base,key,name,rank,branch,UNIT_MAP[d.model].faction,d.compact):base;
  }
}

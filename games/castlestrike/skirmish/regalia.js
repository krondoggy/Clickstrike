import * as THREE from '../vendor/three.module.js';
import { part, bake } from '../src/model-parts.js';

// Add trim to the animated limb itself. Share the upgraded geometry across
// troops, leaving the original mesh and the number of draw calls unchanged.
const fittings=new WeakMap();
function fitted(base,key,name,rank,branch){
  if(!fittings.has(base))fittings.set(base,new Map());
  const cache=fittings.get(base);
  if(cache.has(key))return cache.get(key);
  const trim=rank===2?'#e5c49f':'#ffcf61';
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
    part(parts,'armor',trim,0,.09,0,w*1.15,.26,w*1.27,0,0,-d*.23);
    part(parts,'armor','#41415a',0,.19,0,w*1.06,.24,w*1.16,0,0,-d*.23);
    if(rank===3){
      part(parts,'rock',gem,d*w*.44,.14,.17,.26,.31,.28);
      for(const z of [-.155,.15])part(parts,'cone',trim,d*.18,.4,z,.2,branch===2?.63:.39,.23,0,0,-d*.5);
    }
  }else if(hand||name==='weapon'){
    // Reforge the carried equipment along with its moving grip.
    const c=result.attributes.color;
    const metal=new THREE.Color(trim);
    for(let i=0;i<c.count;i++){
      const t=result.attributes.position.getY(i);
      if(hand&&Math.abs(t)<.22)continue;
      const tone=rank===3?.44:.24;
      c.setXYZ(i,c.getX(i)*(1-tone)+tone*metal.r,c.getY(i)*(1-tone)+tone*metal.g,c.getZ(i)*(1-tone)+tone*metal.b);
    }
    const size=rank===3?1.14:1.07;
    result.scale(size,size,size);
    if(hand){
      part(parts,'armor',trim,0,.01,0,.43,.22,.45);
      if(rank===3)part(parts,'rock',gem,0,.02,.225,.19,.2,.16);
    }else{
      for(const d of [-1,1])part(parts,'armor',trim,d*w*.21,max.y*.76,0,.16,.24,1.2);
      part(parts,'rock',gem,0,max.y,.03,.5,.5,.68);
    }
  }else{
    // Beast, spider and flying rigs wear a ridged chanfron.
    const h=(max.y-min.y)*.39;
    part(parts,'armor',trim,0,h,.23,w*1.06,.23,.59);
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
    limb.geometry=rank>=2?fitted(base,key,name,rank,branch):base;
  }
}

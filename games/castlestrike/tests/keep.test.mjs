import test from 'node:test';
import assert from 'node:assert/strict';
import { COLORS } from '../skirmish/lineup.js';
import * as THREE from '../vendor/three.module.js';
import { estate } from '../skirmish/board.js';
import { paintKeep, settlement } from '../skirmish/settlement.js';

// Exercise the panel's software renderer at the crest canvas resolution.
const size=160;
function portrait(level,trim){
  const ctx={
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData({data}){this.pixels=data;},
  };
  paintKeep({width:size,height:size,getContext:()=>ctx},level,trim);
  assert.ok(ctx.pixels,'Keep '+level+' should paint the canvas');
  return ctx.pixels;
}

test('Keep portraits show distinct tiers with visible commander colors and room for the full silhouette',()=>{
  const silhouettes=[];
  for(const level of [1,2,3]){
    const blue=portrait(level,COLORS[0]),red=portrait(level,COLORS[3]);
    const mask=new Uint8Array(size*size);
    let visible=0,marked=0;
    for(let i=0;i<mask.length;i++){
      const p=4*i;
      if(blue[p+3]!==255)continue; // Ignore the translucent ink outline.
      const x=i%size,y=Math.floor(i/size);
      if(x===0||x===size-1||y===0||y===size-1)assert.fail('Keep '+level+' touches the frame');
      mask[i]=1;
      visible++;
      if(blue[p+2]>blue[p]+20&&red[p]>red[p+2]+20)marked++;
    }
    assert.ok(visible>mask.length*.15,'Keep '+level+' should fill its crest');
    assert.ok(marked>visible*.002,'Keep '+level+' hides the commander colors');
    for(const [i,other] of silhouettes.entries()){
      const changed=mask.reduce((sum,pixel,j)=>sum+(pixel^other[j]),0);
      assert.ok(changed>visible*.03,'Keep '+level+' resembles Keep '+(i+1)+' in silhouette');
    }
    silhouettes.push(mask);
  }
});

test('Upgrading the Keep reuses the banner and a frozen clock holds its pose',()=>{
  const scene=new THREE.Group();
  const draw=settlement(scene,{x:-178,z:0},COLORS[0],estate);
  draw(1,0);
  const keep=scene.children.find(m=>m.visible&&m.position.x===estate.hall.x);
  const flag=keep.children.find(m=>m.geometry.attributes.position.usage===THREE.DynamicDrawUsage);
  const initial=keep.geometry,start=flag.position.y;
  const cloth=flag.geometry.attributes.position,pose=cloth.array.slice();
  draw(1,.3);
  assert.notDeepEqual(cloth.array,pose);
  const frozen=cloth.array.slice(),version=cloth.version;
  draw(3,.3);
  assert.notEqual(keep.geometry,initial);
  assert.ok(flag.position.y>start);
  assert.deepEqual(cloth.array,frozen);
  assert.equal(cloth.version,version);
  draw(1,0);
  assert.equal(keep.geometry,initial);
  assert.equal(flag.position.y,start);
  assert.deepEqual(cloth.array,pose);
});

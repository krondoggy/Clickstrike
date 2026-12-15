import test from 'node:test';
import assert from 'node:assert/strict';
import { RenderBudget } from '../skirmish/render-budget.js';
import { createUnitModel, setUnitDetail } from '../src/unit-models.js';
import { UNIT_MAP } from '../src/data.js';
import { equip } from '../skirmish/regalia.js';
import { WarField } from '../skirmish/theatre.js';
import { syncInstances } from '../src/combat-effects.js';
import * as THREE from '../vendor/three.module.js';

function sample(budget,frames,ms){
  let changes=0;
  for(let i=0;i<frames;i++)if(budget.observe(ms))changes++;
  return changes;
}

test('Auto tolerates stalls, lowers resolution for sustained slow frames and recovers gradually',()=>{
  const budget=new RenderBudget('unrecognized');
  assert.equal(budget.mode,'auto');
  const ratio=()=>budget.ratio(1440,580,2);
  const before=ratio();
  assert.equal(sample(budget,1,5000),0);
  assert.equal(sample(budget,120,16.7),0);
  budget.reset();
  assert.equal(sample(budget,25,40),0);
  assert.equal(sample(budget,25,40),1);
  assert.ok(ratio()<before);
  assert.equal(sample(budget,300,16.7),0);
  assert.equal(sample(budget,300,16.7),1);
  assert.equal(ratio(),before);
});

test('Graphics caps pixel count on dense displays, respects manual selection and smaller devices',()=>{
  const phone=new RenderBudget('auto',true);
  assert.ok(phone.ratio(390,480,3)<=1.3);
  assert.equal(sample(phone,1200,16.7),0);
  assert.equal(sample(phone,120,50),1);
  assert.equal(phone.ratio(390,480,3),1);
  phone.select('high');
  assert.equal(sample(phone,300,60),0);
  assert.equal(phone.ratio(390,480,3),1.6);
  phone.select('performance');
  assert.equal(sample(phone,1200,16.7),0);
  assert.ok(phone.ratio(3840,2160,2)**2*3840*2160<=720001);
  assert.ok(phone.ratio(640,400,1)<=1);
});

test('Auto reacts to repeated stalls quickly, and also catches sustained 45 Hz rendering',()=>{
  const budget=new RenderBudget('auto');
  assert.equal(sample(budget,9,64),0);
  assert.equal(sample(budget,1,16),0);
  assert.equal(sample(budget,10,64),1);
  assert.equal(budget.tier,1);
  assert.equal(sample(budget,100,1000/45),1);
  assert.equal(budget.tier,0);
});

test('Off-screen effects leave room for impacts and shots crossing the view',()=>{
  const field=Object.assign(Object.create(WarField.prototype),{
    width:40,viewWidth:1000,viewHeight:500,center:{x:130,z:12},
  });
  assert.equal(field._effectInView({x:0,z:0,tx:14,tz:0}),false);
  assert.equal(field._effectInView({x:130,z:90,tx:130,tz:100}),false);
  assert.equal(field._effectInView({x:130,z:12}),true);
  assert.equal(field._effectInView({x:90,z:12,tx:171,tz:12}),true);
});

test('Only occupied marker and health bar instances are uploaded',()=>{
  const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial(),512);
  mesh.setColorAt(0,new THREE.Color());
  syncInstances(mesh,32);
  syncInstances(mesh,3);
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:0,count:48}]);
  assert.deepEqual(mesh.instanceColor.updateRanges,[{start:0,count:9}]);
  syncInstances(mesh,0);
  assert.equal(mesh.instanceMatrix.version,2);
  assert.equal(mesh.visible,false);
  syncInstances(mesh,1);
  assert.equal(mesh.visible,true);
});

test('Compact troops preserve the full skeleton and promoted gear for every unit type',()=>{
  let full=0,small=0,distant=0;
  for(const {model} of Object.values(UNIT_MAP)){
    const normal=createUnitModel(model),compact=createUnitModel(model,'player',true);
    assert.deepEqual(Object.keys(compact.userData.limbs),Object.keys(normal.userData.limbs));
    assert.equal(compact.userData.height,normal.userData.height);
    const joint=normal.userData.joints[0],base=joint.geometry;
    equip(normal,{rank:3,branch:1});
    setUnitDetail(normal,true);
    assert.equal(normal.userData.joints[0],joint);
    assert.equal(joint.geometry,compact.userData.joints[0].geometry);
    equip(normal,{rank:3,branch:1});
    setUnitDetail(normal,false);
    assert.equal(joint.geometry,base);
    equip(compact,{rank:3,branch:1});
    equip(compact,{rank:1});
    for(const joint of normal.userData.joints){
      const other=compact.userData.limbs[joint.name];
      assert.deepEqual(other.position,joint.position);
      full+=joint.geometry.attributes.position.count;
      small+=other.geometry.attributes.position.count;
      assert.equal(other.geometry.attributes.position.count,other.geometry.attributes.finish.count);
    }
    setUnitDetail(compact,'distant');
    equip(compact,{rank:3,branch:2});
    equip(compact,{rank:1});
    for(const joint of compact.userData.joints){
      assert.deepEqual(joint.position,normal.userData.limbs[joint.name].position);
      distant+=joint.geometry.attributes.position.count;
      assert.equal(joint.geometry.attributes.position.count,joint.geometry.attributes.finish.count);
    }
  }
  assert.ok(small<full*.65,'compact figures save at least 35% of vertices');
  assert.ok(distant<small*.8,'distant figures save at least another 20%');
});

test('Auto climbs to full resolution on a large desktop screen once frames stay fast',()=>{
  const desk=new RenderBudget('auto');
  const ratio=()=>desk.ratio(3440,894,1);
  assert.equal(desk.tier,2);
  assert.ok(ratio()<.75,'starts below native on an ultrawide');
  assert.equal(sample(desk,2500,4.2),1);
  assert.equal(desk.tier,3);
  assert.ok(ratio()>.95,'reaches native resolution');
  desk.reset();
  assert.equal(sample(desk,50,40),1);
  assert.equal(desk.tier,2);
});

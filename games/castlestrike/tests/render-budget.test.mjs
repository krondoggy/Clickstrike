import test from 'node:test';
import assert from 'node:assert/strict';
import { RenderBudget } from '../skirmish/render-budget.js';
import { createUnitModel, setUnitDetail } from '../src/unit-models.js';
import { UNIT_MAP } from '../src/data.js';
import { equip } from '../skirmish/regalia.js';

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

test('Compact troops preserve the full skeleton and promoted gear for every unit type',()=>{
  let full=0,small=0;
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
  }
  assert.ok(small<full*.65,'compact figures save at least 35% of vertices');
});

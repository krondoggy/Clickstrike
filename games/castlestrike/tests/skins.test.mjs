import test from 'node:test';
import assert from 'node:assert/strict';
import { UNIT_MAP } from '../src/data.js';
import { createUnitModel } from '../src/unit-models.js';

test('each unit keeps its geometry, surface data and distinct team colors across sides',()=>{
  for(const id of Object.keys(UNIT_MAP)){
    const [ally,enemy]=['player','enemy'].map(team=>createUnitModel(id,team).userData.joints);
    assert.equal(ally.length,enemy.length,id);
    let teamColor=false;
    for(const [i,joint] of ally.entries()){
      const {position,color,finish}=joint.geometry.attributes;
      const other=enemy[i].geometry.attributes;
      assert.equal(position.count,other.position.count,id);
      assert.equal(finish.count,position.count,id);
      assert.equal(finish.itemSize,2,id);
      assert.ok(finish.array.every(Number.isFinite),id);
      assert.ok(color.array.every(Number.isFinite),id);
      teamColor ||= color.array.some((v,k)=>v!==other.color.array[k]);
    }
    assert.ok(teamColor,id);
  }
});

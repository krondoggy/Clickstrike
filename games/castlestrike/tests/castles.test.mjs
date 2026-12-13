import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCastle, animateFlags } from '../src/world-model.js';

for(const team of ['player','enemy'])for(const small of [true,false]){
  test(team+' '+(small?'tower':'keep')+' shares masonry but animates pennants independently',()=>{
    const fort=makeCastle(team,small),other=makeCastle(team,small);
    const body=fort.children[0],g=body.geometry;
    assert.equal(g,other.children[0].geometry);
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.equal(g.attributes.finish.count,g.attributes.position.count);
    const {flags,height}=fort.userData;
    assert.equal(flags.length,small?1:3);
    animateFlags(flags,1.2);
    for(const [i,group] of flags.entries()){
      const cloth=group.userData.flag.geometry.attributes.position;
      const next=other.userData.flags[i].userData;
      assert.notDeepEqual(cloth.array,group.userData.original);
      assert.deepEqual(next.flag.geometry.attributes.position.array,next.original);
      assert.ok(group.position.y+group.scale.y*2.94<height);
      for(let n=0;n<cloth.count;n++){
        if(cloth.getX(n)===0)assert.equal(Math.abs(cloth.getZ(n)),0);
      }
    }
  });
}

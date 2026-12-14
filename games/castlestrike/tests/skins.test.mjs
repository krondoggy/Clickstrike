import test from 'node:test';
import assert from 'node:assert/strict';
import { UNIT_MAP } from '../src/data.js';
import { animateUnit, createUnitModel } from '../src/unit-models.js';
import { miniature } from '../src/figure-view.js';

// Render at battlefield scale with the game's own software rasterizer. Fix the
// random breathing phase so an idle pose cannot distinguish identical models.
function battlefieldView(){
  const size=80,data=new Uint8ClampedArray(size*size*4);
  const ctx={createImageData:()=>({data}),putImageData(){}};
  const paint=miniature({width:size,height:size,getContext:()=>ctx});
  return root=>{
    root.userData.phase=0;
    root.rotation.y=1.045;
    animateUnit(root,{action:'idle'},0,true);
    if(root.userData.type==='flying')root.position.y-=3;
    paint(root,.473,11,60);
    return data.slice();
  };
}

for(const compact of [false,true]){
  const detail=compact?'compact':'full';
  test(detail+' units have matching team geometry, valid surfaces and bounded triangle counts',()=>{
    const roster=Object.values(UNIT_MAP);
    // Allow extra geometry for mounted units while bounding a mixed army.
    const average=compact?2000:5000;
    let total=0;
    for(const {id,model} of roster){
      const [ally,enemy]=['player','enemy'].map(team=>createUnitModel(model,team,compact).userData.joints);
      assert.equal(ally.length,enemy.length,id);
      let triangles=0;
      for(const [i,joint] of ally.entries()){
        const {position,normal,color,finish}=joint.geometry.attributes;
        const other=enemy[i].geometry.attributes;
        assert.deepEqual(position.array,other.position.array,id);
        assert.equal(position.count%3,0,id);
        for(const attr of [position,normal,color,finish,other.color,other.finish]){
          assert.equal(attr.count,position.count,id);
          assert.ok(attr.array.every(Number.isFinite),id);
        }
        assert.equal(finish.itemSize,2,id);
        triangles+=position.count/3;
      }
      assert.ok(triangles<=average*2,id+' has '+triangles+' triangles');
      total+=triangles;
    }
    assert.ok(total<=average*roster.length,'average triangles per unit '+total/roster.length);
  });

  test(detail+' units have visible team colors and distinct silhouettes across factions',()=>{
    const render=battlefieldView(),silhouettes=new Map();
    for(const {id,model} of Object.values(UNIT_MAP)){
      const [ally,enemy]=['player','enemy'].map(team=>render(createUnitModel(model,team,compact)));
      const mask=new Uint8Array(ally.length/4);
      let visible=0,team=0;
      for(let i=0;i<ally.length;i+=4){
        if(!ally[i+3])continue;
        mask[i/4]=1;
        visible++;
        if(ally[i+2]>ally[i]+20&&enemy[i]>enemy[i+2]+20)team++;
      }
      assert.ok(visible>100,id+' should fill its miniature');
      assert.ok(team>=3,id+' needs a visible blue/red team mark');
      // Compare coverage without color. Ignore tiny rasterization differences.
      for(const [other,previous] of silhouettes){
        let changed=0,union=0;
        for(let i=0;i<mask.length;i++){
          changed+=mask[i]^previous[i];
          union+=mask[i]|previous[i];
        }
        assert.ok(changed>=union*.04,id+' and '+other+' have nearly identical silhouettes');
      }
      silhouettes.set(id,mask);
    }
  });
}

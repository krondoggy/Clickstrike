import test from 'node:test';
import assert from 'node:assert/strict';
import { UNIT_MAP } from '../src/data.js';
import { animateUnit, createUnitModel } from '../src/unit-models.js';
import { canvasFigures, miniature } from '../src/figure-view.js';
import { equip } from '../skirmish/regalia.js';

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

// Keep the sprite dimensions and animation sampling in the production path.
// Capture the game's pixel buffer as it copies the scratch surface into a pose.
function spriteView(t,compact){
  const previous=globalThis.document;
  t.after(()=>{
    if(previous===undefined)delete globalThis.document;
    else globalThis.document=previous;
  });
  globalThis.document={createElement:()=>({
    getContext(){return this;},
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData({data}){this.pixels=data;},
    drawImage(source){this.pixels=source.pixels.slice();},
  })};
  const draw=canvasFigures(compact);
  const ctx={save(){},translate(){},scale(){},restore(){},drawImage(sprite){this.sprite=sprite;}};
  return (spec,team,motion)=>{
    draw(ctx,spec,{team,motion},{x:0,y:0},17,motion.walk ? .59 : 0,false);
    return ctx.sprite;
  };
}

const teamMark=(ally,enemy,i)=>ally[i+2]>ally[i]+20&&enemy[i]>enemy[i+2]+20;

test('rank trim preserves team paint and the alignment of moving equipment',()=>{
  for(const model of ['footman','archer','quarrel','priest','ballista']){
    const root=createUnitModel(model),limbs=root.userData.limbs;
    const piece=limbs.weapon||limbs.handL;
    const {position,color,finish}=piece.geometry.attributes;
    for(const rank of [2,3]){
      equip(root,{rank,branch:1});
      const next=piece.geometry.attributes;
      assert.deepEqual(next.position.array.subarray(0,position.array.length),position.array,model);
      for(let i=0;i<color.count;i++){
        if(finish.getX(i)>=.8&&!finish.getY(i))continue;
        for(let j=3*i;j<3*i+3;j++)assert.equal(next.color.array[j],color.array[j],model);
      }
    }
  }
});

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
        if(teamMark(ally,enemy,i))team++;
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

  test(detail+' animated battlefield sprites stay in frame and retain team colors',t=>{
    const render=spriteView(t,compact);
    // The wing roots fold during windup. Long swings and diving wings reach
    // the right and bottom edges at contact and in the next two frames.
    const poses={march:{walk:1},windup:{attack:.25},contact:{attack:.44},
      swing:{attack:.5},dive:{attack:7/12}};
    for(const spec of Object.values(UNIT_MAP)){
      const idle=render(spec,'player',{}).pixels;
      for(const [pose,motion] of Object.entries(poses)){
        const {pixels:a,width,height}=render(spec,'player',motion);
        const b=render(spec,'enemy',motion).pixels;
        const name=spec.id+' '+pose;
        let changed=0,mark=0;
        for(let i=0;i<a.length;i+=4){
          if(a[i+3]!==idle[i+3])changed++;
          if(!a[i+3])continue;
          const x=(i/4)%width,y=Math.floor(i/4/width);
          if(x===0||x===width-1||y===0||y===height-1)assert.fail(name+' clips at sprite edge');
          if(teamMark(a,b,i))mark++;
        }
        assert.ok(changed>10,name+' should move the silhouette');
        assert.ok(mark>=12,name+' hides its team colors');
      }
    }
  });
}

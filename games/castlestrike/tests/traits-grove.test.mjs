import test from 'node:test';
import assert from 'node:assert/strict';
import { groveTraits as grove } from '../src/traits-grove.js';

const unit=(id,x=0,patch={})=>({id,unitId:id,x,z:0,team:'enemy',hp:100,maxHp:100,rootTime:0,...patch});
const caster=()=>unit('caster',0,{team:'player'});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function field(...units){
  return {
    distance,enemy:team=>team==='player'?'enemy':'player',def:t=>t,
    nearby:(from,team,r,air=true)=>units.filter(t=>t.team===team&&t.hp>0&&
      (air||t.role!=='flying')&&distance(from,t)<=r),
    healGroup(source,group,n){for(const t of group)t.hp=Math.min(t.hp+n,t.maxHp);},
    applyControl(t,kind,duration){t[kind+'Time']=duration;},
    applyStatus(t,key,n,duration){t[key]=[n,duration];},
    ward(source,t,n,seconds){t.ward=[n,seconds];},
    abilityHits:[],effect(){},
  };
}

test('Oakheart braces and its third hit sets up a stronger Green touch',()=>{
  const horse=unit('horse',4,{role:'cavalry'}),ally=unit('wounded',1,{team:'player',hp:5});
  const druid=caster(),tools=field(druid,ally,horse);
  const p={target:horse,damage:100,attack:{attackNumber:2}};
  assert.equal(grove.oak.cancelsCharge,true);
  grove.oak.strike(p,[],tools);
  assert.equal(p.damage,140);
  assert.equal(p.control,undefined);
  grove.druid.activate(druid,horse,tools);
  assert.equal(ally.hp,60);
  p.attack.attackNumber++;
  grove.oak.strike(p,[],tools);
  assert.equal(p.control,'root');
  tools.applyControl(horse,p.control,p.duration);
  ally.hp=5;
  assert.equal(grove.druid.activate(druid,horse,tools),true);
  assert.equal(ally.hp,95);
  ally.hp=100;
  assert.equal(grove.druid.activate(druid,horse,tools),false);
});

test('Burr shells entangle the direct victim and slow splash victims, spreading Thorn sap once',()=>{
  const source=caster(),target=unit('main'),near=unit('near',2),far=unit('far',3);
  const tools=field(far,near,target);
  grove.dryad.impact({source,target},20,tools);
  assert.equal(near.poisons,undefined);
  grove.briarshot.impact({source,target,main:true},20,tools);
  grove.briarshot.impact({source,target:near,main:false},20,tools);
  assert.equal(target.rootTime,1);
  assert.deepEqual(near.slows,[.3,3]);
  grove.dryad.impact({source,target},20,tools);
  assert.deepEqual(near.poisons,[4,4]);
  assert.equal(far.poisons,undefined);
});

test('Nightcat prefers isolated prey while a wounded Briarhide thrives in a crowd',()=>{
  const source=caster(),target=unit('prey',1),ally=unit('pack',2,{role:'flying'});
  source.hp=10;
  const tools=field(target,ally);
  grove.nightcat.impact({source,target},50,tools);
  assert.equal(source.hp,34);
  ally.role='frontline';
  grove.nightcat.impact({source,target},50,tools);
  assert.equal(source.hp,42);
  const p={source,target,damage:100,attack:{fury:true}};
  grove.briarhide.strike(p,[],field(target,ally,unit('a'),unit('b')));
  assert.equal(p.damage,148);
});

test('Moon dust strips haste on repeat hits and Silent wings rewards distance',()=>{
  const target=unit('air',7,{role:'flying',curseTime:0,hasteTime:5,rallyTime:2}),source=caster();
  grove.moth.impact({target});
  assert.deepEqual([target.curseTime,target.hasteTime],[4,5]);
  grove.moth.impact({target});
  assert.deepEqual([target.hasteTime,target.rallyTime],[0,0]);
  const p={source,target,damage:100};
  grove.owl.strike(p,[],field());
  assert.equal(p.damage,125);
  assert.equal(grove.owl.guard(source,target),.85);
  target.x=6;
  assert.equal(grove.owl.guard(source,target),1);
});

test('Star seeds leap from the last hit, never double back and favor weaker targets',()=>{
  const source=caster(),target=unit('main',0),a=unit('a',3,{hp:30}),b=unit('b',6,{hp:15,rootTime:1});
  const packets=[];
  grove.sylva.strike({source,target,damage:100,type:'magic'},packets,field(target,b,unit('healthy',1),a));
  assert.deepEqual(packets.map(p=>[p.target.id,p.damage]),[['a',45],['b',75]]);
});

test('Spore cloud ignores flyers, pulses only in range and caps wards from poisoned foes',()=>{
  const u=caster(),air=unit('bird',1,{role:'flying'}),far=unit('far',4);
  assert.equal(grove.spore.activate(u,far,field(air,far)),false);
  const tools=field(air,far,...['a','b','c','d'].map(id=>unit(id,2,{poisonTime:1})));
  assert.equal(grove.spore.activate(u,far,tools),true);
  assert.deepEqual(tools.abilityHits.map(p=>p.damage),[20,20,20,20]);
  assert.deepEqual(u.ward,[36,3]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { teams, resume, TROOPS } from '../skirmish/lineup.js';
import { HOUSE_COST, HOUSE_SIZE, MAX_HOUSES, MAX_CREW, population, populationLimit,
  canDismissPeasant, workerPose, gather, tripTicks } from '../skirmish/frontier.js';

const create=()=>teams({frontier:true});
const leader=g=>g.state.muster.leaders[0];
function fund(g,gold=10000,lumber=10000){
  g.state.gold=leader(g).gold=gold;
  leader(g).lumber=lumber;
}
function order(g,type,params={}){
  const result=g.command({type,...params});
  assert.ok(result.ok,result.message);
}
function reject(g,type,params={}){
  const before=g.serialize();
  assert.equal(g.command({type,...params}).ok,false);
  assert.equal(g.serialize(),before);
}

test('One initial house per commander. Additional homes cost both resources and protect the first hire',()=>{
  const g=create(),l=leader(g);
  assert.deepEqual(HOUSE_COST,{gold:100,lumber:50});
  for(const owner of g.state.muster.leaders){
    assert.equal(owner.houses,1);
    assert.equal(population(owner),0);
    assert.equal(populationLimit(owner),10);
  }
  fund(g,175,49);reject(g,'house');
  fund(g,174,50);reject(g,'house');
  fund(g,175,50);order(g,'house');
  assert.deepEqual([l.houses,populationLimit(l),g.state.gold,l.gold,l.lumber],[2,20,75,75,0]);
  assert.equal(g.state.muster.ledger.rows[0].spent,100);
  assert.deepEqual(g.state.muster.log,[{type:'house',tick:0}]);
  for(const ai of g.state.muster.leaders.slice(1))assert.equal(ai.houses,1);
  order(g,'hire',{job:'gold'});
  g.update(19.9);
  assert.equal(g.state.gold,8);
  reject(teams(),'house');
});

test('The cap counts peasants and formation slots once through moves, promotions, waves and dismissals',()=>{
  const g=create(),l=leader(g);
  fund(g);
  for(let i=0;i<9;i++)order(g,'hire',{job:'gold'});
  order(g,'recruit',{id:'footman',slot:1});
  assert.equal(population(l),10);
  reject(g,'recruit',{id:'footman',slot:2});
  reject(g,'hire',{job:'lumber'});
  reject(g,'dismissPeasant');
  order(g,'move',{slot:1,to:2});
  order(g,'upgrade',{slot:2});
  order(g,'assign',{job:'lumber'});
  order(g,'refundPeasant');
  assert.equal(population(l),9);
  order(g,'recruit',{id:'footman',slot:1});
  g.update(35);
  assert.equal(l.sent,2);
  assert.equal(population(l),10);
  order(g,'sell',{slot:1});
  assert.equal(population(l),9);
  order(g,'hire',{job:'lumber'});
  order(g,'house');
  order(g,'recruit',{id:'footman',slot:3});
  assert.equal(population(l),11);
  assert.equal(resume(g.serialize()).serialize(),g.serialize());
});

test('Old saves receive just enough houses. Explicit invalid capacity is rejected',()=>{
  const g=create();
  fund(g);
  for(let j=0;j<3;j++)order(g,'house');
  for(let slot=0;slot<11;slot++)order(g,'recruit',{id:'footman',slot});
  for(let i=0;i<10;i++)order(g,'hire',{job:'lumber'});
  const save=JSON.parse(g.serialize());
  for(const l of save.muster.leaders)delete l.houses;
  const restored=resume(save);
  assert.deepEqual(restored.state.muster.leaders.map(l=>l.houses),[3,1,1,1,1,1]);
  assert.equal(population(leader(restored)),21);
  assert.equal(restored.state.gold,g.state.gold);
  for(const value of [null,-1,0,2,3.5,MAX_HOUSES+1,'5']){
    const bad=JSON.parse(g.serialize());
    bad.muster.leaders[0].houses=value;
    assert.throws(()=>resume(bad));
  }
});

test('A full 60-person save can grow to 100 residents and march a full formation',()=>{
  const g=create();
  fund(g);
  while(leader(g).houses<6)order(g,'house');
  for(let slot=0;slot<48;slot++)order(g,'recruit',{id:'footman',slot});
  for(let i=0;i<12;i++)order(g,'hire',{job:'gold'});
  const restored=resume(g.serialize()),l=leader(restored);
  assert.equal(population(l),60);
  reject(restored,'hire',{job:'lumber'});
  for(let house=7;house<=10;house++){
    order(restored,'house');
    assert.equal(populationLimit(l),house*10);
    for(let i=0;i<10;i++)order(restored,'hire',{job:'lumber'});
  }
  assert.equal(population(l),100);
  reject(restored,'hire',{job:'gold'});
  restored.update(35);
  assert.equal(l.sent,48);
  assert.equal(population(l),100);
  assert.equal(resume(restored.serialize()).serialize(),restored.serialize());
});

test('A maximum-size workforce can free a slot for a troop after the refund window',()=>{
  const g=create(),l=leader(g);
  fund(g);
  while(l.houses<MAX_HOUSES)order(g,'house');
  reject(g,'house');
  assert.equal(populationLimit(l),100);
  for(let i=0;i<MAX_CREW;i++)order(g,'hire',{job:'gold'});
  reject(g,'hire',{job:'gold'});
  reject(g,'dismissPeasant');
  g.update(36);
  assert.ok(canDismissPeasant(l,false));
  const before=l.gold;
  order(g,'dismissPeasant');
  assert.equal(l.gold,before);
  assert.equal(population(l),99);
  reject(g,'dismissPeasant');
  order(g,'recruit',{id:'footman',slot:0});
  assert.equal(population(l),100);
  assert.equal(resume(g.serialize()).serialize(),g.serialize());
});

test('Additional worker groups have distinct stops and preserve the original pace',()=>{
  for(const job of ['gold','lumber']){
    const starts=new Set(),ends=new Set();
    for(let i=0;i<MAX_CREW;i++){
      const l={gold:0,lumber:0,peasants:Array.from({length:i+1},()=>({job,site:job,distance:0,work:0}))};
      const pose=()=>workerPose(l.peasants[i],i);
      const start=pose();
      starts.add(start.x+'/'+start.z);
      const duration=tripTicks(job,i);
      assert.ok(duration>=190&&duration<=230);
      for(let tick=1;tick<duration;tick++){
        gather(l,tick);
        if(pose().working)break;
      }
      const end=pose();
      assert.ok(end.working);
      ends.add(end.x+'/'+end.z);
    }
    assert.equal(starts.size,MAX_CREW);
    assert.equal(ends.size,MAX_CREW);
  }
});

test('AI commanders pay for housing when their shared population reaches the limit',()=>{
  const g=create();
  for(const l of g.state.muster.leaders.slice(1)){
    l.peasants=Array.from({length:6},(_,j)=>({site:j?'gold':'lumber',job:j?'gold':'lumber',distance:0,work:0}));
    for(let j=0;j<4;j++)l.slots[j]={id:TROOPS[l.faction][0].id,rank:1};
    assert.equal(population(l),HOUSE_SIZE);
  }
  g.update(.1);
  for(const [i,l] of g.state.muster.leaders.entries()){
    if(!i){assert.equal(l.houses,1);continue;}
    assert.deepEqual([l.houses,l.gold,l.lumber],[2,200,50]);
    assert.equal(g.state.muster.ledger.rows[i].spent,100);
  }
  assert.equal(resume(g.serialize()).serialize(),g.serialize());
});

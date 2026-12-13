import test from 'node:test';
import assert from 'node:assert/strict';
import { teams, resume, KEY, FACTION, TROOPS, earnings, bridgeState } from '../skirmish/lineup.js';
import { FRONTIER_KEY, workers, lumberPrice, MAX_CREW, output, workerPose, remaining, loaded, tripTicks, gather, YIELD } from '../skirmish/frontier.js';
import { estate, estates, ESTATE_WIDTH, ESTATE_DEPTH } from '../skirmish/board.js';

const create=()=>teams({frontier:true});
const captain=g=>g.state.muster.leaders[0];
const purse=g=>[g.state.gold,captain(g).lumber];
const order=(g,type,params={})=>{
  const result=g.command({type,...params});
  assert.equal(result.ok,true,result.message);
};
function launch(g){
  order(g,'recruit',{id:'footman',slot:0});
  order(g,'start');
}

test('Skirmish and Frontier keep their own economies and commands',()=>{
  assert.notEqual(FRONTIER_KEY,KEY);
  const plain=teams(),trial=create();
  assert.equal(plain.command({type:'hire',job:'gold'}).ok,false);
  assert.equal(captain(plain).peasants,undefined);
  assert.equal(earnings(plain.state,0),40);
  order(plain,'mine',{site:0});
  assert.equal(earnings(plain.state,0),47);
  assert.equal(trial.command({type:'mine',site:0}).ok,false);
  assert.equal(trial.command({type:'hire',job:'ore'}).ok,false);
  assert.deepEqual(purse(trial),[300,100]);
  assert.equal(new Set(trial.state.muster.leaders.map(l=>l.peasants)).size,6);
  for(const l of trial.state.muster.leaders){
    assert.equal(workers(l,'gold'),3);
    assert.equal(workers(l,'lumber'),1);
    assert.equal(output(l,'lumber'),11);
  }
});

test('All 60 recruits cost both resources and return the full price in preparation',()=>{
  for(const faction of FACTION){
    const g=teams({faction,frontier:true}),l=captain(g);
    g.state.gold=l.gold=l.lumber=2000;l.keep=3;
    for(const {id,cost} of TROOPS[faction]){
      const wood=lumberPrice(id);
      assert.ok(Number.isInteger(wood)&&wood>0);
      order(g,'recruit',{id,slot:3});
      assert.deepEqual(purse(g),[2000-cost,2000-wood]);
      order(g,'sell',{slot:3});
      assert.deepEqual(purse(g),[2000,2000]);
    }
  }
});

test('Failed recruitment spends neither resource, promotions cost gold and late sales refund 75%',()=>{
  const g=create(),l=captain(g);
  l.lumber=19;
  assert.match(g.command({type:'recruit',slot:0,id:'footman'}).message,/lumber/);
  assert.deepEqual(purse(g),[300,19]);
  l.lumber=100;
  order(g,'recruit',{slot:0,id:'footman',point:{x:1,z:2}});
  assert.equal(g.command({type:'recruit',slot:1,id:'footman',point:{x:1,z:2}}).ok,false);
  assert.deepEqual(purse(g),[205,80]);
  order(g,'upgrade',{slot:0});
  assert.deepEqual(purse(g),[138,80]);
  order(g,'start');
  order(g,'sell',{slot:0});
  assert.deepEqual(purse(g),[259,95]);
});

test('All six keeps have room for long, separate routes to the mines and woods',()=>{
  assert.equal(estates.length,6);
  for(const [i,a] of estates.entries())for(const b of estates.slice(i+1)){
    assert.ok(Math.abs(a.x-b.x)>=ESTATE_WIDTH||Math.abs(a.z-b.z)>=ESTATE_DEPTH);
  }
  for(const site of [estate.mine0,estate.mine1]){
    assert.ok(estate.hall.x-site.x>=48);
    assert.ok(Math.abs(site.z)<ESTATE_DEPTH/2);
  }
});

test('Every route counts down through travel, gathering and hauling, paying once at the keep',()=>{
  for(const job of ['gold','lumber'])for(let i=0;i<MAX_CREW;i++){
    const p={site:job,job,distance:0,work:0},l={gold:0,lumber:0,peasants:Array.from({length:i+1},()=>({...p}))};
    l.peasants[i]=p;
    const start=workerPose(p,i),ticks=tripTicks(job,i);
    assert.ok(ticks>=190&&ticks<=230);
    let worked=false,carried=false;
    for(let t=0;t<ticks;t++){
      const pose=workerPose(p,i);
      assert.equal(remaining(p,i),ticks-t);
      if(pose.working){
        assert.ok(Math.hypot(pose.x-start.x,pose.z-start.z)>37);
        worked=true;
      }
      if(pose.returning){assert.ok(worked&&p.distance>0);carried=true;}
      l.gold+=gather(l,t+1);
      const due=l.peasants.reduce((sum,_,j)=>sum+Math.floor((t+1)/tripTicks(job,j))*YIELD[job],0);
      assert.equal(l[job],due);
    }
    assert.ok(carried);
    assert.deepEqual(workerPose(p,i),start);
  }
});

test('Peasants finish the current delivery before switching jobs, even after pausing and reloading',()=>{
  const g=create();
  order(g,'hire',{job:'lumber'});
  g.update(40);
  assert.deepEqual(purse(g),[225,100]);
  order(g,'refundPeasant');
  assert.equal(g.command({type:'refundPeasant'}).ok,false);
  launch(g);
  g.update(9.9);
  const miner=captain(g).peasants[2];
  assert.equal(workerPose(miner,2).working,true);
  g.update(10.5);
  assert.equal(loaded(miner),true);
  assert.equal(remaining(miner,2),1);
  assert.equal(captain(g).delivery,undefined);
  assert.deepEqual(purse(g),[205,80]);
  order(g,'assign',{job:'lumber'});
  assert.deepEqual([miner.site,miner.job],['gold','lumber']);
  g.togglePause();g.update(20);g.togglePause();
  assert.deepEqual(purse(g),[205,80]);
  const saved=resume(g.serialize());
  for(const match of [saved,g]){
    match.update(.1);
    assert.deepEqual(purse(match),[231,80]);
    assert.deepEqual(captain(match).delivery,{tick:205,gold:26,lumber:0});
    assert.deepEqual(captain(match).peasants[2],{site:'lumber',job:'lumber',distance:0,work:0});
    assert.equal(match.state.stats.goldEarned,26);
    assert.equal(match.state.muster.ledger.rows[0].earned,26);
    match.update(1.1);assert.deepEqual(purse(match),[231,104]);
    match.update(1.4);assert.deepEqual(purse(match),[283,104]);
  }
  assert.equal(saved.serialize(),g.serialize());
});

test('Mid-battle hires start a full trip of their own and cannot be refunded',()=>{
  const g=create();
  launch(g);g.update(1);
  order(g,'hire',{job:'gold'});
  assert.equal(g.command({type:'refundPeasant'}).ok,false);
  g.update((tripTicks('gold',4)-1)/10);assert.deepEqual(purse(g),[156,104]);
  g.update(.1);assert.deepEqual(purse(g),[182,104]);
});

test('Saves from the original timed harvest retain progress without granting an early payout',()=>{
  const g=create();
  launch(g);g.update(9.9);
  const raw=JSON.parse(g.serialize());
  for(const l of raw.muster.leaders)l.peasants=l.peasants.map(({job})=>({job,since:0}));
  const saved=resume(raw);
  assert.deepEqual(purse(saved),purse(g));
  assert.ok(captain(saved).peasants.every(loaded));
  saved.update(.2);assert.deepEqual(purse(saved),[205,80]);
  saved.update(.1);assert.deepEqual(purse(saved),[283,104]);
});

test('Worker caps, single-resource crews and malformed saves',()=>{
  const g=create(),l=captain(g);
  g.state.gold=l.gold=1000;
  while(l.peasants.length<MAX_CREW)order(g,'hire',{job:'lumber'});
  assert.equal(g.command({type:'hire',job:'gold'}).ok,false);
  while(workers(l,'gold'))order(g,'assign',{job:'lumber'});
  assert.equal(g.command({type:'assign',job:'lumber'}).ok,false);
  launch(g);const gold=l.gold;
  g.update(10);
  assert.deepEqual(purse(g),[gold,80]);
  g.update(11.6);
  assert.deepEqual(purse(g),[gold,320]);
  order(g,'assign',{job:'gold'});
  assert.equal(earnings(g.state,0),13);
  for(const change of [l=>l.lumber=-1,l=>l.peasants.push(l.peasants[0]),l=>l.peasants[0].job='mine',
    l=>l.peasants[0].distance=-1,l=>l.peasants[0].distance=50000,l=>l.peasants[0].work=30,
    l=>l.peasants[0].site='ore',l=>l.delivery.tick=999,
    l=>l.peasants[0].since=101,l=>l.mines[0]=1]){
    const raw=JSON.parse(g.serialize());change(raw.muster.leaders[0]);
    assert.throws(()=>resume(raw));
  }
});

test('Bridge income supplements deliveries only when uncontested',()=>{
  const g=create(),s=g.state;
  launch(g);g.update(9.9);s.control=.95;
  const gold=s.gold;
  g.update(.1);
  assert.equal(s.gold,gold+4);
  for(const u of s.units)Object.assign(u,{x:0,z:0});
  assert.equal(bridgeState(s).contested,true);
  assert.equal(earnings(s,0),36);
});

test('All five AI commanders expand independently and continue to deploy on the Skirmish clock',()=>{
  const g=create(),s=g.state;
  launch(g);g.update(35);
  assert.equal(s.wave,2);
  for(let i=0;i<6;i++)g.update(45);
  assert.equal(s.wave,9);
  for(const l of s.muster.leaders.slice(1)){
    assert.ok(l.peasants.length>4&&l.peasants.length<=MAX_CREW);
    assert.ok(l.keep>=2&&l.sent>2&&l.gold>=0&&l.lumber>=0);
    assert.deepEqual(l.mines,[0,0]);
  }
  assert.equal(resume(g.serialize()).serialize(),g.serialize());
});

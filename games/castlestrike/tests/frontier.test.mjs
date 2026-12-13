import test from 'node:test';
import assert from 'node:assert/strict';
import { teams, resume, KEY, FACTION, TROOPS, earnings, bridgeState, timeToWave, timeToTurn } from '../skirmish/lineup.js';
import { FRONTIER_KEY, workers, lumberPrice, MAX_CREW, output, workerPose, remaining, loaded, tripTicks, gather, YIELD, foundKeep } from '../skirmish/frontier.js';
import { estate, estates, ESTATE_WIDTH, ESTATE_DEPTH } from '../skirmish/board.js';

const create=()=>teams({frontier:true});
const captain=g=>g.state.muster.leaders[0];
const purse=g=>[g.state.gold,captain(g).lumber];
const order=(g,type,params={})=>{
  const result=g.command({type,...params});
  assert.equal(result.ok,true,result.message);
};
const placeGuard=g=>order(g,'recruit',{id:'footman',slot:0});

test('Skirmish and Frontier keep their own economies and commands',()=>{
  assert.notEqual(FRONTIER_KEY,KEY);
  const plain=teams(),trial=create();
  plain.update(40);
  assert.equal(plain.state.status,'preparation');
  assert.equal(plain.command({type:'start'}).ok,false);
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

test('The first pair marches automatically at 35 seconds, even with an empty formation',()=>{
  const g=create(),s=g.state;
  assert.equal(s.status,'playing');
  assert.equal(s.muster.timedStart,true);
  assert.equal(s.wave,0);
  assert.equal(timeToWave(s),35);
  assert.equal(timeToTurn(s),35);
  assert.equal(g.command({type:'start'}).ok,false);
  assert.equal(g.togglePause().ok,false);
  g.update(34.9);
  assert.equal(s.units.length,0);
  assert.equal(s.wave,0);
  assert.equal(timeToWave(s),.1);
  assert.deepEqual(purse(g),[378,124]);
  const saved=resume(g.serialize());
  for(const match of [g,saved]){
    const state=match.state;
    match.update(.1);
    assert.equal(state.wave,1);
    assert.equal(state.stats.waves,1);
    assert.equal(captain(match).sent,0);
    assert.ok(state.muster.leaders[3].sent>0);
    assert.equal(timeToWave(state),35);
    assert.equal(timeToTurn(state),105);
    assert.equal(match.togglePause().ok,true);
    const paused=match.serialize();
    match.update(20);
    assert.equal(match.serialize(),paused);
    assert.equal(match.togglePause().ok,true);
    match.update(35);
    assert.equal(state.wave,2);
    assert.ok(state.muster.leaders[1].sent>0&&state.muster.leaders[4].sent>0);
  }
  assert.equal(g.serialize(),saved.serialize());
});

test('Troops placed during the countdown join wave one without starting it early',()=>{
  const g=create();
  g.update(34.9);
  placeGuard(g);
  assert.equal(g.command({type:'start'}).ok,false);
  order(g,'sell',{slot:0});
  assert.deepEqual(purse(g),[378,124]);
  placeGuard(g);
  assert.equal(captain(g).sent,0);
  g.update(.1);
  assert.equal(g.state.wave,1);
  assert.equal(captain(g).sent,1);
  assert.equal(g.state.units.find(u=>u.commander===0).unitId,'footman');
});

test('All 60 recruits cost both resources and return the full price before the first wave',()=>{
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
  g.update(35);
  assert.deepEqual(purse(g),[216,104]);
  order(g,'sell',{slot:0});
  assert.deepEqual(purse(g),[337,119]);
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

test('Immediate hires gather during the countdown and lose refund eligibility on their own first delivery',()=>{
  const g=create();
  order(g,'hire',{job:'lumber'});
  assert.deepEqual(purse(g),[225,100]);
  g.update(.1);
  assert.ok(captain(g).peasants.every(p=>p.distance>0));
  g.update((tripTicks('lumber',4)-2)/10);
  assert.deepEqual(purse(g),[251,100]);
  const early=resume(g.serialize());
  order(early,'refundPeasant');
  assert.deepEqual(purse(early),[326,100]);
  assert.equal(early.command({type:'refundPeasant'}).ok,false);
  g.update(.1);
  assert.deepEqual(purse(g),[251,124]);
  assert.equal(g.state.wave,0);
  assert.equal(g.command({type:'refundPeasant'}).ok,false);
  const saved=resume(g.serialize());
  assert.equal(saved.command({type:'refundPeasant'}).ok,false);
  assert.deepEqual(purse(saved),[251,124]);
});

test('The first wave ends refunds even for a new hire still on the road',()=>{
  const g=create();
  g.update(34);
  order(g,'hire',{job:'gold'});
  g.update(1);
  assert.equal(g.command({type:'refundPeasant'}).ok,false);
  assert.equal(captain(g).peasants.length,5);
});

test('Peasants finish the current delivery before switching jobs, even after reloading during the countdown',()=>{
  const g=create();
  placeGuard(g);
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
  placeGuard(g);g.update(36);
  order(g,'hire',{job:'gold'});
  assert.equal(g.command({type:'refundPeasant'}).ok,false);
  g.update((tripTicks('gold',4)-1)/10);assert.deepEqual(purse(g),[286,128]);
  g.update(.1);assert.deepEqual(purse(g),[312,128]);
});

test('Older Frontier setup saves keep their purchases and start the countdown once',()=>{
  const g=create();
  placeGuard(g);order(g,'hire',{job:'lumber'});
  const raw=JSON.parse(g.serialize());
  delete raw.muster.timedStart;
  raw.status='preparation';
  const saved=resume(raw);
  assert.equal(saved.state.muster.timedStart,true);
  assert.equal(saved.state.status,'playing');
  assert.deepEqual(purse(saved),[130,80]);
  assert.equal(captain(saved).peasants.length,5);
  saved.update(17);
  const again=resume(saved.serialize());
  assert.equal(timeToWave(again.state),18);
  again.update(18);
  assert.equal(again.state.wave,1);
  assert.equal(captain(again).sent,1);
});

test('Opening saves reject a paused clock, a premature wave or an invalid mode marker',()=>{
  const g=create();
  g.update(12);
  for(const mutate of [s=>s.paused=true,s=>s.wave=1,s=>s.muster.timedStart='yes']){
    const raw=JSON.parse(g.serialize());
    mutate(raw);
    assert.throws(()=>resume(raw));
  }
  const plain=JSON.parse(teams().serialize());
  plain.muster.timedStart=true;
  assert.throws(()=>resume(plain));
});

// Build a pre-countdown save with real fighters, a march ledger and turn
// order from the original manual launch shared with Skirmish.
function legacyBattle(){
  const g=teams();
  placeGuard(g);
  order(g,'start');
  const raw=JSON.parse(g.serialize());
  raw.muster.frontier=true;
  for(const [i,l] of raw.muster.leaders.entries()){
    foundKeep(l);
    for(const p of l.slots)if(p)l.lumber-=lumberPrice(p.id);
    const {march}=raw.muster.ledger.rows[i];
    if(march)march.lumber=output(l,'lumber');
  }
  return resume(raw);
}

test('Already launched Frontier saves stay on the original rotation across reloads',()=>{
  const g=legacyBattle();
  g.update(34.9);
  const saved=resume(g.serialize());
  assert.equal(saved.state.wave,1);
  assert.equal(captain(saved).sent,1);
  assert.equal(timeToTurn(saved.state,1),.1);
  saved.update(.1);
  assert.equal(saved.state.wave,2);
  assert.equal(captain(saved).sent,1);
  assert.ok(saved.state.muster.leaders[1].sent>0);
  assert.equal(resume(saved.serialize()).serialize(),saved.serialize());
});

test('Saves from the original timed harvest retain progress without granting an early payout',()=>{
  const g=legacyBattle();
  g.update(9.9);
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
  placeGuard(g);const gold=l.gold;
  g.update(10);
  assert.deepEqual(purse(g),[gold,80]);
  g.update(11.6);
  assert.deepEqual(purse(g),[gold,320]);
  order(g,'assign',{job:'gold'});
  assert.equal(earnings(g.state,0),13);
  for(const change of [l=>l.lumber=-1,l=>l.peasants.push(l.peasants[0]),l=>l.peasants[0].job='mine',
    l=>l.peasants[0].distance=-1,l=>l.peasants[0].distance=50000,l=>l.peasants[0].work=30,
    l=>l.peasants[0].site='ore',l=>l.peasants[4].delivered='yes',l=>l.delivery.tick=999,
    l=>l.peasants[0].since=101,l=>l.mines[0]=1]){
    const raw=JSON.parse(g.serialize());change(raw.muster.leaders[0]);
    assert.throws(()=>resume(raw));
  }
});

test('Bridge income supplements deliveries only when uncontested',()=>{
  const g=create(),s=g.state;
  placeGuard(g);g.update(39.9);s.control=.95;
  const gold=s.gold;
  g.update(.1);
  assert.equal(s.gold,gold+4);
  for(const u of s.units)Object.assign(u,{x:0,z:0});
  assert.equal(bridgeState(s).contested,true);
  assert.equal(earnings(s,0),36);
});

test('All five AI commanders expand independently and continue to deploy on the Skirmish clock',()=>{
  const g=create(),s=g.state;
  placeGuard(g);g.update(35);
  assert.equal(s.wave,1);
  for(let i=0;i<6;i++)g.update(45);
  assert.equal(s.wave,8);
  for(const l of s.muster.leaders.slice(1)){
    assert.ok(l.peasants.length>4&&l.peasants.length<=MAX_CREW);
    assert.ok(l.keep>=2&&l.sent>2&&l.gold>=0&&l.lumber>=0);
    assert.deepEqual(l.mines,[0,0]);
  }
  assert.equal(resume(g.serialize()).serialize(),g.serialize());
});

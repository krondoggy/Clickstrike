import test from 'node:test';
import assert from 'node:assert/strict';
import { teams, resume, position, previewPosition, covered, earnings, timeToWave, timeToTurn, nextPair } from '../skirmish/lineup.js';
import { createGame, restoreGame } from '../src/engine.js';

const act = (g,type,args={}) => {
  const result=g.command({type,...args});
  assert.equal(result.ok,true,result.message);
};
const line = g => g.state.muster.leaders[0].slots;
const recruits = g => {
  act(g,'recruit',{id:'footman',slot:9});
  act(g,'recruit',{id:'archer',slot:6});
};

test('Three safe allied camps feed one mirrored lane with two tower lines per team',()=>{
  const s=teams().state;
  assert.equal(s.structures.length,10);
  for(const side of ['player','enemy']){
    const structures=s.structures.filter(b=>b.team===side);
    assert.equal(structures.filter(b=>b.kind==='castle').length,1);
    assert.equal(structures[0].x,side==='player'?-66:66);
    assert.deepEqual(structures.slice(1).map(b=>[Math.abs(b.x),b.z]),[[31,-7],[31,7],[54,-7],[54,7]]);
  }
  const cells=new Set();
  for(let i=0;i<3;i++)for(let j=0;j<15;j++){
    const p=previewPosition(i,j);
    assert.ok(Math.abs(p.z)>14&&p.x<0);
    cells.add(p.x+'/'+p.z);
    assert.deepEqual(position(i,j),position(0,j));
    assert.equal(position(i+3,j).x,-position(i,j).x);
    assert.equal(position(i+3,j).z,position(i,j).z);
  }
  assert.equal(cells.size,45);
});

test('Each commander pays independently and only the first pair marches at launch',()=>{
  const g=teams(),s=g.state;
  const leaders=s.muster.leaders;
  assert.equal(leaders.length,6);
  assert.equal(g.command({type:'start'}).ok,false);
  assert.equal(g.command({type:'recruit',id:'grunt',slot:0}).ok,false);
  assert.equal(g.command({type:'recruit',id:'gryphon',slot:0}).ok,false);
  assert.equal(g.command({type:'recruit',id:'footman',slot:15}).ok,false);
  const others=structuredClone(leaders.slice(1));
  recruits(g);
  assert.equal(s.gold,90);
  assert.deepEqual(leaders.slice(1),others);
  assert.equal(covered(line(g),6),true);
  act(g,'move',{slot:6,to:9});
  assert.equal(covered(line(g),9),false);
  act(g,'move',{slot:6,to:9});
  act(g,'start');
  assert.equal(s.wave,1);
  assert.deepEqual(leaders.map(l=>l.sent),[2,0,0,2,0,0]);
  for (const u of s.units) {
    assert.equal(u.team,u.commander<3?'player':'enemy');
    assert.deepEqual({x:u.x,z:u.z},position(u.commander,u.slot));
    assert.equal(u.unitId,leaders[u.commander].slots[u.slot].id);
  }
  const [guard,ranger]=s.units.filter(u=>!u.commander);
  assert.equal(ranger.shield,70);
  assert.equal(ranger.escortUntil,30);
  const gap=guard.x-ranger.x;
  g.update(1);
  assert.ok(guard.x>position(0,9).x);
  assert.ok(Math.abs(guard.x-ranger.x-gap)<.001);
  assert.equal(guard.z,ranger.z);
});

test('Automatic turns rotate every 35s and purchases wait for the owner’s turn at 105s',()=>{
  const g=teams(),s=g.state;
  recruits(g);act(g,'start');
  const ranger=s.units.find(u=>!u.commander&&u.slot===6);
  act(g,'move',{slot:6,to:1});
  act(g,'upgrade',{slot:1});
  assert.equal(covered(line(g),1),false);
  assert.equal(ranger.rank,1);
  assert.equal(ranger.slot,6);
  assert.equal(ranger.shield,70);
  assert.equal(timeToTurn(s),105);
  assert.equal(nextPair(s),1);
  g.update(34.9);
  assert.equal(s.wave,1);
  assert.equal(timeToWave(s),.1);
  g.update(.1);
  assert.equal(s.wave,2);
  assert.equal(timeToWave(s),35);
  assert.equal(timeToTurn(s),70);
  assert.equal(nextPair(s),2);
  const sent=()=>s.muster.leaders.map(l=>l.sent);
  const second=sent();
  assert.ok(second[1]>0&&second[4]>0);
  assert.deepEqual([second[0],second[2],second[3],second[5]],[2,0,2,0]);
  g.update(35);
  assert.equal(nextPair(s),0);
  assert.ok(sent()[2]>0&&sent()[5]>0);
  assert.equal(sent()[1],second[1]);
  assert.equal(sent()[0],2);
  g.update(35);
  assert.equal(s.wave,4);
  const next=s.units.find(u=>!u.commander&&u.slot===1);
  assert.ok(next);
  assert.equal(next.rank,2);
  assert.equal(next.maxHp,Math.round(ranger.maxHp*1.32));
  assert.equal(next.shield,0);
  assert.equal(s.muster.leaders[0].sent,4);
  assert.ok(s.muster.leaders.some(l=>l.plan>2));
});

test('Mine locations are refundable before combat and the river can be cut off',()=>{
  const g=teams({faction:'horde'}),s=g.state;
  assert.equal(g.command({type:'mine',site:2}).ok,false);
  act(g,'mine',{site:0});
  act(g,'mine',{site:1});
  assert.equal(s.gold,25);
  act(g,'mine',{site:0});
  assert.equal(s.gold,145);
  act(g,'recruit',{id:'grunt',slot:8});act(g,'start');
  assert.equal(earnings(s,0),53);
  assert.equal(earnings(s,1),43);
  g.update(10);
  assert.equal(s.gold,103);
  const enemy=s.units.find(u=>u.team==='enemy');
  enemy.x=-20;enemy.z=5;
  assert.equal(earnings(s,0),40);
  enemy.z=-6;
  assert.equal(earnings(s,0),53);
  g.update(40);
  act(g,'mine',{site:1});
  assert.equal(s.muster.mines.player[1],2);
  assert.equal(g.command({type:'mine',site:1}).ok,false);
});

test('The bridge pays the whole team without damaging structures at wave launch',()=>{
  const g=teams(),s=g.state;
  recruits(g);act(g,'start');g.update(34.9);
  s.control=.96;
  assert.deepEqual([0,1,2,3,4,5].map(i=>earnings(s,i)),[44,44,44,40,40,40]);
  const hp=s.structures.map(b=>b.hp);
  g.togglePause();g.update(10);
  assert.equal(s.wave,1);
  g.togglePause();g.update(.1);
  assert.equal(s.wave,2);
  assert.equal(s.muster.pulse,undefined);
  assert.deepEqual(s.structures.map(b=>b.hp),hp);
});

test('A castle can be reached beyond the old boundary. Only its destruction ends a long game',()=>{
  const g=teams(),s=g.state;
  recruits(g);act(g,'start');
  s.time=999;s.muster.tick=9990;s.wave=29;s.stats.waves=29;s.control=-1;
  const castle=s.structures.find(b=>b.id==='enemy-castle');
  for(const b of s.structures)if(b.kind==='tower')b.hp=0;
  const guard=s.units[0];s.units=[guard];
  guard.x=58;guard.z=0;guard.formed=false;
  g.update(1);
  assert.equal(castle.hp,castle.maxHp);
  assert.equal(s.structures[0].hp,9200);
  assert.equal(s.status,'playing');
  assert.ok(guard.x>59);
  g.update(1);
  assert.ok(guard.x>60);
  const saved=resume(g.serialize());
  const target=saved.state.structures.find(b=>b.id==='enemy-castle');
  target.hp=1;
  saved.update(4);
  assert.equal(saved.state.status,'victory');
  assert.equal(target.hp,0);
});

test('Old simultaneous wave saves keep their purchases, troops and existing damage',()=>{
  const g=teams();
  recruits(g);act(g,'start');g.update(1);
  const s=JSON.parse(g.serialize());
  s.muster.version=2;
  s.structures=s.structures.filter(b=>!b.id.includes('inner'));
  for(const b of s.structures){
    b.x=Math.sign(b.x)*(b.kind==='castle'?44:35);
    if(b.kind==='tower'){b.maxHp=3250;b.hp=1625;}
  }
  for(const u of s.units)u.rankZ=(Math.floor(u.slot/5)-1)*2;
  const migrated=resume(s);
  assert.equal(migrated.state.structures.length,10);
  assert.equal(migrated.state.structures[1].hp,1100);
  assert.deepEqual(migrated.state.muster.leaders,s.muster.leaders);
  assert.equal(migrated.state.units.length,s.units.length);
  assert.equal(resume(migrated.serialize()).serialize(),migrated.serialize());
});

test('Save, resume and replay preserve future decisions and reject malformed or unrelated saves',()=>{
  const g=teams({difficulty:'hard',seed:321});
  recruits(g);
  act(g,'start');g.update(10);
  act(g,'mine',{site:0});
  const save=g.serialize(),restored=resume(save);
  g.update(36);restored.update(36);
  assert.equal(restored.serialize(),g.serialize());
  assert.throws(()=>restoreGame(save));
  assert.throws(()=>resume(createGame().serialize()));
  for (const corrupt of [
    s=>s.muster.leaders.pop(),s=>s.muster.leaders[0].slots[6].rank=5,
    s=>s.units[0].commander=9,s=>s.muster.mines.player[0]=3,s=>s.muster.tick++,
    s=>s.structures.pop(),s=>s.structures[3].x++,s=>s.structures[0].team='enemy',
  ]) {
    const state=JSON.parse(save);corrupt(state);
    assert.throws(()=>resume(JSON.stringify(state)));
  }
  const replay=teams({difficulty:'hard',seed:321});
  for(const entry of g.state.muster.log){
    replay.update((entry.tick-replay.state.muster.tick)/10);
    assert.ok(replay.command(entry).ok);
  }
  replay.update(36);
  assert.equal(replay.serialize(),g.serialize());
});

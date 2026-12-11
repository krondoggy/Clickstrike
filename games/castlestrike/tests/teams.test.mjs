import test from 'node:test';
import assert from 'node:assert/strict';
import { teams, resume, position, covered, earnings, timeToWave } from '../skirmish/lineup.js';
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

test('Each of the six commanders pays for and deploys an independent formation',()=>{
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
  assert.deepEqual(leaders.map(l=>l.sent),[2,2,2,2,2,2]);
  for (const u of s.units) {
    assert.equal(u.team,u.commander<3?'player':'enemy');
    assert.deepEqual({x:u.x,z:u.z},position(u.commander,u.slot));
    assert.equal(u.unitId,leaders[u.commander].slots[u.slot].id);
  }
  const [guard,ranger]=s.units.filter(u=>!u.commander);
  assert.equal(ranger.shield,70);
  assert.equal(ranger.escortUntil,19);
  const gap=guard.x-ranger.x;
  g.update(1);
  assert.ok(guard.x>-19.4);
  assert.ok(Math.abs(guard.x-ranger.x-gap)<.001);
  assert.equal(guard.z,ranger.z);
});

test('Editing and promoting only affect later waves, which launch automatically',()=>{
  const g=teams(),s=g.state;
  recruits(g);act(g,'start');
  const ranger=s.units.find(u=>!u.commander&&u.slot===6);
  act(g,'move',{slot:6,to:1});
  act(g,'upgrade',{slot:1});
  assert.equal(covered(line(g),1),false);
  assert.equal(ranger.rank,1);
  assert.equal(ranger.slot,6);
  assert.equal(ranger.shield,70);
  g.update(23.9);
  assert.equal(s.wave,1);
  assert.equal(timeToWave(s),.1);
  g.update(.1);
  assert.equal(s.wave,2);
  assert.equal(timeToWave(s),24);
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

test('The crossing hits a tower at wave launch and respects a held pause',()=>{
  const g=teams(),s=g.state;
  recruits(g);act(g,'start');g.update(23.9);
  const tower=s.structures.find(b=>b.kind==='tower'&&b.team==='enemy');
  const hp=tower.hp;
  s.control=.96;
  g.togglePause();g.update(10);
  assert.equal(s.wave,1);
  g.togglePause();g.update(.1);
  assert.equal(s.muster.pulse.kind,'tower');
  assert.equal(s.muster.pulse.at,24);
  assert.equal(tower.hp,hp-720);
});

test('Save, resume and replay preserve future decisions and reject malformed or unrelated saves',()=>{
  const g=teams({difficulty:'hard',seed:321});
  recruits(g);
  act(g,'start');g.update(10);
  act(g,'mine',{site:0});
  const save=g.serialize(),restored=resume(save);
  g.update(16);restored.update(16);
  assert.equal(restored.serialize(),g.serialize());
  assert.throws(()=>restoreGame(save));
  assert.throws(()=>resume(createGame().serialize()));
  for (const corrupt of [
    s=>s.muster.leaders.pop(),s=>s.muster.leaders[0].slots[6].rank=5,
    s=>s.units[0].commander=9,s=>s.muster.mines.player[0]=3,s=>s.muster.tick++,
  ]) {
    const state=JSON.parse(save);corrupt(state);
    assert.throws(()=>resume(JSON.stringify(state)));
  }
  const replay=teams({difficulty:'hard',seed:321});
  for(const entry of g.state.muster.log){
    replay.update((entry.tick-replay.state.muster.tick)/10);
    assert.ok(replay.command(entry).ok);
  }
  replay.update(16);
  assert.equal(replay.serialize(),g.serialize());
});

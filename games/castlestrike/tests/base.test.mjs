import test from 'node:test';
import assert from 'node:assert/strict';
import { teams,resume,earnings,TROOPS,unlock,FACTION,covered } from '../skirmish/lineup.js';
import { works,previewPosition,position,oldSlot } from '../skirmish/board.js';
import { pack } from '../skirmish/armies.js';
import { legacyCamp } from './legacy-camp.mjs';

const order=(g,type,params={})=>g.command({type,...params}).ok;
function funded(faction='alliance'){
  const g=teams({faction});
  g.state.gold=g.state.muster.leaders[0].gold=12000;
  return g;
}

test('The right edge leads each eight-wide rank, and both sides deploy all 48 squares',()=>{
  const g=funded(),s=g.state,enemy=s.muster.leaders[3];
  for(let i=0;i<48;i++){
    assert.ok(order(g,'recruit',{slot:i,id:'footman'}));
    enemy.slots[i]={id:TROOPS[enemy.faction][0].id,rank:1};
  }
  assert.ok(Object.values(works).every(building=>building.x<previewPosition(0,0).x));
  assert.ok(previewPosition(0,0).x<previewPosition(0,5).x);
  assert.ok(position(0,0).x<position(0,5).x);
  assert.ok(position(3,0).x>position(3,5).x);
  assert.ok(!order(g,'move',{slot:47,to:48}));
  assert.ok(order(g,'start'));
  for(const i of [0,3]){
    const wave=s.units.filter(u=>u.commander===i);
    assert.equal(new Set(wave.map(u=>u.slot)).size,48);
    assert.deepEqual(wave.slice(0,8).map(u=>u.slot),[5,11,17,23,29,35,41,47]);
    assert.equal(new Set(wave.map(u=>u.z)).size,8);
    assert.equal(new Set(wave.map(u=>u.x)).size,6);
  }
  g.update(10);
  assert.ok(s.units.every(u=>u.formed&&Math.abs(u.x)<62));
  assert.equal(resume(g.serialize()).serialize(),g.serialize());
});

test('Sunwall and Pack Hunt use the final file and never wrap around a row edge',()=>{
  const slots=Array(48).fill(null);
  slots[42]={id:'archer'};slots[47]={id:'footman'};slots[41]={id:'archer'};
  assert.ok(covered(slots,42));assert.ok(!covered(slots,41));
  slots[42]={id:'grunt'};slots[47]={id:'headhunter'};slots[41]={id:'grunt'};
  assert.ok(pack(slots,42)&&pack(slots,47));assert.ok(!pack(slots,41));
});

test('Each faction buys two keep tiers, opening the Armory then Academy only for that commander',()=>{
  for(const faction of FACTION){
    const g=funded(faction),s=g.state,[l,...others]=s.muster.leaders,before=structuredClone(others);
    const byTier=tier=>TROOPS[faction].filter(d=>unlock(d)===tier);
    assert.deepEqual([1,2,3].map(n=>byTier(n).length),[4,4,2]);
    const id=byTier(1)[0].id;
    assert.ok(order(g,'recruit',{slot:47,id}));
    const tech={tech:'power'};
    assert.ok(!order(g,'forge',tech));assert.ok(!order(g,'skill',{id}));
    for(const d of [...byTier(2),...byTier(3)])assert.ok(!order(g,'recruit',{id:d.id,slot:1}));
    const bank=s.gold;
    assert.ok(order(g,'keep'));assert.equal(s.gold,bank-320);assert.equal(l.keep,2);
    assert.ok(order(g,'forge',tech));assert.ok(!order(g,'skill',{id}));
    for(const [slot,d] of byTier(2).entries())assert.ok(order(g,'recruit',{id:d.id,slot}));
    for(const d of byTier(3))assert.ok(!order(g,'recruit',{id:d.id,slot:4}));
    const gold=s.gold;
    assert.ok(order(g,'keep'));assert.equal(s.gold,gold-540);assert.equal(l.keep,3);
    assert.ok(!order(g,'keep'));assert.ok(order(g,'skill',{id}));
    for(const [j,d] of byTier(3).entries())assert.ok(order(g,'recruit',{id:d.id,slot:j+byTier(2).length}));
    assert.deepEqual(others,before);
    assert.equal(resume(g.serialize()).serialize(),g.serialize());
    const replay=funded(faction);
    for(const entry of s.muster.log)assert.ok(replay.command(entry).ok);
    assert.equal(replay.serialize(),g.serialize());
    for(const corrupt of [a=>a.keep=2,a=>a.keep=4,a=>a.mines=[1],a=>a.slots.pop()]){
      const invalid=JSON.parse(g.serialize());corrupt(invalid.muster.leaders[0]);assert.throws(()=>resume(invalid));
    }
  }
});

test('Wave numbers do not unlock recruits and AI bases spend their own mine income',()=>{
  const g=teams(),s=g.state,[l,...others]=s.muster.leaders;
  assert.ok(!order(g,'keep'));
  assert.ok(order(g,'mine',{site:1}));assert.ok(order(g,'recruit',{slot:23,id:'footman'}));
  assert.equal(earnings(s,0),53);assert.equal(earnings(s,1),40);
  assert.ok(order(g,'start'));
  for(let i=0;i<4;i++)g.update(55);
  assert.ok(s.wave>=6&&s.gold>860);assert.equal(l.keep,1);
  assert.ok(!order(g,'recruit',{slot:42,id:'gryphon'}));
  assert.ok(!order(g,'forge',{tech:'power'}));assert.ok(!order(g,'skill',{id:'footman'}));
  assert.ok(others.every(a=>a.mines!==l.mines&&a.mines[0]===1));
  assert.ok(others.some(a=>a.keep===2));
  assert.ok(order(g,'keep'));assert.ok(order(g,'keep'));
  assert.ok(order(g,'recruit',{slot:42,id:'gryphon'}));
  const saved=resume(g.serialize());
  saved.update(50);g.update(50);assert.equal(saved.serialize(),g.serialize());
});

test('Legacy match preserves both flanks, training, mine ownership and moves',()=>{
  const g=funded();
  order(g,'keep');order(g,'keep');order(g,'mine',{site:0});
  order(g,'recruit',{slot:0,id:'archer'});order(g,'recruit',{slot:47,id:'footman'});
  order(g,'move',{slot:0,to:5});order(g,'skill',{id:'footman'});order(g,'start');
  const save=legacyCamp(g,6),copy=resume(save);
  assert.equal(oldSlot(0),0);assert.equal(oldSlot(4),5);assert.equal(oldSlot(14),47);
  assert.deepEqual(copy.state.muster.leaders[0],g.state.muster.leaders[0]);
  assert.deepEqual(copy.state.muster.log,g.state.muster.log);
  assert.deepEqual(copy.state.muster.leaders[1].mines,[0,0]);
  assert.equal(copy.serialize(),resume(copy.serialize()).serialize());
});

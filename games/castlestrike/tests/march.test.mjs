import test from 'node:test';
import assert from 'node:assert/strict';
import { teams, resume } from '../skirmish/lineup.js';
import { FIELD, ROW_SPACING, TOWER_Z, position, direction, fileOf } from '../skirmish/board.js';

function checkSpacing(troops, tolerance) {
  const progress = troops.map(u => {
    const slot = position(u.commander, u.slot);
    assert.ok(u.formed && Math.abs(slot.z - u.z) < tolerance, u.unitId + ' must return to its row');
    return (u.x - slot.x) * direction(u.commander);
  });
  assert.ok(Math.max(...progress) - Math.min(...progress) < tolerance, 'Rank spacing must be preserved');
}

test('Full mixed waves keep their shape past both friendly towers and across a clear bridge in both directions', () => {
  for (const commander of [0, 3]) {
    const g = teams({seed:103}), s = g.state;
    for (const i of [0, 3]) {
      const l = s.muster.leaders[i];
      l.keep = 3;
      const ids = i ? ['demolisher','wyvern','headhunter','shaman','raider','grunt']
        : ['ballista','gryphon','archer','priest','knight','footman'];
      l.slots = l.slots.map((_, j) => ({ id: ids[j % 6], rank: 1 }));
    }
    assert.ok(g.command({type:'start'}).ok);
    const wave = s.units = s.units.filter(u => u.commander === commander);
    // Editing the next army cannot redirect troops that already marched.
    s.muster.leaders[commander].slots.reverse();
    for (let i = 1; i <= 430; i++) {
      g.update(.1);
      assert.equal(wave.length, 48);
      checkSpacing(wave, .25);
      if (i > 230) checkSpacing(wave, .001);
      for (const u of wave.filter(u => ['demolisher','ballista'].includes(u.unitId))) {
        for (const t of s.structures.filter(b => b.team === u.team && b.kind === 'tower')) {
          assert.ok(Math.hypot(t.x-u.x, t.z-u.z) >= 1.85);
        }
      }
    }
    assert.ok(wave.every(u => u.x * direction(commander) > 8));
  }
});

test('Survivors pass one another and re-form after fighting, even on a resumed crossing', () => {
  for (const slots of [[23,22],[23,29]]) {
    const g = teams({seed:103}), s = g.state;
    for (const slot of slots) assert.ok(g.command({type:'recruit',slot,id:'footman'}).ok);
    g.command({type:'start'});
    s.units = s.units.filter(u => !u.commander);
    const [a,b] = s.units;
    for (const u of s.units) {
      Object.assign(u, position(0, u === a ? b.slot : a.slot));
      u.x += 55; u.formed = false; u.attacks = 2;
    }
    g.update(.6);
    const copy = resume(g.serialize());
    for (let i = 0; i < 80; i++) {
      g.update(.1); copy.update(.1);
      assert.ok(Math.hypot(a.x-b.x, a.z-b.z) > .89);
    }
    assert.equal(copy.serialize(), g.serialize());
    checkSpacing(s.units, .01);
    assert.ok(a.x > 0);
  }
});

test('Opposite flanks actually engage and the survivors rally when the lane clears', () => {
  const g = teams({seed:103}), s = g.state;
  g.command({type:'recruit',slot:5,id:'footman'});
  g.command({type:'recruit',slot:2,id:'archer'});
  const foe = s.muster.leaders[3];
  foe.slots.fill(null);
  foe.slots[47] = {id:'grunt',rank:1};
  g.command({type:'start'});
  const ours = s.units.filter(u=>!u.commander);
  g.update(30);
  checkSpacing(ours,.01);
  g.update(10);
  assert.ok(ours.some(u=>u.attacks>0));
  s.units = ours; s.projectiles = []; s.pendingAttacks = [];
  g.update(11);
  checkSpacing(ours, .02);
});

function clash(files) {
  const g=teams({seed:7});
  for (const i of [0,3]) {
    const {slots}=g.state.muster.leaders[i];
    slots.fill(null);
    for (const file of i ? files : [0,1,2,3,4,5,6,7]) {
      slots[file*6+5]={id:i?'grunt':'footman',rank:i?3:1};
      slots[file*6+2]={id:i?'headhunter':'archer',rank:i?3:1};
    }
  }
  assert.ok(g.command({type:'start'}).ok);
  return g;
}

test('All eight files can fight across the bridge with archers behind their own guards',()=>{
  const g=clash([0,1,2,3,4,5,6,7]);
  const wave=g.state.units.slice();
  assert.equal(wave.length,32);
  assert.equal(position(0,47).z-position(0,5).z,7*ROW_SPACING);
  assert.ok(7*ROW_SPACING>20);
  g.update(34);
  for(const u of wave){
    assert.ok(u.attacks>0);
    assert.ok(Math.abs(u.z-u.rankZ)<.3);
    assert.ok(Math.abs(u.z)<FIELD.bridgeZ-.46);
    const target=wave.find(v=>v.id===u.targetId);
    assert.equal(fileOf(target.slot),fileOf(u.slot));
    if(u.slot%6===2){
      const guard=wave.find(v=>v.commander===u.commander&&v.slot===u.slot+3);
      assert.ok((guard.x-u.x)*direction(u.commander)>4);
    }
  }
});

test('Open wings approach from the sides while troops facing the center fight immediately',()=>{
  const g=clash([3,4]);
  const guards=g.state.units.filter(u=>u.unitId==='footman');
  g.update(33);
  for(const u of [guards[0],guards[7]])assert.ok(Math.abs(u.z)>8 && u.x>-2);
  for(const u of [guards[3],guards[4]])assert.ok(u.attacks>0);
  g.update(3);
  for(const u of guards){
    const crowd=guards.filter(v=>Math.hypot(u.x-v.x,u.z-v.z)<3);
    assert.ok(crowd.length<=4,'Both wings should not pile onto one defender');
  }
  g.update(4);
  assert.ok(guards.filter(u=>u.attacks>0).length>=6);
});

test('Both outside files contribute to bridge control and keep their positions across a save',()=>{
  const g=teams({seed:7});
  for(const slot of [5,47])g.command({type:'recruit',id:'footman',slot});
  g.command({type:'start'});
  const s=g.state;
  s.units=s.units.filter(u=>!u.commander);
  g.update(32);
  assert.ok(s.units.every(u=>Math.abs(u.x)<2&&Math.abs(u.z)>10));
  assert.ok(s.control>0);
  assert.equal(resume(g.serialize()).serialize(),g.serialize());
});

test('Narrow-road saves keep tower damage and active troops, then reform at full width',()=>{
  const g=clash([0,7]);
  g.update(5);
  const old=JSON.parse(g.serialize());
  old.muster.version=7;
  const tower=old.structures[1];
  tower.hp=777;
  for(const b of old.structures)if(b.kind==='tower')b.z=Math.sign(b.z)*7;
  for(const u of old.units)u.z=u.rankZ=(fileOf(u.slot)-3.5)*1.52;
  const invalid=structuredClone(old);
  invalid.units[0].rankZ++;
  assert.throws(()=>resume(invalid));
  const next=resume(JSON.stringify(old));
  assert.equal(next.state.structures[1].hp,777);
  assert.equal(next.state.structures[1].z,-TOWER_Z);
  assert.deepEqual(next.state.units.map(u=>u.z),old.units.map(u=>u.z));
  assert.deepEqual(next.state.muster.leaders,old.muster.leaders);
  next.update(10);
  checkSpacing(next.state.units.filter(u=>!u.commander),.05);
  assert.equal(resume(next.serialize()).serialize(),next.serialize());
});

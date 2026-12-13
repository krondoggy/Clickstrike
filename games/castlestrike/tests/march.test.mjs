import test from 'node:test';
import assert from 'node:assert/strict';
import { teams, resume } from '../skirmish/lineup.js';
import { position, direction } from '../skirmish/board.js';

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

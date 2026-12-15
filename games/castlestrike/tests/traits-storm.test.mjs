import test from 'node:test';
import assert from 'node:assert/strict';
import {stormTraits as storm} from '../src/traits-storm.js';

const troop = (id, x, traits = {}) => ({id, x, z:0, hp:100, maxHp:100, team:'enemy', ...traits});
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function field(...units) {
  return {
    distance, enemy:team => team === 'player' ? 'enemy' : 'player', def:u => u,
    nearby:(from, team, radius, air = true) => units.filter(u => u.team === team && u.hp > 0
      && distance(u, from) <= radius && (air || u.role !== 'flying')),
    abilityHits:[], effect(){},
    healGroup:(source, targets, amount) => targets.forEach(t => t.hp = Math.min(t.maxHp, t.hp + amount)),
  };
}
function strike(id, target, units = [], extra = {}) {
  const p = {source:troop(id, 0, {team:'player'}), target, type:'normal', attack:{damage:100}, damage:100, ...extra};
  const packets = [p];
  storm[id].strike(p, packets, field(target, ...units));
  return packets;
}

test('Crag must hold ground for physical resistance, while Sky tether pins only on even shots against flyers', () => {
  const crag = {stationaryTime:.9};
  assert.equal(storm.crag.guard(crag, null, 'magic'), .75);
  assert.equal(storm.crag.guard(crag, null, 'piercing'), 1);
  crag.stationaryTime = 1;
  assert.equal(storm.crag.guard(crag, null, 'piercing'), .88);
  const shot = (role, attackNumber) => strike('harpoon', troop('t', 3, {role}), [], {attack:{attackNumber}})[0];
  assert.equal(shot('flying', 1).damage, 130);
  assert.equal(shot('flying', 1).control, undefined);
  assert.equal(shot('flying', 2).control, 'root');
  assert.equal(shot('frontline', 2).control, undefined);
});

test('Horn rush penetrates one rank on either bank and stops at a brace', () => {
  for (const d of [-1, 1]) {
    const front = troop('front', d);
    const foes = [troop('far', 3*d), troop('side', d, {z:.5}), troop('back', 2*d), troop('air', 1.2*d, {role:'flying'})];
    const charge = braced => strike('ram', front, foes, {attack:{charge:true, damage:100}, braced});
    assert.deepEqual(charge(false).slice(1).map(p => [p.target.id, p.damage]), [['back', 60]]);
    assert.equal(charge(true).length, 1);
    assert.equal(strike('ram', front, foes).length, 1);
  }
});

test('Arc surge conducts through heavy armor and roots, Cloudburst jumps from flyers to ground only', () => {
  const foes = [troop('c', 4), troop('b', 3), troop('a', 3), troop('wing', 2.5, {role:'flying'})];
  const hit = (id, props) => strike(id, troop('lead', 2, props), foes).map(p => [p.target.id, p.damage]);
  assert.deepEqual(hit('stormseer', {}), [['lead', 100]]);
  assert.deepEqual(hit('stormseer', {rootTime:1}), [['lead', 100], ['wing', 40]]);
  assert.deepEqual(hit('stormseer', {armorType:'heavy'}), [['lead', 160], ['wing', 64]]);
  assert.deepEqual(hit('roc', {role:'flying'}), [['lead', 100], ['a', 75], ['b', 75]]);
  assert.deepEqual(hit('roc', {}), [['lead', 100], ['a', 50], ['b', 50]]);
  const chain = strike('roc', troop('lead', 3), [troop('bridge', 5), troop('far', 8)]);
  assert.deepEqual(chain.map(p => p.target.id), ['lead', 'bridge', 'far']);
  assert.ok(chain.slice(1).every(p => !p.attack && p.source === chain[0].source));
});

test('Rockfall saves its cooldown outside melee and stuns only while the Golem has a ward', () => {
  const golem = troop('golem', 0, {team:'player'});
  const target = troop('front', 2), fieldTools = field(target, troop('air', 2, {role:'flying'}),
    ...[0,1,3,4,5].map(x => troop(String(x), x)));
  assert.equal(storm.golem.activate(golem, troop('far', 5), fieldTools), false);
  assert.equal(storm.golem.activate(golem, target, fieldTools), true);
  const hits = fieldTools.abilityHits.splice(0);
  assert.deepEqual(hits.map(p => p.target.id), ['front','1','3','0']);
  assert.ok(hits.every(p => !p.control));
  golem.shield = 12;
  storm.golem.activate(golem, target, fieldTools);
  assert.ok(fieldTools.abilityHits.every(p => p.control === 'stun'));
});

test('Rune snare respects control recovery and Shatterstone strips armor even on splash', () => {
  const applied = [];
  const tools = {
    applyStatus:(t, field, amount, seconds) => applied.push([field, amount, seconds]),
    applyControl:(t, kind, seconds) => !t.immune && applied.push([kind, seconds]),
  };
  for (const target of [{}, {slowTime:2}, {curseTime:1}, {curseTime:1, immune:true}]) {
    storm.rune.impact({target}, 1, tools);
  }
  storm.coil.impact({target:{}, main:false}, 1, tools);
  assert.deepEqual(applied, [['slows', .3, 2], ['root', 1.3], ['root', 1.3], ['slows', .3, 2], ['armorBreaks', 2, 4]]);
});

test('Thunder cleave counts each impaired ground foe once and caps only the primary damage', () => {
  const target = troop('front', 2, {slowTime:1, rootTime:1});
  const stunned = [1,2,3,4].map(x => troop(String(x), x, {stunTime:1}));
  assert.equal(strike('tor', target, stunned.slice(0, 1))[0].damage, 120);
  const [main, ...others] = strike('tor', target, stunned);
  assert.equal(main.damage, 140);
  assert.deepEqual(others.map(p => p.damage), [40,40,40,40]);
});

test('Cloud balm relays across the edge of the healing ring and never spends a heal on healthy troops', () => {
  const caster = troop('rain', 0), first = troop('first', 10), next = troop('next', 15), other = troop('other', -3);
  const tools = field(caster, first, next, other);
  assert.equal(storm.rain.activate(caster, null, tools), false);
  first.hp = 10; next.hp = 5; other.hp = 20;
  assert.equal(storm.rain.activate(caster, null, tools), true);
  assert.deepEqual([first.hp, next.hp, other.hp], [60, 35, 20]);
});

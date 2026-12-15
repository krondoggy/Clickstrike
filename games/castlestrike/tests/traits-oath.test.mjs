import test from 'node:test';
import assert from 'node:assert/strict';
import { oathTraits as rules } from '../src/traits-oath.js';

const troop = (id, x, hp = 100, team = 'player') =>
  ({ id, x, hp, maxHp: 100, team, shield: 0, curseTime: 0 });
function field(...troops) {
  const distance = (a, b) => Math.abs(a.x - b.x);
  const healingAmount = (t, n) => n * (t.recovery ?? 1);
  return {
    distance, healingAmount, def: t => t,
    nearby: (u, team, r) => troops.filter(t => t.team === team && t.hp > 0 && distance(u, t) <= r),
    healGroup(u, group, n) {
      for (const t of group) t.hp = Math.min(t.maxHp, t.hp + healingAmount(t, n));
    },
    ward(u, t, n, seconds) {
      if (n > t.shield) Object.assign(t, { shield: n, seconds });
    },
    cleanse(t, field) { t[field] = []; },
    applyStatus(t, field, amount, duration) { t[field] = [{ amount, duration }]; },
  };
}

test('High guard changes protection when a ward breaks', () => {
  const guard = troop('guard', 0), archer = { range: 10 };
  guard.shield = 1;
  assert.equal(rules.vigil.guard(guard, { range: 2 }), .7);
  guard.shield = 0;
  assert.equal(rules.vigil.guard(guard, archer), .78);
  assert.equal(rules.vigil.guard(guard, { range: 2 }), 1);
  assert.equal(rules.vigil.guard(guard, { kind: 'tower', range: 10 }), 1);
});

test('Silver quarrel ignites flyers and rewards hitting existing poison on any troop', () => {
  const arena = field(), p = { target: { role: 'flying', hp: 50 }, damage: 30 };
  rules.quarrel.strike(p);
  assert.equal(p.damage, 30);
  rules.quarrel.impact(p, 30, arena);
  assert.deepEqual(p.target.poisons, [{ amount: 6, duration: 3 }]);
  p.target = { role: 'frontline', poisonTime: 1, hp: 50 };
  rules.quarrel.strike(p);
  rules.quarrel.impact(p, 36, arena);
  assert.equal(p.damage, 36);
  assert.equal(p.target.poisons, undefined);
});

test('Siphon alternates between gaining a ward and healing from actual damage', () => {
  const source = troop('monk', 0, 40);
  const hit = n => rules.monk.impact({ source, attack: { attackNumber: n } }, 20, field());
  hit(2);
  assert.equal(source.shield, 0);
  hit(3);
  assert.deepEqual([source.shield, source.seconds, source.hp], [15, 4, 40]);
  hit(6);
  assert.deepEqual([source.shield, source.hp], [15, 55]);
});

test('Lay on hands saves its cooldown for a nearby ally below half health', () => {
  const paladin = troop('templar', 0), ally = troop('ally', 7, 50);
  const tools = field(paladin, ally, troop('distant', 8, 10));
  ally.poisons = [{ amount: 4 }];
  assert.equal(rules.templar.activate(paladin, null, tools), false);
  ally.hp--;
  assert.equal(rules.templar.activate(paladin, null, tools), true);
  assert.deepEqual([ally.hp, ally.poisons], [100, []]);
});

test('Candlelight turns only effective excess healing on wounded allies into wards', () => {
  const u = troop('abbess', 0), aided = troop('a', 2, 50), stung = troop('b', 3, 70);
  aided.recovery = 1.15;
  stung.recovery = .5;
  const tools = field(u, aided, stung);
  assert.equal(rules.abbess.activate(u, null, tools), true);
  assert.ok(Math.abs(aided.shield - 13.25) < 1e-6);
  assert.deepEqual([aided.hp, aided.seconds, stung.hp, stung.shield, u.shield], [100, 4, 97.5, 0, 0]);
  stung.hp = 100;
  assert.equal(rules.abbess.activate(u, null, tools), false);
});

test('A braced impact cancels Vanguard, a clean charge covers only the closest companion', () => {
  const source = troop('crusader', 0), a = troop('a', 1), b = troop('b', -1);
  const tools = field(source, b, a);
  const p = { source, attack: { charge: true }, braced: true };
  rules.crusader.impact(p, 50, tools);
  assert.equal(source.shield, 0);
  p.braced = false;
  rules.crusader.impact(p, 50, tools);
  assert.deepEqual([source.shield, a.shield, b.shield, a.seconds], [24, 24, 0, 4]);
});

test('Resonance removes speed buffs on direct and splash targets without stripping a ward', () => {
  for (const main of [true, false]) {
    const target = { hp: 70, shield: 16, hasteTime: 4, rallyTime: 3 };
    rules.belfry.impact({ target, main });
    assert.deepEqual([target.hasteTime, target.rallyTime, target.shield], [0, 0, 16]);
  }
});

test('Angelic grace heals near the impact even if the attacker has left the field', () => {
  const source = { team: 'player' }, target = troop('enemy', 12, 1, 'enemy');
  const distant = troop('far', 1, 1), wounded = troop('near', 9, 20);
  const tools = field(target, distant, troop('b', 12, 45), wounded);
  rules.seraph.impact({ source, target }, 30, tools);
  assert.deepEqual([wounded.hp, target.hp, distant.hp], [50, 1, 1]);
});

test('Unbending protects an unshielded ally only while Iselle herself has a ward', () => {
  const source = troop('iselle', 0), a = troop('a', 1), b = troop('b', 2);
  a.shield = 32;
  const p = { source, target: { role: 'cavalry' }, damage: 50 };
  const tools = field(source, a, b);
  rules.iselle.strike(p, [], tools);
  assert.equal(p.damage, 70);
  rules.iselle.impact(p, 70, tools);
  assert.equal(b.shield, 0);
  source.shield = 30;
  rules.iselle.impact(p, 70, tools);
  assert.deepEqual([a.shield, b.shield, b.seconds], [32, 18, 3]);
});

test('Penance spreads only on a repeat hit and never shortens another curse', () => {
  const target = troop('target', 0), next = troop('next', 2), other = troop('other', 2.5);
  const tools = field(target, next, other);
  rules.censor.impact({ target }, 10, tools);
  assert.deepEqual([target.curseTime, next.curseTime, other.curseTime], [3, 0, 0]);
  target.curseTime = 5;
  rules.censor.impact({ target }, 10, tools);
  assert.deepEqual([target.curseTime, next.curseTime, other.curseTime], [5, 3, 0]);
});

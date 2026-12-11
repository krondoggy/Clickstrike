import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, restoreGame } from '../src/engine.js';
import {
  skirmish, resume, linked, capacity, training, muster, income, payday, escortIn, building,
} from '../skirmish/muster.js';

function order(g, type, params = {}) {
  const result = g.command({ type, ...params });
  assert.equal(result.ok, true, result.message);
}
const build = (g, slot, kind) => order(g, 'build', { slot, kind });
function opening(options) {
  const g = skirmish(options);
  build(g, 1, 'hall');
  build(g, 0, 'range');
  order(g, 'start');
  return g;
}
const cityOf = g => g.state.muster.player;

test('construction and layout are reversible until launch, links are orthogonal and never stack', () => {
  const g = skirmish(), city = cityOf(g);
  assert.equal(g.command({type:'start'}).ok, false);
  build(g, 1, 'hall');
  build(g, 3, 'range');
  assert.equal(g.state.gold, 20);
  assert.equal(linked(city, 1), false);
  assert.equal(escortIn(city), 24);
  order(g, 'move', {slot:3,to:0});
  assert.equal(linked(city, 1), true);
  assert.equal(linked(city, 0), true);
  assert.equal(capacity(0), 3);
  assert.equal(capacity(1), 2);
  order(g, 'move', {slot:0,to:1});
  assert.equal(city.plots[1].type, 'range');
  order(g, 'sell', {slot:0});
  assert.equal(g.state.gold, 120);
  build(g, 4, 'hall');
  g.update(60);
  assert.equal(g.state.time, 0);
  order(g, 'start');
  assert.equal(g.command({type:'move',slot:1,to:0}).ok, false);
  g.update(20);
  build(g, 2, 'hall');
  assert.equal(training(city, 1).rate, 115);
  assert.equal(city.plots[1].work, 10925);
});

test('rejected, malformed and unaffordable commands cannot spend gold or enter the log', () => {
  const g = opening();
  const saved = g.serialize();
  for (const cmd of [null, {}, {type:'start'}, {type:'march'}, {type:'build',slot:6,kind:'hall'},
    {type:'build',slot:1,kind:'hall'}, {type:'build',slot:5,kind:'shrine'},
    {type:'build',slot:4,kind:['hall']}, {type:'build',slot:4,kind:'constructor'},
    {type:'upgrade',slot:1,kind:'__proto__'}, {type:'sell',slot:2}]) {
    assert.equal(g.command(cmd).ok, false);
  }
  assert.equal(g.serialize(), saved);
  assert.throws(() => skirmish({faction:'covenant'}));
});

test('equal opening budgets, passive guards and separate training clocks with hard caps', () => {
  const g = opening(), city = cityOf(g);
  assert.equal(g.state.gold, 20);
  assert.equal(g.state.enemy.gold, 20);
  assert.equal(g.state.units.length, 4);
  assert.equal(escortIn(city), 21);
  assert.equal(payday(g.state), 10);
  g.update(8.6);
  assert.equal(muster(city).count, 0);
  g.update(.1);
  assert.equal(muster(city).count, 1);
  g.update(1.2);
  assert.equal(payday(g.state), .1);
  g.state.control = .99;
  assert.equal(income(g.state,'player'), 55);
  assert.equal(income(g.state,'enemy'), 50);
  g.update(.1);
  assert.equal(g.state.gold, 75);
  assert.equal(g.state.enemy.gold, 70);
  assert.equal(g.state.units.length, 6);
  g.update(10.9);
  assert.equal(escortIn(city), .1);
  assert.equal(muster(city).count, 3);
  g.update(.1);
  assert.equal(muster(city).escort, true);
  assert.equal(escortIn(city), 0);
  g.update(17);
  assert.deepEqual(city.plots.slice(0,2).map(p=>[p.ready,p.work]), [[3,0],[2,0]]);
  assert.equal(training(city, 0).seconds, null);
});

test('March preserves survivors, puts defenders in front, and only shields the escorted front rank', () => {
  const g = opening(), city = cityOf(g);
  g.update(21);
  const before = g.state.units.map(u=>u.id);
  order(g, 'march');
  const reinforcements = g.state.units.slice(before.length);
  assert.deepEqual(g.state.units.slice(0,before.length).map(u=>u.id), before);
  assert.deepEqual(reinforcements.map(u=>u.unitId), ['footman','footman','archer','archer']);
  assert.deepEqual(reinforcements.map(u=>u.shield), [100,100,0,0]);
  assert.equal(reinforcements[0].escortUntil, 43);
  assert.ok(reinforcements[0].x > reinforcements[2].x);
  assert.equal(city.sent, 4);
  assert.equal(city.gateAt, 270);
  assert.equal(muster(city).count, 0);
  assert.equal(city.escorts, 1);
  assert.equal(muster(g.state.muster.enemy).count, 1);
  g.update(10);
  order(g, 'march');
  assert.equal(city.escorts, 1);
  assert.equal(g.state.units.at(-1).shield, 0);
  g.update(5.9);
  assert.ok(muster(city).count > 0);
  assert.equal(g.command({type:'march'}).ok, false);
  g.update(.1);
  order(g, 'march');
  assert.equal(city.marches, 3);
});

test('holding an army of only frontline units never qualifies for Escort', () => {
  const g = skirmish();
  build(g,0,'hall'); build(g,1,'yard'); order(g,'start');
  g.update(30);
  assert.equal(muster(cityOf(g)).count,5);
  assert.equal(escortIn(cityOf(g)), null);
  order(g,'march');
  assert.equal(cityOf(g).escorts,0);
});

test('branch upgrades require a cleared queue and pause one cycle, salvage returns 70 percent', () => {
  const g = opening(), city = cityOf(g);
  g.update(22);
  g.state.gold = 565;
  assert.equal(g.command({type:'upgrade',slot:0,kind:'drill'}).ok, false);
  order(g,'march');
  order(g,'upgrade',{slot:1,kind:'veteran'});
  order(g,'upgrade',{slot:0,kind:'drill'});
  assert.equal(g.state.gold, 0);
  assert.equal(training(city,0).rate,150);
  const work = city.plots[0].work;
  g.update(12);
  assert.equal(city.plots[0].work,work);
  assert.equal(city.plots[0].refit,0);
  g.update(8);
  order(g,'march');
  const unit = g.state.units.findLast(u=>u.unitId==='footman');
  assert.equal(unit.maxHp, Math.round(building('hall','alliance').unit.hp*1.35));
  assert.equal(unit.damage, 24*1.35);
  order(g,'sell',{slot:1});
  assert.equal(g.state.gold, 100 + Math.floor(415*.7));
  assert.equal(training(city,0).rate,135);
  assert.equal(g.command({type:'upgrade',slot:0,kind:'veteran'}).ok, false);
});

test('occupying a gate plot increases damage of the corresponding tower only', () => {
  function volley(slot) {
    const g = skirmish();
    build(g,slot,'hall'); order(g,'start');
    for(const u of g.state.units.filter(u=>u.team==='enemy')) u.x=-29;
    g.update(.1);
    return g.state.pendingAttacks.filter(a=>a.sourceKind==='tower').sort((a,b)=>a.z-b.z).map(a=>a.damage);
  }
  const normal = volley(1);
  assert.equal(normal.length, 2);
  assert.deepEqual(volley(2), [normal[0]*1.25,normal[1]]);
  assert.deepEqual(volley(5), [normal[0],normal[1]*1.25]);
});

test('Watch can be called once after a breach, stays at home and expires after 26 seconds', () => {
  let g = opening({faction:'horde'});
  assert.equal(g.command({type:'watch'}).ok,false);
  g.state.structures.find(b=>b.kind==='tower'&&b.team==='player').hp=0;
  order(g,'watch');
  g.update(10);
  g=resume(g.serialize());
  const watch=g.state.units.filter(u=>u.watch);
  assert.equal(watch.length,4);
  assert.ok(watch.every(u=>u.x < -25));
  g.update(16);
  assert.equal(g.state.units.filter(u=>u.watch).length,0);
  assert.equal(g.command({type:'watch'}).ok,false);
});

test('pause preserves the simulation, resumed match and ticked order playback agree', () => {
  const options={seed:43,faction:'horde',difficulty:'hard'};
  const g=opening(options);
  g.update(21);
  g.togglePause();
  assert.equal(g.command({type:'march'}).ok,false);
  g.update(55);
  assert.equal(g.state.time,21);
  g.togglePause();
  order(g,'march');
  g.update(19);
  build(g,4,'works');
  const copy=resume(g.serialize());
  assert.deepEqual(copy.state,g.state);
  for(const game of [copy,g]) {
    game.update(15);
    order(game,'march');
    game.update(18);
  }
  assert.deepEqual(copy.state,g.state);
  const replay=skirmish(options);
  for(const {tick,...cmd} of g.state.muster.log) {
    replay.update((tick-replay.state.muster.tick)/10);
    assert.ok(replay.command(cmd).ok);
  }
  replay.update(18);
  assert.deepEqual(replay.state,g.state);
});

test('classic and skirmish data stay separate, damaged saves are rejected', () => {
  const g=opening();
  assert.throws(()=>restoreGame(g.serialize()));
  assert.throws(()=>resume(createGame().serialize()));
  for(const alter of [m=>m.version++, m=>m.tick++, m=>m.player.plots.pop(),
    m=>m.player.plots[1].ready=3, m=>m.enemy.plots[0].type='constructor',
    m=>m.player.plots[0].branch='bad',m=>m.player.plots[1].work=-3,
    m=>m.log.push({type:'sell',slot:9,tick:0})]) {
    const data=JSON.parse(g.serialize());
    alter(data.muster);
    assert.throws(()=>resume(data));
  }
});

test('AI can build and finish a real match against an idle player, final state is locked', () => {
  const g=opening();
  for(let i=0;i<15 && g.state.status==='playing';i++) g.update(60);
  assert.equal(g.state.status,'defeat');
  assert.equal(g.state.muster.enemy.plots.filter(Boolean).length,6);
  assert.ok(g.state.muster.enemy.marches > 5);
  assert.ok(g.state.muster.enemy.escorts > 0);
  const end = g.serialize();
  assert.equal(g.command({type:'march'}).ok,false);
  g.update(10);
  assert.equal(g.serialize(),end);
  assert.equal(resume(end).state.status,'defeat');
});

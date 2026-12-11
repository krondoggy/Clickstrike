import { createGame, restoreGame } from '../src/engine.js';
import { UNIT_MAP } from '../src/data.js';

export const SAVE_KEY = 'castle-strike-skirmish-v1';
export const SIDES = ['player', 'enemy'];
export const BRANCHES = {
  drill: { name: 'Drill', cost: 250, effect: '35% faster training' },
  veteran: { name: 'Veterans', cost: 315, effect: '+35% health and damage' },
};
export const BUILDINGS = {
  hall:    { name: 'Barracks',    cost: 100, seconds: 10, front: true,  alliance: 'footman',  horde: 'grunt' },
  range:   { name: 'Range',       cost: 120, seconds: 12, front: false, alliance: 'archer',   horde: 'headhunter' },
  yard:    { name: 'Pike Yard',   cost: 100, seconds: 10, front: true,  alliance: 'spearman', horde: 'ironmaw' },
  stable:  { name: 'Stables',     cost: 175, seconds: 18, front: true,  alliance: 'knight',   horde: 'raider' },
  shrine:  { name: 'Sanctum',     cost: 165, seconds: 17, front: false, alliance: 'priest',   horde: 'shaman' },
  works:   { name: 'Workshop',    cost: 200, seconds: 24, front: false, alliance: 'ballista', horde: 'demolisher' },
};
export function building(type, faction) {
  const def = BUILDINGS[type];
  const unit = UNIT_MAP[def[faction]];
  const variant = { ironmaw: ['War Hall', 155, 16], raider: ['Warg Den', 135, 12], demolisher: ['Foundry', 190, 20] }[unit.id];
  const [name, cost, seconds] = variant || [def.name, def.cost, def.seconds];
  return { name, cost, seconds, unit, front: def.front };
}

const teams = ['alliance', 'horde'];
const known = (list, key) => typeof key === 'string' && Object.hasOwn(list, key);
const commands = {
  build: ['slot', 'kind'], upgrade: ['slot', 'kind'], move: ['slot', 'to'],
  sell: ['slot'], start: [], march: [], watch: [],
};
function validOrder(cmd) {
  if (!cmd || !known(commands, cmd.type)) return false;
  if (commands[cmd.type].includes('slot') && !validSlot(cmd.slot)) return false;
  if (cmd.type === 'move') return validSlot(cmd.to);
  if (cmd.type === 'build') return known(BUILDINGS, cmd.kind);
  if (cmd.type === 'upgrade') return known(BRANCHES, cmd.kind);
  return true;
}
const sign = team => team === 'player' ? 1 : -1;
const neighbors = [[1,3], [0,2,4], [1,5], [0,4], [1,3,5], [2,4]];
const ok = message => ({ ok: true, message });
const fail = message => ({ ok: false, message });
const validSlot = slot => Number.isInteger(slot) && slot >= 0 && slot < 6;
const fresh = faction => ({
  faction, plots: Array(6).fill(null), gateAt: 0, marches: 0, escorts: 0, sent: 0,
  last: null, watchAt: null, aiAt: 0,
});

export const capacity = i => i % 3 === 0 ? 3 : 2;
export const linked = (city, i, type = city.plots[i]?.type) => !!type && neighbors[i].some(j => {
  const other = city.plots[j];
  return other && BUILDINGS[other.type].front !== BUILDINGS[type].front;
});
export const income = (state, team) => sign(team) * state.control > .7 ? 55 : 50;
export const payday = state => (100 - state.muster.tick % 100) / 10;
export const breached = (state, team) => state.structures.some(b => b.team === team && b.kind === 'tower' && b.hp <= 0);
export const refund = (state, plot) => {
  const base = building(plot.type, state.faction).cost + (BRANCHES[plot.branch]?.cost || 0);
  return state.status === 'preparation' ? base : Math.floor(base * .7);
};

// Training is integer work per simulation tick. A new neighbor changes speed
// without erasing work already completed, even across a save boundary.
export function training(city, i) {
  const p = city.plots[i];
  const total = building(p.type, city.faction).seconds * 1000;
  const rate = 100 + (linked(city, i) ? 15 : 0) + (p.branch === 'drill' ? 35 : 0);
  const full = p.ready >= capacity(i);
  return { total, rate, full, seconds: full ? null : (p.refit + Math.ceil((total - p.work) / rate)) / 10 };
}

export function muster(city) {
  const troops = [];
  let screen = false, fire = false;
  city.plots.forEach((plot, i) => {
    if (!plot?.ready) return;
    const def = building(plot.type, city.faction);
    screen ||= def.front;
    fire ||= plot.type === 'range' || plot.type === 'works';
    for (let n = 0; n < plot.ready; n++) troops.push({ ...def, slot: i, veteran: plot.branch === 'veteran' });
  });
  troops.sort((a,b) => Number(b.front) - Number(a.front));
  return { troops, count: troops.length, screen, fire, escort: screen && fire && troops.length >= 4 };
}

// Earliest possible Escort if the commander holds the current production line.
// Account for refits, work already done, and buildings stopping at capacity.
export function escortIn(city) {
  const events = [];
  city.plots.forEach((plot, i) => {
    if (!plot) return;
    const { total, rate } = training(city, i);
    const first = plot.refit + Math.ceil((total - plot.work) / rate);
    for (let n = 0; n < capacity(i); n++) {
      const tick = n < plot.ready ? 0 : first + (n - plot.ready) * Math.ceil(total / rate);
      events.push({ tick, type: plot.type });
    }
  });
  let front = false, fire = false, count = 0;
  for (const {tick, type} of events.sort((a,b) => a.tick - b.tick)) {
    front ||= BUILDINGS[type].front;
    fire ||= type === 'range' || type === 'works';
    if (++count >= 4 && front && fire) return tick / 10;
  }
  return null;
}

function setup(s) {
  s.scenario ??= { id: 'crossing' };
  if (s.scenario.id !== 'crossing') throw Error('Choose the crossing for skirmishes.');
  if (!teams.includes(s.faction)) throw Error('Choose Dawn Alliance or Ironclad Horde.');
  s.enemyFaction = teams.find(id => id !== s.faction);
  s.roster = []; s.enemyRoster = []; s.supply = 0;
  s.gold = s.enemy.gold = 240;
  for (const b of s.structures) b.hp = b.maxHp = b.kind === 'castle' ? 10000 : 3200;
  s.muster = { version: 1, seed: s.seed, tick: 0, log: [], player: fresh(s.faction), enemy: fresh(s.enemyFaction) };
}

function validate(s) {
  const m = s.muster;
  const check = test => { if (!test) throw Error('Invalid skirmish save'); };
  const int = (x,max) => Number.isInteger(x) && x >= 0 && x <= max;
  check(m?.version === 1 && int(m.tick, 9000) && m.tick / 10 === s.time && int(m.seed, 0xffffffff));
  check(teams.includes(s.faction) && teams.includes(s.enemyFaction) && s.scenario.id === 'crossing');
  check(!s.roster.length && !s.enemyRoster.length && Array.isArray(m.log) && m.log.length <= 20000);
  let lastTick = 0;
  for (const cmd of m.log) {
    check(validOrder(cmd) && int(cmd.tick, m.tick) && cmd.tick >= lastTick);
    lastTick = cmd.tick;
  }
  for (const team of SIDES) {
    const c = m[team];
    check(c?.faction === (team === 'player' ? s.faction : s.enemyFaction) && Array.isArray(c.plots) && c.plots.length === 6);
    check(int(c.gateAt, m.tick + 60) && int(c.aiAt, m.tick + 100) && (c.watchAt === null || int(c.watchAt, m.tick)));
    check(int(c.marches, 2000) && int(c.escorts, c.marches) && int(c.sent, 30000));
    check(c.last === null || (int(c.last.tick, m.tick) && Array.isArray(c.last.units) && c.last.units.length <= 14 && c.last.units.every(id => UNIT_MAP[id]?.faction === c.faction)));
    c.plots.forEach((p,i) => {
      if (p === null) return;
      check(p && known(BUILDINGS, p.type) && (p.branch === null || known(BRANCHES, p.branch)));
      check(int(p.work, training(c,i).total - 1) && int(p.ready, capacity(i)) && int(p.refit, 240));
    });
  }
  for (const u of s.units) {
    if (u.watch) check(Number.isFinite(u.watch.z) && Math.abs(u.watch.z) <= 7 && u.lifespan <= 30);
    if (u.escortUntil !== undefined) check(Number.isFinite(u.escortUntil) && u.escortUntil <= s.time + 24);
  }
}

function attach({state: s, spawn, note, teamLimit}) {
  const m = s.muster;
  const funds = team => team === 'player' ? s : s.enemy;
  const room = team => teamLimit - s.units.filter(u => u.team === team && u.hp > 0).length;
  const guard = (team, z, watch = false) => {
    const u = spawn(BUILDINGS.hall[m[team].faction], team, -sign(team) * (watch ? 34 : 26), z);
    if (u && watch) { u.watch = { z }; u.lifespan = 26; u.maxHp *= 1.5; u.hp = u.maxHp; }
  };

  function march(team) {
    const city = m[team], { troops, count, escort } = muster(city);
    if (m.tick < city.gateAt) return fail('The gate is recharging.');
    if (!count) return fail('Your reserves are still training.');
    if (count > room(team)) return fail('Field full. Your reserves are safe.');
    const ranks = [0,0];
    for (const troop of troops) {
      const n = ranks[troop.front ? 0 : 1]++;
      const z = [0,-2.2,2.2,-4.4,4.4,-6.6,6.6][n % 7];
      const x = (troop.front ? 25 : 30) + Math.floor(n / 7) * 2;
      const u = spawn(troop.unit.id, team, -sign(team) * x, z);
      if (city.faction === 'horde') {
        u.hp = u.maxHp = Math.round(u.hp * 1.08);
        u.damage *= 1.08;
      }
      if (u.unitId === 'demolisher') u.range = 15;
      if (troop.veteran) {
        u.hp = u.maxHp = Math.round(u.maxHp * 1.35);
        u.damage *= 1.35;
      }
      if (escort && troop.front) {
        u.shield = 100;
        u.escortUntil = s.time + 22;
      }
      city.plots[troop.slot].ready--;
    }
    city.gateAt = m.tick + 60;
    city.marches++;
    city.sent += count;
    if (escort) city.escorts++;
    city.last = { tick: m.tick, units: troops.map(t => t.unit.id), escort };
    const message = (team === 'player' ? 'You sent ' : 'Enemy sent ') + count + (escort ? ' with Escort' : ' troops');
    note(message, team === 'player' ? 'success' : 'warning');
    return ok(message);
  }

  // Both commanders go through this boundary. Only the human inputs need
  // recording since the opponent is deterministic from seed and visible play.
  function act(team, cmd) {
    const city = m[team], wallet = funds(team), { type, slot } = cmd;
    if (!['preparation','playing'].includes(s.status)) return fail('This battle is over.');
    if (type === 'start') {
      if (s.status !== 'preparation') return fail('Already fighting.');
      if (!city.plots.some(Boolean)) return fail('Build a training building first.');
      act('enemy', { type: 'build', slot: 1, kind: 'hall' });
      act('enemy', { type: 'build', slot: 0, kind: 'range' });
      s.status = 'playing';
      for (const side of SIDES) { guard(side,-1.7); guard(side,1.7); }
      return ok('Hold the bridge for extra gold.');
    }
    if (type === 'watch' || type === 'march') {
      if (s.status !== 'playing' || s.paused) return fail('Resume combat first.');
      if (type === 'march') return march(team);
      if (city.watchAt !== null || !breached(s,team)) return fail('The Watch is unavailable.');
      if (room(team) < 4) return fail('Field full.');
      city.watchAt = m.tick;
      for (const z of [-6,-2,2,6]) guard(team,z,true);
      note(team === 'player' ? 'The Watch defends your gate.' : 'Enemy called the Watch.', 'warning');
      return ok('Four guards defend home for 26s.');
    }
    if (!validSlot(slot)) return fail('Select a plot.');
    const p = city.plots[slot];
    if (type === 'build') {
      if (p || !Object.hasOwn(BUILDINGS,cmd.kind)) return fail('Select an empty plot.');
      const def = building(cmd.kind,city.faction);
      if (wallet.gold < def.cost) return fail('Need ' + (def.cost - wallet.gold) + ' more gold.');
      wallet.gold -= def.cost;
      city.plots[slot] = { type: cmd.kind, ready: 0, work: 0, refit: 0, branch: null };
      return ok(def.name + ' built' + (linked(city,slot) ? ' · Linked +15%' : ''));
    }
    if (!p) return fail('Select a building.');
    if (type === 'move' && s.status === 'preparation' && validSlot(cmd.to)) {
      [city.plots[slot], city.plots[cmd.to]] = [city.plots[cmd.to], p];
      return ok('Layout updated.');
    }
    if (type === 'sell') {
      const gold = refund(s,p);
      wallet.gold += gold;
      city.plots[slot] = null;
      return ok('Salvaged ' + gold + ' gold.');
    }
    if (type === 'upgrade' && !p.branch && s.status === 'playing' && Object.hasOwn(BRANCHES,cmd.kind)) {
      const branch = BRANCHES[cmd.kind];
      if (p.ready) return fail('March ready troops before refitting.');
      if (wallet.gold < branch.cost) return fail('Need ' + (branch.cost - wallet.gold) + ' more gold.');
      wallet.gold -= branch.cost;
      p.branch = cmd.kind;
      p.refit = building(p.type,city.faction).seconds * 10;
      return ok(branch.name + ' refit started.');
    }
    return fail('That order is unavailable.');
  }

  function command(cmd) {
    if (!validOrder(cmd)) return fail('Invalid order.');
    const result = act('player',cmd);
    if (result.ok) {
      const entry = { tick: m.tick, type: cmd.type };
      for (const key of commands[cmd.type]) entry[key] = cmd[key];
      m.log.push(entry);
    }
    return result;
  }

  function opponent() {
    const city = m.enemy, { plots } = city, army = muster(city);
    const difficulty = s.difficulty;
    const visible = s.units.filter(u => u.team === 'player');
    const danger = visible.some(u => u.x > 16);
    const send = cmd => act('enemy',cmd);
    if (danger && city.watchAt === null && breached(s,'enemy')) send({type:'watch'});
    if (army.count && m.tick >= city.gateAt) {
      const since = m.tick - (city.last?.tick || 0);
      const target = difficulty === 'easy' ? 6 : 4 + (m.seed + city.marches) % 3;
      if (danger || (army.escort && army.count >= target) || since >= (difficulty === 'easy' ? 250 : 180) ||
        (difficulty === 'hard' && army.escort && visible.some(u => u.x > -6))) send({type:'march'});
    }
    const index = [4,2,3,5].find(i => !plots[i]);
    if (index !== undefined) {
      const cavalry = visible.some(u => UNIT_MAP[u.unitId].role === 'cavalry');
      const shooters = visible.filter(u => u.range > 3).length;
      let kind = ({4:'works',2:'hall',3:'shrine',5:'range'})[index];
      if (index === 4 && (m.seed % 3 === 0 || cavalry)) kind = 'yard';
      if (index === 2 && (shooters >= 3 || m.seed % 3 === 1)) kind = 'stable';
      if (index === 3 && plots[4].type !== 'works') kind = 'works';
      if (index === 5 && !plots.some(p => p?.type === 'shrine')) kind = 'shrine';
      send({type:'build',slot:index,kind});
    } else {
      const slot = [1,0,2,4,5,3].find(i => !plots[i].branch && !plots[i].ready);
      if (slot !== undefined) send({type:'upgrade',slot,kind:(slot + m.seed) % 2 ? 'drill' : 'veteran'});
    }
    city.aiAt = m.tick + ({easy:45,normal:18,hard:7})[difficulty];
  }

  function tick() {
    m.tick++;
    for (const team of SIDES) {
      const city = m[team];
      if (m.tick % 100 === 0) {
        const gold = income(s,team);
        funds(team).gold += gold;
        if (team === 'player') s.stats.goldEarned += gold;
        else s.enemy.goldEarned += gold;
        guard(team,0);
      }
      city.plots.forEach((p,i) => {
        if (!p || p.ready >= capacity(i)) return;
        if (p.refit) { p.refit--; return; }
        const {rate,total} = training(city,i);
        p.work += rate;
        if (p.work >= total) { p.ready++; p.work = 0; }
      });
    }
    if (m.tick >= m.enemy.aiAt) opponent();
  }
  const towerPower = tower => 1.25 * (m[tower.team].plots[tower.z < 0 ? 2 : 5] ? 1.25 : 1);
  return { command, tick, towerPower, structureDamage: .69 };
}

const rules = { setup, attach, validate };
function publicGame(engine) {
  const { state, command, update, serialize, setSpeed, togglePause, drainAudioEvents } = engine;
  return { state, command, update, serialize, setSpeed, togglePause, drainAudioEvents };
}
export function skirmish(options = {}) { return publicGame(createGame(options, rules)); }
export function resume(json) { return publicGame(restoreGame(json, rules)); }

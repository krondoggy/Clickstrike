import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { FACTION, teams } from '../games/castlestrike/skirmish/lineup.js';

const FORMATS = [1, 2, 3];
const PRESENCE_MS = 20_000, INVITE_MS = 90_000, READY_MS = 90_000;
const DISCONNECT_MS = 60_000, RETAIN_MS = 300_000, GAME_MS = 60 * 60_000;
const COOKIE = 'frontier_session';
const randomId = () => randomBytes(16).toString('hex');
const digest = token => createHash('sha256').update(token).digest('hex');
const formats = fn => Object.fromEntries(FORMATS.map(n => [n, fn(n)]));
const publicProfile = ({name, avatar, stats}) => ({name, avatar, stats});
const active = m => m.phase === 'waiting' || m.phase === 'playing';
const username = value => typeof value === 'string' ? value.trim() : '';

class ArenaError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function check(ok, message, status = 400) {
  if (!ok) throw new ArenaError(status, message);
}

async function readAction(req) {
  check(req.method === 'POST', 'Use POST.', 405);
  check(req.headers['content-type']?.split(';')[0].trim().toLowerCase() === 'application/json', 'Expected JSON.', 415);
  const origin = req.headers.origin;
  if (origin) {
    check(URL.canParse(origin) && new URL(origin).host === req.headers.host, 'Wrong origin.', 403);
  }
  check(!['cross-site','same-site'].includes(req.headers['sec-fetch-site']), 'Wrong origin.', 403);
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    check(size <= 2048, 'Request too large.', 413);
    chunks.push(chunk);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch {}
  check(typeof data?.action === 'string', 'Choose an action.');
  return data;
}

// Only game inputs can enter the replay. Identity, time and outcomes come from
// the server. The same rules as single-player validate prices, slots and jobs.
const fields = {
  hire:['job'], assign:['job'], industry:['job'], house:[], keep:[], refundPeasant:[], dismissPeasant:[],
  recruit:['id','slot','point'], move:['slot','to','point'], sell:['slot'], upgrade:['slot','branch'],
  skill:['id'], forge:['tech'],
};
function validateOrder(cmd) {
  const valid = typeof cmd?.type === 'string' && Object.hasOwn(fields, cmd.type);
  check(valid && Object.keys(cmd).every(k => k === 'type' || fields[cmd.type].includes(k)), 'Invalid order.');
  if (cmd.point !== undefined) {
    check(Number.isFinite(cmd.point?.x) && Number.isFinite(cmd.point?.z), 'Invalid position.');
    cmd.point = {x:cmd.point.x, z:cmd.point.z};
  }
  for (const key of ['id','job','tech']) {
    if (cmd[key] !== undefined) check(typeof cmd[key] === 'string' && cmd[key].length <= 40, 'Invalid order.');
  }
  for (const key of ['slot','to','branch']) {
    if (cmd[key] !== undefined) check(Number.isInteger(cmd[key]), 'Invalid order.');
  }
}

// One process owns the lobby and simulations. Only profiles, hashed session
// keys and completed results survive a restart. Replace the whole file in a
// single rename so a win can never be saved without its corresponding loss.
export function createArena({
  file = process.env.ARENA_FILE || path.join(homedir(), '.castle-strike', 'arena.json'),
  now = Date.now,
  // Behind a proxy every request arrives from the proxy's address. Name the
  // one header that proxy always overwrites (Fly-Client-IP on Fly.io), never
  // a client-supplied list such as X-Forwarded-For.
  clientIpHeader = process.env.ARENA_CLIENT_IP_HEADER,
} = {}) {
  const ipHeader = clientIpHeader?.toLowerCase();
  const profiles = new Map(), sessions = new Map(), presence = new Map();
  const invites = new Map(), matches = new Map(), playing = new Map();
  const recent = new Map();
  function limit(key, maximum, time, message) {
    const times = (recent.get(key) || []).filter(t => time - t < 60_000);
    check(times.length < maximum, message, 429);
    times.push(time);
    recent.set(key, times);
  }
  function register(p) {
    profiles.set(p.name.toLowerCase(), p);
    sessions.set(p.hash, p);
  }
  if (existsSync(file)) {
    const store = JSON.parse(readFileSync(file, 'utf8'));
    if (store.version !== 1) throw Error('Unsupported Castle Strike leaderboard file');
    store.profiles.forEach(register);
  }
  function persist() {
    mkdirSync(path.dirname(file), {recursive:true, mode:0o700});
    const tmp = file + '.' + randomId() + '.tmp';
    try {
      writeFileSync(tmp, JSON.stringify({version:1, profiles:[...profiles.values()]}), {mode:0o600, flag:'wx', flush:true});
      renameSync(tmp, file);
    } catch (error) {
      rmSync(tmp, {force:true});
      throw error;
    }
  }

  function signup({name, avatar}, req, res, time) {
    name = username(name);
    check(/^[A-Za-z0-9_]{2,16}$/.test(name), 'Use 2–16 letters, numbers or underscores.');
    check(FACTION.includes(avatar), 'Choose an avatar.');
    check(!profiles.has(name.toLowerCase()), 'That username is taken.', 409);
    // Use the connected address, or the trusted proxy's header when configured.
    const address = (ipHeader && req.headers[ipHeader]) || req.socket.remoteAddress;
    limit(address, 10, time, 'Too many signups. Try again in a minute.');
    const token = randomBytes(32).toString('hex');
    const p = {name, avatar, hash:digest(token), stats:formats(() => ({rating:1000, wins:0, losses:0}))};
    register(p);
    try { persist(); }
    catch (error) {
      profiles.delete(name.toLowerCase());
      sessions.delete(p.hash);
      throw error;
    }
    const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader('Set-Cookie', COOKIE + '=' + token + '; Path=/api/arena; Max-Age=31536000; SameSite=Strict; HttpOnly' + (secure ? '; Secure' : ''));
    return p;
  }

  function lobby(p, time) {
    const m = playing.get(p);
    if (p && !m) presence.set(p, time);
    const boards = formats(n => [...profiles.values()]
      .filter(v => v.stats[n].wins + v.stats[n].losses)
      .sort((a,b) => b.stats[n].rating - a.stats[n].rating || b.stats[n].wins - a.stats[n].wins || a.name.localeCompare(b.name))
      .slice(0,100).map(publicProfile));
    return {
      me:p ? publicProfile(p) : null,
      online:[...presence.keys()].filter(v => v !== p && !playing.has(v)).map(publicProfile),
      boards,
      challenges:[...invites.values()].filter(c => c.from === p || c.to === p)
        .map(({id,from,to,teamSize}) => ({id,from:from.name,to:to.name,teamSize})),
      match:m ? {id:m.id,teamSize:m.teamSize,opponent:m.players.find(v => v !== p).name} : null,
    };
  }

  function accept(c, opponentFaction, time) {
    const {from,to,teamSize,faction} = c;
    const m = {
      id:randomId(), teamSize, faction, opponentFaction, seed:randomBytes(4).readUInt32LE(),
      players:[from,to], ready:[false,false], seen:[time,time], created:time,
      phase:'waiting', winner:null, reason:'', orders:[], counts:[0,0], tick:0, delta:[0,0],
    };
    matches.set(m.id, m);
    for (const p of m.players) {
      playing.set(p, m);
      presence.delete(p);
    }
    for (const [id, other] of invites) {
      if (playing.has(other.from) || playing.has(other.to)) invites.delete(id);
    }
  }

  function finish(m, winner, reason, time) {
    if (!active(m)) return;
    if (winner !== null) {
      const index = winner / 3, n = m.teamSize;
      const won = m.players[index].stats[n], lost = m.players[1-index].stats[n];
      const change = Math.round(32 / (1 + 10 ** ((won.rating - lost.rating) / 400)));
      m.players[index].stats[n] = {...won, rating:won.rating + change, wins:won.wins + 1};
      m.players[1-index].stats[n] = {...lost, rating:lost.rating - change, losses:lost.losses + 1};
      try {
        persist();
        m.delta[index] = change;
        m.delta[1-index] = -change;
      } catch (error) {
        m.players[index].stats[n] = won;
        m.players[1-index].stats[n] = lost;
        winner = null;
        reason = 'Rankings unavailable. No rating change.';
        console.error('Could not save Castle Strike rankings', error);
      }
    }
    m.winner = winner;
    m.rating = m.players.map(p => p.stats[m.teamSize].rating);
    m.phase = winner === null ? 'cancelled' : 'finished';
    m.reason = reason;
    m.finished = time;
    m.game = null;
    for (const p of m.players) playing.delete(p);
  }

  function advance(m, time) {
    if (!active(m)) {
      if (time - m.finished >= RETAIN_MS) matches.delete(m.id);
      return;
    }
    if (m.phase === 'waiting') {
      if (time - m.created >= READY_MS) finish(m, null, 'Ready check expired.', time);
      return;
    }
    const drop = Math.min(...m.seen) + DISCONNECT_MS;
    const end = m.started + GAME_MS;
    const target = Math.floor((Math.min(time, drop, end) - m.started) / 100);
    if (target > m.tick) {
      // A simulation failure in the background timer must not take the other
      // battles down with it, or grant points to either player.
      try { m.game.update((target - m.tick) / 10); }
      catch (error) {
        console.error('Castle Strike battle interrupted', error);
        return finish(m, null, 'Battle interrupted. No rating change.', time);
      }
      m.game.drainAudioEvents();
      m.tick = m.game.state.muster.tick;
      const status = m.game.state.status;
      if (status !== 'playing') return finish(m, status === 'victory' ? 0 : 3, 'Castle destroyed.', time);
    }
    if (time >= end) return finish(m, null, 'One-hour time limit reached.', time);
    if (time >= drop) {
      // A server/network outage shared by both players must not award a win.
      if (time - Math.max(...m.seen) >= DISCONNECT_MS - 5000) {
        return finish(m, null, 'Both commanders disconnected.', time);
      }
      finish(m, m.seen[0] < m.seen[1] ? 3 : 0, 'Commander disconnected.', time);
    }
  }

  function sweep(time) {
    for (const [key,times] of recent) if (time - times.at(-1) >= 60_000) recent.delete(key);
    for (const [p, last] of presence) if (time - last >= PRESENCE_MS) presence.delete(p);
    for (const [id,c] of invites) if (time - c.created >= INVITE_MS) invites.delete(id);
    for (const m of matches.values()) advance(m, time);
  }

  function battle(m, p, {action, cmd, after = 0}, time) {
    const index = m?.players.indexOf(p);
    check(index >= 0, 'Battle unavailable.', 404);
    check(Number.isInteger(after) && after >= 0 && after <= m.orders.length, 'Invalid order offset.');
    const seat = index * 3;
    m.seen[index] = time;
    if (action === 'ready' && m.phase === 'waiting') {
      m.ready[index] = true;
      if (m.ready.every(Boolean)) {
        const {teamSize,faction,opponentFaction,seed} = m;
        m.game = teams({frontier:true, humans:[0,3], teamSize, faction, opponentFaction, seed});
        m.phase = 'playing';
        m.started = time;
        m.seen.fill(time);
      }
    }
    // A late cancel from the briefing must never forfeit a live match.
    if ((action === 'cancel' || action === 'resign') && m.phase === 'waiting') {
      finish(m, null, 'Battle cancelled.', time);
    }
    if (action === 'resign' && m.phase === 'playing') finish(m, 3 - seat, 'Commander resigned.', time);
    if (action === 'order' && active(m)) {
      check(m.phase === 'playing', 'Wait for both commanders.', 409);
      // Bound replay size without letting one captain eat the other's budget.
      check(m.counts[index] < 12500, 'Order limit reached.', 429);
      validateOrder(cmd);
      const result = m.game.command(cmd, seat);
      check(result.ok, result.message);
      m.counts[index]++;
      m.orders.push({tick:m.tick, seat, cmd});
    }
    const {id,teamSize,faction,opponentFaction,seed,tick,phase,winner,reason} = m;
    return {
      id, teamSize, seat, opponent:m.players[1-index].name, faction, opponentFaction, seed, tick,
      phase, ready:m.ready[index], after, orders:m.orders.slice(after), winner, reason,
      delta:m.delta[index], rating:m.rating?.[index] ?? p.stats[teamSize].rating,
    };
  }

  function dispatch(data, req, res) {
    const {action, name, teamSize, id, faction} = data;
    const token = req.headers.cookie?.match(/(?:^|;\s*)frontier_session=([a-f0-9]{64})(?:;|$)/)?.[1];
    const p = token && sessions.get(digest(token));
    const time = now();
    if (['ready','sync','order','resign','cancel'].includes(action)) {
      check(p, 'Create a commander first.', 401);
      const m = matches.get(id);
      if (m) advance(m, time);
      return battle(matches.get(id), p, data, time);
    }
    sweep(time);
    if (action === 'lobby') return lobby(p, time);
    if (action === 'signup') {
      check(!p, 'This browser already has a commander.', 409);
      return lobby(signup(data, req, res, time), time);
    }
    check(p, 'Create a commander first.', 401);
    check(!playing.has(p), 'You already have a battle.', 409);
    if (action === 'challenge') {
      const to = profiles.get(username(name).toLowerCase());
      check(to && presence.has(to), 'Commander unavailable.', 409);
      check(to !== p, 'Choose another commander.');
      check(!playing.has(to), 'That commander is in battle.', 409);
      check(FORMATS.includes(teamSize) && FACTION.includes(faction), 'Choose a battle size and faction.');
      for (const c of invites.values()) {
        check(c.from !== p && !(c.from === to && c.to === p), 'A challenge is already pending.', 409);
      }
      limit(p, 6, time, 'Too many challenges. Try again in a minute.');
      const invitation = randomId();
      invites.set(invitation, {id:invitation, from:p, to, teamSize, faction, created:time});
    } else if (action === 'accept' || action === 'decline') {
      const c = invites.get(id);
      check(c && (c.to === p || (action === 'decline' && c.from === p)), 'Challenge unavailable.', 404);
      if (action === 'decline') invites.delete(id);
      else {
        check(FACTION.includes(faction), 'Choose a faction.');
        accept(c, faction, time);
      }
    } else throw new ArenaError(400, 'Unknown action.');
    return lobby(p, time);
  }

  const timer = setInterval(() => sweep(now()), 1000).unref();
  async function handler(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    try {
      const result = dispatch(await readAction(req), req, res);
      res.end(JSON.stringify(result));
    } catch (error) {
      const known = error instanceof ArenaError;
      if (!known) console.error('Castle Strike arena unavailable', error);
      res.statusCode = known ? error.status : 503;
      res.end(JSON.stringify({error:known ? error.message : 'Arena temporarily unavailable.'}));
    }
  }
  handler.close = () => clearInterval(timer);
  return handler;
}

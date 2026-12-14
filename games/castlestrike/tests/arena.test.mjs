import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createArena } from '../../../scripts/arena.mjs';
import { teams } from '../skirmish/lineup.js';
import { replica } from '../skirmish/online.js';

// Exercise the actual HTTP and cookie boundary with independent clients and a
// controllable wall clock. No polling delays or privileged game-state edits.
async function setup(t, options = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'frontier-test-'));
  const file = path.join(dir, 'arena.json');
  let time = 0;
  const start = () => createArena({file, now:() => time, ...options});
  let arena = start();
  const server = createServer((req,res) => arena(req,res));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    arena.close();
    server.close();
    rmSync(dir,{recursive:true,force:true});
  });
  const url = 'http://127.0.0.1:' + server.address().port + '/api/arena';
  function client() {
    let cookie = '';
    return async (action, data = {}, code = 200, headers = {}) => {
      const response = await fetch(url, {
        method:'POST', headers:{'Content-Type':'application/json', cookie, ...headers},
        body:JSON.stringify({action,...data}),
      });
      const result = await response.json();
      assert.equal(response.status, code, action + ' ' + (result.error || ''));
      if (code !== 200) assert.ok(result.error);
      if (response.headers.has('set-cookie')) {
        const header = response.headers.get('set-cookie');
        assert.match(header, /HttpOnly/);
        assert.match(header, /SameSite=Strict/);
        cookie = header.split(';')[0];
        assert.ok(!readFileSync(file,'utf8').includes(cookie.split('=')[1]));
      }
      assert.ok(!JSON.stringify(result).includes('"hash"'));
      return result;
    };
  }
  const a = client(), b = client(), other = client();
  await a('signup',{name:'Atlas',avatar:'storm'});
  await b('signup',{name:'Bea',avatar:'undead'});
  async function invite(teamSize = 1) {
    await b('lobby');
    const lobby = await a('challenge',{name:'Bea',teamSize,faction:'alliance'});
    return lobby.challenges[0].id;
  }
  async function match(size = 1) {
    const id = await invite(size);
    const accepted = await b('accept',{id,faction:'horde'});
    const {match} = await a('lobby');
    assert.equal(match.id,accepted.match.id);
    return match.id;
  }
  async function fight(size) {
    const id = await match(size);
    await a('ready',{id});
    await b('ready',{id});
    return id;
  }
  return {a,b,other,client,invite,match,fight, wait:ms => {time += ms;}, restart() { arena.close(); arena = start(); }};
}

test('profiles bind to a browser and usernames are unique, even across restarts', async t => {
  const {a,b,other,restart} = await setup(t);
  assert.equal((await other('lobby')).me,null);
  await other('signup',{name:'atlas',avatar:'alliance'},409);
  await other('signup',{name:'<img>',avatar:'alliance'},400);
  await other('signup',{name:'Cee',avatar:'fake'},400);
  await other('challenge',{name:'Atlas',teamSize:1,faction:'alliance'},401);
  await a('lobby',{},403,{origin:'https://example.org'});
  await a('lobby',{},415,{'Content-Type':'text/plain'});
  await a('lobby',{large:'a'.repeat(4096)},413);
  restart();
  assert.equal((await b('lobby')).me.avatar,'undead');
  const lobby = await a('lobby');
  assert.equal(lobby.me.name,'Atlas');
  assert.deepEqual(lobby.online.map(p => p.name),['Bea']);
  assert.deepEqual(lobby.boards,{1:[],2:[],3:[]});
});

test('only the challenged opponent can accept, invitations and lobby presence expire', async t => {
  const {a,b,other,wait,invite} = await setup(t);
  await other('signup',{name:'Cee',avatar:'oath'});
  await a('challenge',{name:'Atlas',teamSize:1,faction:'horde'},400);
  await a('challenge',{name:'Bea',teamSize:4,faction:'horde'},400);
  const id = await invite(2);
  await a('accept',{id,faction:'horde'},404);
  await other('decline',{id},404);
  await other('accept',{id,faction:'horde'},404);
  await b('decline',{id});
  assert.deepEqual((await a('lobby')).challenges,[]);
  await a('decline',{id:await invite()});
  const stale = await invite();
  wait(91000);
  await b('accept',{id:stale,faction:'horde'},404);
  assert.deepEqual((await b('lobby')).online,[]);
});

test('signup and challenge throttles expire after one minute', async t => {
  const {a,client,invite,wait} = await setup(t);
  for (let i=0; i<8; i++) await client()('signup',{name:'New'+i,avatar:'storm'});
  const profile = {name:'New8',avatar:'storm'};
  await client()('signup',profile,429,{'X-Forwarded-For':'192.0.2.1'});
  for (let i=0; i<6; i++) await a('decline',{id:await invite()});
  await a('challenge',{name:'Bea',teamSize:1,faction:'alliance'},429);
  wait(60000);
  await client()('signup',profile);
  await invite();
});

test('behind a proxy, signups throttle per client address from the configured header only', async t => {
  const {client} = await setup(t, {clientIpHeader:'Fly-Client-IP'});
  for (let i=0; i<10; i++) await client()('signup',{name:'Far'+i,avatar:'storm'},200,{'Fly-Client-IP':'192.0.2.1'});
  await client()('signup',{name:'Far10',avatar:'storm'},429,{'Fly-Client-IP':'192.0.2.1','X-Forwarded-For':'192.0.2.9'});
  await client()('signup',{name:'Near',avatar:'storm'},200,{'Fly-Client-IP':'192.0.2.2'});
});

test('briefing cancellation never forfeits a match that already started', async t => {
  const {a,b,match,fight} = await setup(t);
  const first = await match();
  await b('ready',{id:first});
  assert.equal((await a('cancel',{id:first})).phase,'cancelled');
  assert.equal((await b('sync',{id:first})).delta,0);
  const id = await fight();
  assert.equal((await a('cancel',{id})).phase,'playing');
  assert.equal((await b('sync',{id})).winner,null);
  assert.equal((await a('resign',{id})).winner,3);
});

test('both captains must ready, then only valid, server-timestamped orders enter replay', async t => {
  const {a,b,other,match,wait} = await setup(t);
  await other('signup',{name:'Cee',avatar:'oath'});
  const id = await match(3);
  await other('sync',{id},404);
  await other('resign',{id},404);
  await a('order',{id,cmd:{type:'hire',job:'gold'}},409);
  const ready = await a('ready',{id});
  assert.equal(ready.phase,'waiting');
  assert.equal(ready.ready,true);
  wait(8000);
  const start = await b('ready',{id});
  assert.equal(start.seat,3);
  assert.equal(start.tick,0);
  assert.equal(start.phase,'playing');
  await b('winner',{id,winner:3},409);
  await b('order',{id,cmd:{type:'recruit',slot:0,id:'footman'}},400);
  await b('order',{id,cmd:{type:'move',slot:0,point:{x:null,z:0}}},400);
  await b('order',{id,cmd:{type:'grant',amount:5000}},400);
  const cmd = {type:'hire',job:'gold'};
  await b('order',{id,cmd,tick:6000,seat:0});
  wait(255);
  const guard = {type:'recruit',slot:0,id:'footman'};
  const partial = await a('order',{id,cmd:guard,after:1});
  assert.deepEqual(partial.orders,[{seat:0,tick:2,cmd:guard}]);
  wait(35000);
  const replay = await b('sync',{id});
  assert.deepEqual(replay.orders,[{seat:3,tick:0,cmd},...partial.orders]);
  assert.equal(replay.tick,352);
  assert.equal(replay.teamSize,3);
  const outcome = await b('resign',{id});
  assert.equal(outcome.winner,0);
  assert.equal(outcome.delta,-16);
  assert.equal((await b('resign',{id})).rating,984);
  assert.equal((await a('sync',{id})).rating,1016);
  assert.equal((await a('lobby')).match,null);
  wait(301000);
  await a('sync',{id},404);
});

test('unready battles and shared outages cancel while a lone disconnect forfeits', async t => {
  const {a,b,match,fight,wait} = await setup(t);
  const waiting = await match();
  await a('ready',{id:waiting});
  wait(91000);
  assert.equal((await b('ready',{id:waiting})).phase,'cancelled');
  assert.equal((await b('resign',{id:await match()})).phase,'cancelled');
  const both = await fight();
  wait(61000);
  assert.equal((await a('sync',{id:both})).phase,'cancelled');
  assert.deepEqual((await a('lobby')).boards[1],[]);
  const id = await fight(2);
  wait(45000);
  await b('sync',{id});
  wait(16000);
  const result = await b('sync',{id});
  assert.equal(result.winner,3);
  assert.equal(result.rating,1016);
  assert.equal((await a('lobby')).boards[2][0].name,'Bea');
});

test('a real castle fall matches the replay and commits exactly one ranked result', async t => {
  const {a,b,fight,wait,restart} = await setup(t);
  const id = await fight(1);
  const send = cmd => a('order',{id,cmd});
  await send({type:'recruit',id:'footman',slot:0});
  await send({type:'recruit',id:'footman',slot:1});
  await send({type:'hire',job:'gold'});
  let end;
  for (let n=1; n<=40; n++) {
    wait(50000);
    await a('sync',{id});
    end = await b('sync',{id});
    if (end.phase !== 'playing') break;
    if (n%2===0 && n<=8) await send({type:'upgrade',slot:n%4===2?0:1,...(n>4 ? {branch:1} : {})});
  }
  assert.equal(end.phase,'finished');
  assert.equal(end.winner,0);
  assert.equal(end.reason,'Castle destroyed.');
  assert.equal(replica(end).state.status,'defeat');
  assert.equal(replica(await a('sync',{id})).state.status,'victory');
  const replay = teams({...end,frontier:true,humans:[0,3]});
  const advance = tick => {
    while (replay.state.muster.tick < tick && replay.state.status === 'playing') replay.update(.1);
  };
  for (const {tick,cmd,seat} of end.orders) {
    advance(tick);
    assert.equal(replay.command(cmd,seat).ok,true);
  }
  advance(end.tick);
  assert.equal(replay.state.status,'victory');
  assert.equal(replay.state.muster.tick,end.tick);
  await a('resign',{id});
  restart();
  const {boards,me} = await a('lobby');
  assert.deepEqual(boards[1].map(p => p.name),['Atlas','Bea']);
  assert.deepEqual(me.stats[1],{rating:1016,wins:1,losses:0});
  assert.deepEqual(boards[1][1].stats[1],{rating:984,wins:0,losses:1});
  assert.deepEqual(boards[2],[]);
  assert.deepEqual(boards[3],[]);
});

test('both captains reconcile camp previews without double spending',async t=>{
  const {a,b,fight,wait}=await setup(t);
  const id=await fight(2);
  const west=replica(await a('sync',{id}));
  const east=replica(await b('sync',{id}));
  const gold={type:'hire',job:'gold'},wood={type:'hire',job:'lumber'};
  assert.ok(west.preview(gold).ok);
  assert.ok(east.preview(wood).ok);
  assert.equal(east.state.gold,225);
  assert.equal(west.offset,0);
  east.reset();
  assert.equal(east.state.gold,300);
  await b('order',{id,cmd:wood});
  wait(200);
  west.sync(await a('order',{id,cmd:gold,after:west.offset}));
  east.sync(await b('sync',{id,after:east.offset}));
  for(const view of [west,east]){
    assert.equal(view.offset,2);
    assert.equal(view.state.muster.leaders[0].peasants.length,1);
    assert.equal(view.state.gold,225);
    assert.equal(view.state.enemy.gold,225);
  }
  const orc={type:'recruit',slot:5,id:'grunt'};
  assert.ok(east.preview(orc).ok);
  await b('order',{id,cmd:orc});
  wait(35000);
  west.sync(await a('sync',{id,after:west.offset}));
  east.sync(await b('sync',{id,after:east.offset}));
  const enemy=west.state.units.find(u=>u.commander===3);
  const own=east.state.units.find(u=>u.commander===0);
  assert.equal(own.unitId,'grunt');
  assert.equal(own.x,-enemy.x);
  assert.equal(own.z,enemy.z);
  assert.deepEqual(east.state.muster.leaders[0],west.state.muster.leaders[3]);
});

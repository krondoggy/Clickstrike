import test from 'node:test';
import assert from 'node:assert/strict';
import { teams } from '../skirmish/lineup.js';
import { CARDS, FACTION, TROOPS } from '../skirmish/armies.js';
import { inspectUnit, marchWave } from '../skirmish/inspection.js';

const act=(g,type,args={})=>{
  const r=g.command({type,...args});
  assert.ok(r.ok,r.message);
};
const board=(s,slot,commander=0)=>inspectUnit(s,{commander,slot});

test('Next-march stats match deployment for every unit, including hero growth and training',()=>{
  for(const faction of FACTION){
    const game=teams({faction}),s=game.state,leader=s.muster.leaders[0];
    s.wave=6;
    leader.forge={power:2,health:3,haste:4};
    // Spread the formation out so Pack Hunt and Sunwall both have eligible slots.
    TROOPS[faction].forEach((d,j)=>{
      leader.slots[j]={id:d.id,rank:j%3+1};
      leader.skills[d.id]=j%4;
    });
    const next=TROOPS[faction].map((_,j)=>board(s,j));
    act(game,'start');
    for(const [slot,plan] of next.entries()){
      const u=s.units.find(u=>u.commander===0&&u.slot===slot);
      assert.equal(plan.wave,7);
      assert.equal(plan.id,u.unitId);
      assert.equal(plan.rank,u.rank);
      assert.equal(plan.tier,u.specialLevel);
      const p=plan.stats;
      for(const key of ['maxHp','damage','armor','range','shield','level'])assert.equal(p[key],u[key],plan.id+' '+key);
      assert.equal(p.attackInterval,u.attackSpeed);
      assert.equal(p.health,u.hp);
    }
  }
});

test('Clicking a slot uses the right commander, promotion, pack or shield and hides enemy plans',()=>{
  const game=teams({faction:'alliance',allies:['horde','grove']}),s=game.state;
  assert.equal(board(s,23),null);
  act(game,'recruit',{id:'footman',slot:23});
  act(game,'recruit',{id:'archer',slot:19});
  assert.equal(board(s,19).stats.shield,70);
  act(game,'upgrade',{slot:19});
  assert.equal(board(s,19).stats.maxHp,271);
  const ally=s.muster.leaders[1];
  ally.slots[0]={id:'grunt',rank:1};
  ally.slots[1]={id:'grunt',rank:1};
  const preview=board(s,0,1);
  assert.equal(preview.commander,1);
  assert.ok(preview.stats.attackInterval<CARDS.grunt.attackSpeed);
  assert.equal(board(s,0,3),null);
  s.wave=5;
  assert.deepEqual([0,1,2].map(i=>marchWave(s,i)),[7,8,6]);
});

test('Inspection follows a specific fighter, including effects and cast timing, until death',()=>{
  const g=teams({faction:'alliance'}),s=g.state;
  act(g,'recruit',{id:'footman',slot:23});
  act(g,'start');
  const u=s.units.find(u=>u.commander===0),enemy=s.units.find(u=>u.team==='enemy');
  const selected=()=>inspectUnit(s,u.id);
  assert.equal(inspectUnit(s,enemy.id).team,'enemy');
  assert.equal(selected().readiness,'Ready');
  u.hp-=100;u.shield=25;u.armorBreak=3;u.hasteTime=3;u.curseTime=2;
  u.specialReady=s.time+5.1;u.specialLevel=2;
  const snapshot=JSON.stringify(s),view=selected();
  assert.equal(JSON.stringify(s),snapshot);
  assert.equal(view.stats.health,u.hp);
  assert.equal(view.stats.shield,25);
  assert.equal(view.stats.armor,u.armor-3);
  assert.ok(view.stats.attackInterval<u.attackSpeed);
  assert.ok(view.stats.damage<u.damage);
  assert.ok(view.stats.statuses.includes('Cursed'));
  assert.equal(view.readiness,'6s');
  assert.equal(view.tier,2);
  u.castAt=s.time+.2;
  assert.equal(selected().readiness,'Casting');
  act(g,'upgrade',{slot:23});
  assert.equal(selected().rank,1);
  assert.equal(board(s,23).rank,2);
  s.units.push({...u,id:'second-copy',hp:300});
  u.hp=0;
  assert.equal(selected(),null);
  assert.equal(inspectUnit(s,'second-copy').stats.health,300);
});

test('A raised guard has its own health and cannot cast the regular special',()=>{
  const g=teams({faction:'undead'}),s=g.state;
  act(g,'recruit',{id:'skeleton',slot:12});
  act(g,'start');
  const u=s.units.find(u=>u.commander===0);
  Object.assign(u,{summonedBy:'caster',hp:42,maxHp:80});
  const view=inspectUnit(s,u.id);
  assert.equal(view.stats.health,42);
  assert.equal(view.tier,null);
  assert.equal(view.readiness,'Summoned');
});

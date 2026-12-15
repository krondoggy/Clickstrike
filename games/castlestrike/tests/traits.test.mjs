import test from 'node:test';
import assert from 'node:assert/strict';
import { ABILITY_RULES, UNIT_MAP } from '../src/data.js';
import { ARMIES, CARDS, TROOPS } from '../skirmish/armies.js';
import { LESSONS, SPECIALS } from '../skirmish/specials.js';
import { teams, resume } from '../skirmish/lineup.js';
import { inspectUnit } from '../skirmish/inspection.js';

test('Each army fields ten distinct innate abilities alongside its specials and Academy lessons',()=>{
  const abilities=new Set(),names=new Set();
  for(const faction of Object.keys(ARMIES)){
    assert.equal(TROOPS[faction].length,10);
    for(const card of TROOPS[faction]){
      const {id,abilityId}=card;
      assert.equal(UNIT_MAP[id].abilityId,abilityId);
      assert.equal(card.abilityDescription,card.text);
      const rule=ABILITY_RULES[abilityId];
      assert.ok(rule,id);
      if(rule.text)assert.equal(card.text,rule.text);
      if(rule.activate)assert.ok(rule.cooldown>0,id);
      if(card.role==='siege')assert.ok(rule.radius>0&&rule.damageRatio>0,id);
      assert.ok(!abilities.has(abilityId),id+' reuses '+abilityId);
      abilities.add(abilityId);
      assert.equal(LESSONS[id].length,3);
      for(const name of [card.ability,SPECIALS[id].name,...LESSONS[id].map(l=>l.name)]){
        assert.ok(!names.has(name.toLowerCase()),name);
        names.add(name.toLowerCase());
      }
    }
  }
  assert.equal(abilities.size,60);
  assert.equal(names.size,300);
});

// Stage single-wave fights with real formation ownership, attack release,
// mitigation, status timers and death handling. Suppress opening spells.
function fight(left,right){
  const g=teams({faction:CARDS[left[0]].faction,opponentFaction:CARDS[right[0]].faction,
    teamSize:1,humans:[0,3],seed:47});
  const s=g.state;
  for(const [side,units] of [[0,left],[3,right]]){
    const l=s.muster.leaders[side];l.keep=3;
    units.forEach((id,i)=>l.slots[i*2]={id,rank:1});
  }
  assert.ok(g.command({type:'start'}).ok);
  const fighters=Object.fromEntries(s.units.map(u=>[u.unitId,u]));
  for(const u of s.units){
    const side=u.team==='player'?-1:1;
    Object.assign(u,{x:side,z:0,shield:0,speed:.01,cooldown:10,nextAttackAt:10,
      abilityCooldown:10,specialReady:10});
  }
  const attack=(id,target)=>{
    Object.assign(fighters[id],{cooldown:0,nextAttackAt:s.time,targetId:fighters[target].id,targetCommitUntil:s.time+4});
  };
  return {g,s,fighters,attack};
}

test('Hot rivets open the armor on one hit, then ricochet without recursively breaking armor',()=>{
  const {g,fighters:{engineer,grunt,shaman,wyvern},attack}=fight(['engineer'],['grunt','shaman','wyvern']);
  engineer.x=-1.5;shaman.z=2;wyvern.z=-2;
  attack('engineer','grunt');
  g.update(1);
  assert.equal(grunt.armorBreak,2);
  assert.equal(shaman.hp,shaman.maxHp);
  g.update(1.7);
  assert.ok(shaman.hp<shaman.maxHp);
  assert.equal(shaman.armorBreak,0);
  assert.equal(wyvern.hp,wyvern.maxHp);
});

test('War drums use proximity and restore only wounded allies below half health',()=>{
  const {g,fighters:f}=fight(['drummer','grunt','shaman','ironmaw','raider','tauren'],['footman']);
  f.drummer.abilityCooldown=0;
  ['grunt','shaman','ironmaw','raider','tauren'].forEach((key,i)=>{
    f[key].z=i+1;f[key].hp=i===1?f[key].maxHp/2:80;
  });
  g.update(.1);
  assert.equal(f.grunt.hp,110);
  assert.equal(f.shaman.hp,f.shaman.maxHp/2);
  assert.equal(f.raider.hasteTime,5);
  assert.equal(f.tauren.hasteTime,0);
  assert.equal(f.tauren.hp,80);
  assert.equal(f.drummer.abilityCooldown,7);
});

test('Soul scythe reaps one wounded secondary target, hitting twice as hard through a curse',()=>{
  function reap(curseTime){
    const {g,fighters:{grunt,shaman,raider},attack}=fight(['reaper'],['grunt','shaman','raider']);
    shaman.z=2;raider.z=-2;
    shaman.hp=120;raider.hp=160;raider.curseTime=curseTime;
    attack('reaper','grunt');g.update(.5);
    assert.ok(grunt.hp<grunt.maxHp);
    assert.equal(shaman.hp,120);
    return 160-raider.hp;
  }
  const ordinary=reap(0);
  assert.ok(ordinary>0);
  assert.ok(Math.abs(reap(3)-2*ordinary)<1e-6);
});

test('Fell sting suppresses healing until cleansed and the live readout tracks it',()=>{
  const {g,s,fighters:{footman,priest,wyvern},attack}=fight(['wyvern'],['footman','priest']);
  wyvern.x=-5;priest.z=5;footman.hp=200;
  attack('wyvern','footman');g.update(1);
  assert.equal(footman.poison,9);
  assert.ok(inspectUnit(s,footman.id).stats.statuses.includes('Healing −35%'));
  const noHeal=resume(g.serialize());noHeal.update(.1);
  priest.abilityCooldown=0;g.update(.1);
  const gain=footman.hp-noHeal.state.units.find(u=>u.id===footman.id).hp;
  assert.ok(Math.abs(gain-65*1.15*.65)<1e-6);
  footman.poisons.length=0;priest.abilityCooldown=0;
  const before=footman.hp;g.update(.1);
  assert.ok(Math.abs(footman.hp-before-65*1.15)<1e-6);
  assert.ok(!inspectUnit(s,footman.id).stats.statuses.includes('Healing −35%'));
});

test('Rally cannot extend a timed Candlelight ward',()=>{
  const {g,fighters:{abbess,vigil}}=fight(['abbess','vigil'],['grunt']);
  vigil.hp-=10;
  abbess.abilityCooldown=0;
  g.update(.1);
  assert.ok(vigil.shield>0);
  g.update(3);
  vigil.rallyTime=3;
  g.update(1);
  assert.ok(vigil.rallyTime>0);
  assert.equal(vigil.shield,0);
});

test('Charging a structure still shields the Crusader and its nearest companion',()=>{
  const {g,s,fighters:{crusader,vigil}}=fight(['crusader','vigil'],['grunt']);
  const tower=s.structures.find(t=>t.team==='enemy'&&t.kind==='tower');
  tower.nextAttackAt=10;tower.cooldown=10;
  Object.assign(crusader,{x:tower.x-2,z:tower.z,chargeDistance:5,cooldown:0,nextAttackAt:0,
    targetId:tower.id,targetCommitUntil:4});
  vigil.x=tower.x-4;vigil.z=tower.z;
  g.update(.6);
  assert.ok(crusader.chargeUsed&&tower.hp<tower.maxHp);
  assert.equal(crusader.shield,24);
  assert.equal(vigil.shield,24);
});

test('A Soulbell shell retains its curse and ground splash when restored in flight',()=>{
  const {g,fighters:{graveengine,grunt,raider,wyvern},attack}=fight(['graveengine'],['grunt','raider','wyvern']);
  graveengine.x=-9;raider.z=2;wyvern.z=-2;
  attack('graveengine','grunt');g.update(.8);
  assert.equal(g.state.projectiles[0].abilityId,'deathKnell');
  const restored=resume(g.serialize());
  const oldSave=JSON.parse(g.serialize());
  oldSave.projectiles[0].abilityId='splash';
  const legacy=resume(JSON.stringify(oldSave));
  g.update(.9);restored.update(.9);legacy.update(.9);
  assert.equal(restored.serialize(),g.serialize());
  assert.equal(legacy.serialize(),g.serialize());
  assert.ok(grunt.curseTime>0&&raider.curseTime>0);
  assert.equal(wyvern.curseTime,0);
});

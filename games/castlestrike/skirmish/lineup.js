import { SPECIALS, MAX_SKILL, costOf, castSpecial } from './specials.js';
import { createGame, restoreGame } from '../src/engine.js';
import { COSTS, TECH, newForge, forgeLevel, nextResearch } from './forge.js';
import { UNIT_MAP } from '../src/data.js';
import { FACTION, TROOPS, SHIELD_SECONDS, front, price, unlock, covered, pack, profile, HARVEST } from './armies.js';
export { FACTION, TROOPS, SHIELD_SECONDS, front, price, unlock, covered } from './armies.js';

export const KEY = 'castle-strike-teams-v1';
export const WAVE = 350; // tenths of a second, one opposing pair per turn
export const KEEP_X = 90;
export const OUTER_X = 42, INNER_X = 76;
export const CAMPS = [{x:-62,z:-23},{x:-26,z:-23},{x:-45,z:23}];
export const FILE_SPACING = 3.15;
export const ROW_SPACING = 3;
export const SIDES = ['player','enemy'];
export const COLORS = ['#59c6ff','#81edc6','#c997ff','#ff6460','#ffaf59','#ff81ad'];
export const NAMES = ['You','Rowan','Vale','Magnus','Rook','Ash'];
export const MINES = [
  { name:'Keep mine', cost:120, bonus:7, x:-80, z:-20 },
  { name:'River mine', cost:155, bonus:13, x:-17, z:17 },
];
export const upgrade = p => Math.ceil(price(p.id)*(p.rank===1?.7:1));
export const spent = p => price(p.id)+(p.rank>1?Math.ceil(price(p.id)*.7):0)+(p.rank>2?price(p.id):0);
export const refund = (s,p) => Math.floor(spent(p)*(s.status==='preparation'?1:.75));
export const factionOf = (s,i) => s.muster.leaders[i].faction;
export const side = i => i<3?'player':'enemy';
export const direction = i => i<3?1:-1;
// Camp previews never enter the simulation. Copy the active pair's formations
// to the same wide lane every turn, reflecting the enemy formation in X.
export const previewPosition = (i,slot) => ({
  x: CAMPS[i].x+(slot%5-2)*FILE_SPACING,
  z: CAMPS[i].z+(Math.floor(slot/5)-1)*ROW_SPACING,
});
export const position = (i,slot) => ({
  x: direction(i)*(-KEEP_X+8+slot%5*FILE_SPACING),
  z: (Math.floor(slot/5)-1)*ROW_SPACING,
});
function layout(old=false){
  return SIDES.flatMap((team,k)=>{
    const building=(kind,suffix,x,z,hp)=>({
      id:team+'-'+kind+suffix,team,kind,x:k?x:-x,z,hp,maxHp:hp,cooldown:0,nextAttackAt:0,attackPose:null,
    });
    return [
      building('castle','',old?66:KEEP_X,0,9200),
      ...[-7,7].map(z=>building('tower','-'+z,old?31:OUTER_X,z,2200)),
      ...[-7,7].map(z=>building('tower','-inner-'+z,old?54:INNER_X,z,2200)),
    ];
  });
}
export const timeToWave = s => (WAVE-s.muster.tick%WAVE)/10;
export const nextPair = s => s.wave%3;
export const timeToTurn = (s,i=0) => (s.status==='preparation'?0:timeToWave(s))+((i%3-nextPair(s)+3)%3)*WAVE/10;
export const timeToPay = s => (100-s.muster.tick%100)/10;
export function contested(s,i) {
  return s.units.some(u=>u.team!==side(i) && u.hp>0 && u.x*direction(i)<-14 && u.z>=-1);
}
export function earnings(s,i) {
  const mines=s.muster.mines[side(i)];
  const revenue=mines[0]*MINES[0].bonus+(contested(s,i)?0:mines[1]*MINES[1].bonus);
  return 40+(s.control*direction(i)>.7?4:0)+(i%3===0?revenue:Math.floor(revenue/4));
}
export const minePrice = (s,i,site) => MINES[site].cost + s.muster.mines[side(i)][site]*65;
const isSlot = x => Number.isInteger(x)&&x>=0&&x<15;
const success = message => ({ok:true,message});
const no = message => ({ok:false,message});

export function factionsFor(faction,seed,allies=[]){
  const index=FACTION.indexOf(faction);
  const offset=seed%2?2:1;
  const pick=n=>FACTION[(index+n)%3];
  // Auto picks complete the trio. Explicit picks can repeat a faction.
  const remaining=[pick(1),pick(2)].filter(f=>!allies.slice(0,2).includes(f));
  const friendly=[0,1].map(i=>FACTION.includes(allies[i])?allies[i]:remaining.shift());
  return [faction,...friendly,pick(offset),pick(offset+1),pick(offset+2)];
}
function setup(s,allies=[]) {
  if(!FACTION.includes(s.faction)) throw Error('Choose a team faction.');
  const picks=[0,1].map(i=>FACTION.includes(allies[i])?allies[i]:'');
  const factions=factionsFor(s.faction,s.seed,picks);
  s.enemyFaction=factions[3];
  s.roster=[]; s.enemyRoster=[]; s.supply=0;
  s.gold=s.enemy.gold=300;
  s.muster={version:6,picks,seed:s.seed,tick:0,mines:{player:[0,0],enemy:[0,0]},log:[],
    leaders:factions.map(faction=>({faction,gold:300,forge:newForge(),skills:{},slots:Array(15).fill(null),sent:0,plan:0,aiAt:0}))};
  s.structures=layout();
}

function migrate(s,check){
  // The engine has verified the old map. Retain the current battle, funds,
  // deployed troops and damage. Start the rotation on the new clock.
  const m=s.muster;
  check(s.wave===(s.status==='preparation'?0:Math.floor(m.tick/240)+1));
  s.structures=layout().map(b=>{
    const old=s.structures.find(o=>o.id===b.id);
    if(old)Object.assign(b,{hp:b.maxHp*(old.hp/old.maxHp),cooldown:old.cooldown,nextAttackAt:old.nextAttackAt,attackPose:old.attackPose});
    return b;
  });
  for(const u of s.units){
    check(u.rankZ===([0,-6,6][u.commander%3]+(Math.floor(u.slot/5)-1)*2));
    u.rankZ=position(u.commander,u.slot).z;
    u.formed=false;
  }
  delete m.pulse;
  s.stats.waves=s.wave=s.status==='preparation'?0:Math.floor(m.tick/WAVE)+1;
  m.version=3;
}

// Keep the crossing and each siege in place relative to its landmarks.
function extendRoad(s){
  const stretch=x=>{
    const a=Math.abs(x);
    if(a<=10)return x;
    const beyond=a>=66?a+KEEP_X-66:a>=54?INNER_X+(a-54)*(KEEP_X-INNER_X)/12:
      a>=31?OUTER_X+(a-31)*(INNER_X-OUTER_X)/23:10+(a-10)*(OUTER_X-10)/21;
    return Math.sign(x)*beyond;
  };
  for(const u of s.units){
    u.x=stretch(u.x);
    if(u.escortUntil>s.time)u.escortUntil+=SHIELD_SECONDS-30;
  }
  for(const b of s.structures)b.x=stretch(b.x);
  for(const e of [...s.projectiles,...s.pendingAttacks,...s.effects]){
    e.x=stretch(e.x);e.tx=stretch(e.tx);
  }
}

function validate(s) {
  const m=s.muster;
  const check=v=>{if(!v)throw Error('Invalid team save.');};
  const oldRoad=m?.version===3||m?.version===4;
  const int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
  if(m?.version===2)migrate(s,check);
  if(m?.version===3 && Array.isArray(m.leaders)){
    for(const [i,l] of m.leaders.entries())l.faction=i<3?s.faction:s.enemyFaction;
    m.picks=['',''];
    m.version=4;
  }
  if(m?.version===4 && Array.isArray(m.leaders)){
    if(oldRoad)extendRoad(s);
    for(const l of m.leaders)l.forge=newForge();
    m.version=5;
  }
  if(m?.version===5 && Array.isArray(m.leaders)){
    for(const l of m.leaders)l.skills={};
    for(const u of s.units)Object.assign(u,{specialLevel:0,specialReady:0,castAt:0});
    m.version=6;
  }
  check(m?.version===6 && int(m.seed,0xffffffff) && int(m.tick,1000000) && m.tick/10===s.time);
  check(FACTION.includes(s.faction)&&FACTION.includes(s.enemyFaction)&&!s.roster.length&&!s.enemyRoster.length);
  check(s.wave===(s.status==='preparation'?0:Math.floor(m.tick/WAVE)+1));
  check(Array.isArray(m.leaders)&&m.leaders.length===6&&Array.isArray(m.log)&&m.log.length<=25000);
  check(Array.isArray(m.picks)&&m.picks.length===2&&m.picks.every(f=>f===''||FACTION.includes(f)));
  for(const team of SIDES)check(Array.isArray(m.mines[team])&&m.mines[team].length===2&&m.mines[team].every(v=>int(v,2)));
  for(const [i,l] of m.leaders.entries()){
    check(FACTION.includes(l.faction) && (i%3!==0||l.faction===(i===0?s.faction:s.enemyFaction)));
    check(l.skills && typeof l.skills==='object' && !Array.isArray(l.skills));
    for(const [id,tier] of Object.entries(l.skills))check(TROOPS[l.faction].some(t=>t.id===id)&&int(tier,MAX_SKILL));
    check(l.forge && !Array.isArray(l.forge) && TECH.every(t=>int(l.forge[t.id],COSTS.length)));
    check(int(l.gold,99999)&&int(l.sent,15000)&&int(l.plan,1000)&&int(l.aiAt,m.tick+100));
    check(Array.isArray(l.slots)&&l.slots.length===15);
    check(l.slots.filter(p=>p&&UNIT_MAP[p.id]?.hero).length<=1);
    for(const p of l.slots)if(p!==null)check(p&&typeof p.id==='string'&&TROOPS[factionOf(s,i)].some(d=>d.id===p.id)&&int(p.rank,3)&&p.rank>0);
  }
  check(s.gold===m.leaders[0].gold&&s.enemy.gold===m.leaders[3].gold);
  for(const u of s.units)check(int(u.commander,5)&&int(u.specialLevel,MAX_SKILL)&&
    u.specialLevel<=(m.leaders[u.commander].skills[u.unitId]||0)&&(!u.summonedBy||!u.specialLevel)&&
    Number.isFinite(u.specialReady)&&u.specialReady>=0&&u.specialReady<=s.time+12&&
    Number.isFinite(u.castAt)&&u.castAt>=0&&u.castAt<=s.time+.41&&side(u.commander)===u.team&&isSlot(u.slot)&&(!u.summonedBy||u.unitId==='skeleton')&&int(u.rank,3)&&u.rank>0&&
    u.rankZ===position(u.commander,u.slot).z&&typeof u.formed==='boolean'&&(!u.escortUntil||Number.isFinite(u.escortUntil)&&u.escortUntil<=s.time+SHIELD_SECONDS));
}

function attach({state:s,spawn,teamLimit}) {
  const m=s.muster, leaders=m.leaders;
  const updateFunds=()=>{s.gold=leaders[0].gold;s.enemy.gold=leaders[3].gold;};
  function act(i,cmd){
    if(!['playing','preparation'].includes(s.status))return no('This match is over.');
    const leader=leaders[i],slots=leader.slots, {type,slot}=cmd;
    const pay=cost=>{leader.gold=Math.min(99999,leader.gold-cost); updateFunds();};
    if(type==='skill'){
      const id=cmd.id;
      if(!slots.some(p=>p&&p.id===id))return no('Recruit this troop first.');
      const tier=leader.skills[id]||0,cost=costOf(id,tier);
      if(!cost)return no('Already at maximum level.');
      if(cost>leader.gold)return no('Need '+(cost-leader.gold)+' more gold.');
      pay(cost);leader.skills[id]=tier+1;
      return success(SPECIALS[id].name+' upgraded for your next wave');
    }
    if(type==='forge'){
      const tech=TECH.find(t=>t.id===cmd.tech);
      if(!tech)return no('Choose an upgrade.');
      const tier=leader.forge[tech.id],cost=COSTS[tier];
      if(cost===undefined)return no('Already at maximum level.');
      if(cost>leader.gold)return no('Need '+(cost-leader.gold)+' more gold.');
      pay(cost);
      leader.forge[tech.id]++;
      return success(tech.name+' '+(tier+1)+' ready for your next wave');
    }
    if(type==='mine'){
      if(i%3!==0||![0,1].includes(cmd.site))return no('Choose a mine site.');
      const level=m.mines[side(i)][cmd.site],cost=minePrice(s,i,cmd.site);
      if(s.status==='preparation'&&level){
        m.mines[side(i)][cmd.site]=0; pay(-MINES[cmd.site].cost);
        return success(MINES[cmd.site].name+' refunded');
      }
      if(level>=2)return no('Mine at maximum level.');
      if(cost>leader.gold)return no('Need '+(cost-leader.gold)+' more gold.');
      pay(cost);m.mines[side(i)][cmd.site]++;
      return success(MINES[cmd.site].name+(level?' upgraded':' built'));
    }
    if(!isSlot(slot))return no('Select a square in your formation.');
    const unit=slots[slot];
    if(type==='recruit'){
      const def=TROOPS[factionOf(s,i)].find(u=>u.id===cmd.id);
      if(!def||unit)return no('Choose an open square.');
      if(unlock(def)>Math.max(1,s.wave))return no('Unlocks on wave '+unlock(def));
      if(def.hero&&slots.some(p=>p&&UNIT_MAP[p.id].hero))return no('One hero per commander.');
      const cost=price(def.id);
      if(cost>leader.gold)return no('Need '+(cost-leader.gold)+' more gold.');
      pay(cost); slots[slot]={id:def.id,rank:1};
      return success(def.name+' recruited');
    }
    if(!unit)return no('Choose a troop first.');
    if(type==='move'&&isSlot(cmd.to)&&cmd.to!==slot){
      [slots[slot],slots[cmd.to]]=[slots[cmd.to],unit];
      return success('Formation updated');
    }
    if(type==='sell'){
      const amount=refund(s,unit);slots[slot]=null;pay(-amount);
      return success('Dismissed for '+amount+' gold');
    }
    if(type==='upgrade'){
      if(unit.rank>=3)return no('Already at maximum rank.');
      const cost=upgrade(unit);
      if(cost>leader.gold)return no('Need '+(cost-leader.gold)+' more gold.');
      pay(cost);unit.rank++;return success('Promoted to rank '+unit.rank);
    }
    return no('Unknown command.');
  }
  // Each commander owns a wallet and a formation. Opponents can see only
  // previously sent troops when deciding which counter to train.
  function think(i){
    const l=leaders[i], f=factionOf(s,i), allies=i<3, commander=i%3===0;
    const hard=!allies&&s.difficulty==='hard',easy=!allies&&s.difficulty==='easy';
    const north=i%3===1, shift=(m.seed+i*5)%3;
    const opposing=s.units.filter(u=>u.team!==side(i));
    if(commander && s.wave>=2 && !easy){
      const mines=m.mines.enemy;
      const site=mines[0]===0?0:mines[1]===0?1:0;
      if(mines[site]<(hard?2:1)&&s.wave<10&&l.slots.filter(Boolean).length>=3&&!contested(s,i)){
        if(act(i,{type:'mine',site}).ok || l.gold<minePrice(s,i,site))return;
      }
    }
    const troops=TROOPS[f], count=l.slots.filter(Boolean).length;
    // Save up between milestones rather than spending every payday on the
    // cheapest research. Use the same prices and commander wallets as the player.
    // Prioritize groups of veterans. Put some of the treasury aside
    // between recruits and promotions to train their specialties.
    const ranks=l.slots.reduce((n,p)=>n+(p?.rank||1)-1,0);
    const learned=Object.values(l.skills).reduce((n,v)=>n+v,0);
    const goal=Math.floor(count/(easy?7:4))+Math.floor(ranks/5);
    const finished=count===15&&ranks===30;
    if(learned<goal||finished){
      const weights=new Map();
      for(const p of l.slots)if(p&&(l.skills[p.id]||0)<MAX_SKILL){
        weights.set(p.id,(weights.get(p.id)||0)+p.rank/(1+(l.skills[p.id]||0)));
      }
      const first=[...weights].sort((a,b)=>b[1]-a[1])[0];
      if(first){act(i,{type:'skill',id:first[0]});return;}
    }
    const level=forgeLevel(l.forge);
    const target=count<5?0:count<9?1:count<12?2:count<15?3:3+Math.floor(ranks/3);
    const research=nextResearch(l);
    if(research && (level<target && (!easy||count===15) || finished)){
      act(i,{type:'forge',tech:research});
      return;
    }
    const promote=()=>{
      const options=l.slots.map((p,slot)=>p&&p.rank<3?{p,slot}:null).filter(Boolean)
        .sort((a,b)=>a.p.rank-b.p.rank||Number(front(UNIT_MAP[b.p.id]))-Number(front(UNIT_MAP[a.p.id]))||a.slot-b.slot);
      return options.length && act(i,{type:'upgrade',slot:options[0].slot}).ok;
    };
    if(count===15 || count>=7 && l.plan%4===3 && !easy){
      if(promote()){l.plan++;return;}
      if(count===15)return;
    }
    const plan=f==='alliance'?
      [0,1,north?2:3,4,6,0,5,shift===1?7:1,2,6,8,3,0,4,1]:
      f==='horde'?[0,1,north?4:2,3,5,0,4,shift===1?7:1,6,5,8,2,0,3,1]:
      [1,2,0,3,6,4,5,shift===1?7:2,1,6,8,0,3,2,4];
    let def=troops[plan[count]];
    if(!easy&&count>=2&&count%3===2){
      if(opposing.some(u=>UNIT_MAP[u.unitId].role==='flying'))def=troops[f==='undead'?2:1];
      else if(opposing.some(u=>UNIT_MAP[u.unitId].role==='cavalry'))def=troops[f==='alliance'?2:f==='horde'?4:1];
      else if(opposing.filter(u=>u.range>4).length>=2)def=troops[f==='alliance'?3:f==='horde'?2:5];
    }
    if(unlock(def)>Math.max(s.wave,1)||(def.hero&&l.slots.some(p=>p&&UNIT_MAP[p.id].hero)))def=troops[0];
    const row=f==='horde'&&count<10?((shift+Math.floor(count/2))%2)*2:(shift+Math.floor(count/2))%3;
    const cols=front(def)?[4,3,2,1,0]:def.role==='cavalry'||def.hero?[3,4,2,1,0]:def.role==='siege'?[0,1,2,3,4]:[1,2,0,3,4];
    const slot=cols.flatMap(col=>[row,(row+1)%3,(row+2)%3].map(r=>r*5+col)).find(j=>!l.slots[j]);
    if(act(i,{type:'recruit',id:def.id,slot}).ok)l.plan++;
  }

  function deploy(){
    const pair=nextPair(s);
    s.wave++;s.stats.waves=s.wave;
    for(const i of [pair,pair+3]){
      const l=leaders[i],team=side(i);
      let remaining=teamLimit-s.units.filter(u=>u.team===team&&u.hp>0).length;
      // Fill front files first if survivors leave only part of a wave free.
      for(let col=4;col>=0;col--)for(let slot=col;slot<15&&remaining>0;slot+=5){
        const p=l.slots[slot];
        if(!p)continue;
        const {x,z}=position(i,slot),u=spawn(p.id,team,x,z);
        if(!u)continue;
        remaining--;l.sent++;
        Object.assign(u,{commander:i,slot,rank:p.rank,rankZ:z,formed:true,
          specialLevel:l.skills[p.id]||0,specialReady:0,castAt:0});
        Object.assign(u,profile(p.id,p.rank,s.wave,pack(l.slots,slot),l.forge));
        u.hp=u.maxHp;
        if(covered(l.slots,slot)){u.shield=70;u.escortUntil=s.time+SHIELD_SECONDS;}
      }
    }
  }
  function command(cmd){
    if(!cmd||typeof cmd.type!=='string')return no('Choose an order.');
    let result;
    if(cmd.type==='start'){
      if(s.status!=='preparation'||!leaders[0].slots.some(Boolean))return no('Place a troop before starting.');
      s.status='playing'; deploy();result=success('The battle begins');
    }else result=act(0,cmd);
    if(result.ok){
      const entry={tick:m.tick,type:cmd.type};
      const fields={skill:['id'],forge:['tech'],mine:['site'],move:['slot','to'],recruit:['slot','id'],sell:['slot'],upgrade:['slot'],start:[]};
      for(const key of fields[cmd.type])entry[key]=cmd[key];
      m.log.push(entry);
    }
    return result;
  }
  function tick(){
    m.tick++;
    if(m.tick%100===0){
      for(let i=0;i<6;i++){
        const gain=Math.min(99999-leaders[i].gold,earnings(s,i));leaders[i].gold+=gain;
        if(i===0)s.stats.goldEarned+=gain;
        if(i===3)s.enemy.goldEarned+=gain;
      }
      updateFunds();
    }
    for(let i=1;i<6;i++)if(m.tick>=leaders[i].aiAt){
      think(i);
      leaders[i].aiAt=m.tick+(i<3?20:({easy:64,normal:20,hard:8})[s.difficulty]);
    }
    if(m.tick%WAVE===0)deploy();
  }
  if(s.status==='preparation' && !leaders[1].slots.some(Boolean)){
    for(let i=1;i<6;i++){think(i);think(i);}
  }
  function onSummon(u,caster){
    // A raised guard may outlive its caster. Persist ownership on the guard.
    const {commander,slot,rankZ}=caster;
    Object.assign(u,{commander,slot,rankZ,formed:false,rank:1,specialLevel:0,specialReady:0,castAt:0});
  }
  function onDeath(u,nearby,healGroup){
    if(UNIT_MAP[u.unitId].faction==='undead'){
      healGroup(u,nearby(u,u.team,HARVEST.radius),HARVEST.heal);
    }
  }
  function onImpact(attack,target){
    if(attack.unitId==='graveengine')target.curseTime=Math.max(target.curseTime,3);
  }
  const cast=(u,target,tools)=>castSpecial(s,u,target,tools);
  return {command,tick,cast,onSummon,onDeath,onImpact,structureDamage:1,towerPower:()=>.85,fortressVictoryOnly:true,controlMessage:'Bridge secured · +4 gold per commander every 10s.'};
}

function ownsUnit(s,team,faction,commander){
  if(![4,5,6].includes(s.muster?.version))return faction===(team==='player'?s.faction:s.enemyFaction);
  const leaders=s.muster.leaders;
  if(!Array.isArray(leaders))return false;
  // Projectiles can outlive their caster. Validate against the team's factions.
  if(commander===undefined)return leaders.some((l,i)=>side(i)===team&&l?.faction===faction);
  return side(commander)===team&&leaders[commander]?.faction===faction;
}
const rules={setup,ownsUnit,attach,validate,limitX:KEEP_X+5,layout:s=>s.muster?.version===2?null:layout(s.muster?.version<5)};
function wrap(game){
  const {state,command,update,serialize,togglePause,setSpeed,drainAudioEvents}=game;
  return {state,command,update,serialize,togglePause,setSpeed,drainAudioEvents};
}
export function teams({faction='alliance',difficulty='normal',seed=42,allies=[]}={}){
  return wrap(createGame({faction,difficulty,seed},{...rules,setup:s=>setup(s,allies)}));
}
export function resume(json){return wrap(restoreGame(json,rules));}

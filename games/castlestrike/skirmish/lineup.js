import { createGame, restoreGame } from '../src/engine.js';
import { UNIT_MAP, UNITS } from '../src/data.js';

export const KEY = 'castle-strike-teams-v1';
export const WAVE = 350; // tenths of a second, one opposing pair per turn
export const KEEP_X = 66;
export const SHIELD_SECONDS = 30;
export const CAMPS = [{x:-46,z:-21},{x:-20,z:-21},{x:-36,z:21}];
export const FILE_SPACING = 3.15;
export const ROW_SPACING = 3;
export const SIDES = ['player','enemy'];
export const COLORS = ['#59c6ff','#81edc6','#c997ff','#ff6460','#ffaf59','#ff81ad'];
export const NAMES = ['You','Rowan','Vale','Magnus','Rook','Ash'];
export const MINES = [
  { name:'Keep mine', cost:120, bonus:7, x:-60, z:-18 },
  { name:'River mine', cost:155, bonus:13, x:-17, z:17 },
];
export const FACTION = ['alliance','horde'];
export const TROOPS = Object.fromEntries(FACTION.map(f=>[f, UNITS.filter(u=>u.faction===f)]));
export const front = def => def.role==='frontline';
const prices = { footman:95, archer:115, spearman:90, knight:195, priest:155, mage:185, ballista:230, gryphon:290, paladin:420,
  grunt:95, headhunter:105, raider:135, shaman:160, ironmaw:165, demolisher:210, tauren:255, wyvern:260, blademaster:410 };
export const strength = (faction,rank=1) => (1+(rank-1)*.32)*(faction==='horde'?1.13:1);
export const price = id => prices[id];
export const unlock = def => def.hero?5:def.role==='flying'?3:1;
export const upgrade = p => Math.ceil(price(p.id)*(p.rank===1?.7:1));
export const spent = p => price(p.id)+(p.rank>1?Math.ceil(price(p.id)*.7):0)+(p.rank>2?price(p.id):0);
export const refund = (s,p) => Math.floor(spent(p)*(s.status==='preparation'?1:.75));
export const factionOf = (s,i) => i<3?s.faction:s.enemyFaction;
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
function layout(){
  return SIDES.flatMap((team,k)=>{
    const building=(kind,suffix,x,z,hp)=>({
      id:team+'-'+kind+suffix,team,kind,x:k?x:-x,z,hp,maxHp:hp,cooldown:0,nextAttackAt:0,attackPose:null,
    });
    return [
      building('castle','',KEEP_X,0,9200),
      ...[-7,7].map(z=>building('tower','-'+z,31,z,2200)),
      ...[-7,7].map(z=>building('tower','-inner-'+z,54,z,2200)),
    ];
  });
}
export function covered(slots,slot) {
  const p=slots[slot];
  if(!p || front(UNIT_MAP[p.id]) || ['cavalry','flying','hero'].includes(UNIT_MAP[p.id].role)) return false;
  for(let j=slot+1;j<slot-slot%5+5;j++) if(slots[j]&&front(UNIT_MAP[slots[j].id]))return true;
  return false;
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

function setup(s) {
  if(!FACTION.includes(s.faction)) throw Error('Choose a team faction.');
  s.enemyFaction = FACTION.find(f=>f!==s.faction);
  s.roster=[]; s.enemyRoster=[]; s.supply=0;
  s.gold=s.enemy.gold=300;
  s.muster={version:3,seed:s.seed,tick:0,mines:{player:[0,0],enemy:[0,0]},log:[],
    leaders:NAMES.map((name,i)=>({gold:300,slots:Array(15).fill(null),sent:0,plan:0,aiAt:0}))};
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

function validate(s) {
  const m=s.muster;
  const check=v=>{if(!v)throw Error('Invalid team save.');};
  const int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
  if(m?.version===2)migrate(s,check);
  check(m?.version===3 && int(m.seed,0xffffffff) && int(m.tick,1000000) && m.tick/10===s.time);
  check(FACTION.includes(s.faction)&&FACTION.includes(s.enemyFaction)&&!s.roster.length&&!s.enemyRoster.length);
  check(s.wave===(s.status==='preparation'?0:Math.floor(m.tick/WAVE)+1));
  check(Array.isArray(m.leaders)&&m.leaders.length===6&&Array.isArray(m.log)&&m.log.length<=25000);
  for(const team of SIDES)check(Array.isArray(m.mines[team])&&m.mines[team].length===2&&m.mines[team].every(v=>int(v,2)));
  for(const [i,l] of m.leaders.entries()){
    check(int(l.gold,99999)&&int(l.sent,15000)&&int(l.plan,1000)&&int(l.aiAt,m.tick+100));
    check(Array.isArray(l.slots)&&l.slots.length===15);
    check(l.slots.filter(p=>p&&UNIT_MAP[p.id]?.hero).length<=1);
    for(const p of l.slots)if(p!==null)check(p&&typeof p.id==='string'&&TROOPS[factionOf(s,i)].some(d=>d.id===p.id)&&int(p.rank,3)&&p.rank>0);
  }
  check(s.gold===m.leaders[0].gold&&s.enemy.gold===m.leaders[3].gold);
  for(const u of s.units)check(int(u.commander,5)&&side(u.commander)===u.team&&isSlot(u.slot)&&int(u.rank,3)&&u.rank>0&&
    u.rankZ===position(u.commander,u.slot).z&&typeof u.formed==='boolean'&&(!u.escortUntil||Number.isFinite(u.escortUntil)&&u.escortUntil<=s.time+SHIELD_SECONDS));
}

function attach({state:s,spawn,teamLimit}) {
  const m=s.muster, leaders=m.leaders;
  const updateFunds=()=>{s.gold=leaders[0].gold;s.enemy.gold=leaders[3].gold;};
  function act(i,cmd){
    if(!['playing','preparation'].includes(s.status))return no('This match is over.');
    const leader=leaders[i],slots=leader.slots, {type,slot}=cmd;
    const pay=cost=>{leader.gold=Math.min(99999,leader.gold-cost); updateFunds();};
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
      [0,1,north?4:2,3,5,0,4,shift===1?7:1,6,5,8,2,0,3,1];
    let def=troops[plan[count]];
    if(!easy&&count>=2&&count%3===2){
      if(opposing.some(u=>UNIT_MAP[u.unitId].role==='flying'))def=troops[1];
      else if(opposing.some(u=>UNIT_MAP[u.unitId].role==='cavalry'))def=troops[f==='alliance'?2:4];
      else if(opposing.filter(u=>u.range>4).length>=2)def=troops[f==='alliance'?3:2];
    }
    if(unlock(def)>Math.max(s.wave,1)||(def.hero&&l.slots.some(p=>p&&UNIT_MAP[p.id].hero)))def=troops[0];
    const row=(shift+Math.floor(count/2))%3;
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
        Object.assign(u,{commander:i,slot,rank:p.rank,rankZ:z,formed:true});
        const mult=strength(factionOf(s,i),p.rank);
        u.maxHp=u.hp=Math.round(u.hp*mult);u.damage*=mult;
        if(p.id==='demolisher')u.range=15;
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
      const fields={mine:['site'],move:['slot','to'],recruit:['slot','id'],sell:['slot'],upgrade:['slot'],start:[]};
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
  return {command,tick,structureDamage:1,towerPower:()=>.85,fortressVictoryOnly:true,controlMessage:'Bridge secured · +4 gold per commander every 10s.'};
}

const rules={setup,attach,validate,limitX:KEEP_X+5,layout:s=>s.muster?.version===2?null:layout()};
function wrap(game){
  const {state,command,update,serialize,togglePause,setSpeed,drainAudioEvents}=game;
  return {state,command,update,serialize,togglePause,setSpeed,drainAudioEvents};
}
export function teams({faction='alliance',difficulty='normal',seed=42}={}){
  return wrap(createGame({faction,difficulty,seed},rules));
}
export function resume(json){return wrap(restoreGame(json,rules));}

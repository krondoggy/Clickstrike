import { CARDS, TROOPS } from './armies.js';
import { forgeLevel } from './forge.js';
import { veteran } from './veterans.js';
import { output } from './frontier.js';

const stats=()=>({damage:0,healing:0,taken:0,blocked:0,kills:0,losses:0});
export const impact=t=>t.damage+t.healing+(t.taken+t.blocked)*.5;
export const valueOf=p=>CARDS[p.id].cost*(p.rank===3?2:1)+(p.rank>=2?Math.ceil(CARDS[p.id].cost*.7):0);
export function armyInfo(l){
  return {value:l.slots.reduce((n,p)=>n+(p?valueOf(p):0),0),
    ...(l.peasants?{lumber:output(l,'lumber')}:{}),
    keep:l.keep,armory:forgeLevel(l.forge),academy:Object.values(l.skills).reduce((n,v)=>n+v,0),
    veterans:l.slots.filter(p=>p?.branch).length};
}
const sourceId=id=>id?.replace(/-(special|lesson[1-3])$/,'');
const own=(dict,id)=>Object.hasOwn(dict,id)?dict[id]:null;
export const fighterRecord=(s,id)=>own(s.muster.ledger.sources,id);

// The simulation's telemetry has a short rolling window. Keep exact cumulative
// totals here, but retain individual fighters only while they can still act.
export function createLedger(s){
  const m=s.muster;
  const ledger=m.ledger??={since:s.time,sources:{},timeline:[],rows:m.leaders.map(()=>({
    ...stats(),spent:0,earned:0,units:{},march:null,
  }))};
  const {sources,rows,timeline}=ledger;
  const recruits=new Map();
  for(const l of m.leaders)for(const p of l.slots)if(p?.service)recruits.set(p.service.tag,p.service);
  function deploy(u,p){
    if(p){
      p.service??={...stats(),tag:u.id,marches:0};
      p.service.marches++;
      recruits.set(p.service.tag,p.service);
    }
    sources[u.id]={...stats(),i:u.commander,unitId:u.unitId,branch:u.branch||0,tag:p?.service.tag||null};
  }
  // On an older save, give existing fighters their own history from now on.
  // Their original recruit could have moved or been sold before this update.
  for(const u of s.units)if(!own(sources,u.id))deploy(u);
  // Four counters keep the entire casting history bounded even for a long match.
  function cast(u,tier){
    const unit=own(sources,u.id);
    if(!unit)return;
    const row=rows[unit.i],kind=row.units[unit.unitId]??=stats();
    for(const record of [unit,kind,row,recruits.get(unit.tag)]){
      if(record)(record.casts??=[0,0,0,0])[tier]++;
    }
  }
  function credit(id,key,amount){
    const unit=own(sources,sourceId(id));
    if(!unit)return; // castle and tower attacks belong to no individual commander
    const row=rows[unit.i],kind=row.units[unit.unitId]??=stats();
    unit[key]+=amount;
    row[key]+=amount;
    kind[key]+=amount;
    const record=recruits.get(unit.tag);
    if(record)record[key]+=amount;
  }
  function record(kind,source,target,n){
    if(kind==='shielding')credit(target.id,'blocked',n);
    if(kind==='healing')credit(source.id,'healing',n);
    if(kind==='damage'){
      credit(source.id,'damage',n);
      if(!target.kind)credit(target.id,'taken',n);
      else if(target.hp===0)timeline.push({time:s.time,team:target.team,kind:target.kind,wave:s.wave});
    }
  }
  function death(target,source){
    credit(source?.id,'kills',1);
    credit(target.id,'losses',1);
  }
  function cleanup(){
    // Credit a projectile or damage-over-time effect even after its owner dies.
    const needed=new Set(s.units.map(u=>u.id));
    for(const a of s.projectiles)needed.add(a.sourceId);
    for(const u of s.units)for(const status of u.poisons)needed.add(sourceId(status.sourceId));
    for(const id in sources)if(!needed.has(id))delete sources[id];
  }
  function wave(){
    const sum=i=>rows.slice(i,i+3).reduce((n,r)=>n+r.damage,0);
    timeline.push({time:s.time,wave:s.wave,west:sum(0),east:sum(3)});
  }
  return {record,death,deploy,cleanup,wave,rows,cast,
    dismiss(p){if(p.service)recruits.delete(p.service.tag);}};
}

const validNumber=v=>Number.isFinite(v)&&v>=0&&v<1e13;
const validStats=r=>r&&Object.keys(stats()).every(k=>validNumber(r[k]))&&
  (r.casts===undefined||Array.isArray(r.casts)&&r.casts.length===4&&r.casts.every(n=>Number.isInteger(n)&&validNumber(n)));
export function validateLedger(s,check){
  const {leaders,ledger}=s.muster;
  if(ledger===undefined)return;
  check(ledger&&validNumber(ledger.since)&&ledger.since<=s.time&&Array.isArray(ledger.rows)&&ledger.rows.length===6);
  const owns=(i,id)=>TROOPS[leaders[i]?.faction]?.some(d=>d.id===id);
  for(const [i,r] of ledger.rows.entries()){
    check(validStats(r)&&validNumber(r.earned)&&validNumber(r.spent)&&r.units&&typeof r.units==='object');
    for(const [id,v] of Object.entries(r.units))check(owns(i,id)&&validStats(v));
    check(r.march===null||r.march&&['keep','value','armory','academy','veterans','income'].every(k=>validNumber(r.march[k])));
    if(s.muster.frontier&&r.march)check(validNumber(r.march.lumber));
    for(const p of leaders[i].slots)if(p?.service)check(validStats(p.service)&&typeof p.service.tag==='string'&&validNumber(p.service.marches));
  }
  check(ledger.sources&&typeof ledger.sources==='object'&&Object.keys(ledger.sources).length<5000);
  for(const u of Object.values(ledger.sources)){
    check(validStats(u)&&Number.isInteger(u.i)&&owns(u.i,u.unitId)&&(!u.branch||veteran(u.unitId,u.branch)));
  }
  check(Array.isArray(ledger.timeline)&&ledger.timeline.length<=s.wave+10);
  for(const e of ledger.timeline)check(e&&validNumber(e.time)&&validNumber(e.wave)&&
    (e.kind?['tower','castle'].includes(e.kind)&&['player','enemy'].includes(e.team):validNumber(e.west)&&validNumber(e.east)));
}

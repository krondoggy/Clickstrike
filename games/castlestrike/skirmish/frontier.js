import { CARDS } from './armies.js';
import { estate, CAPACITY } from './board.js';

export const FRONTIER_KEY='castle-strike-frontier-v1';
export const HOUSE_SIZE=10, MAX_HOUSES=10;
export const HOUSE_COST=Object.freeze({gold:100,lumber:50});
export const PEASANT_COST=75, STARTING_CREW=0, MAX_CREW=HOUSE_SIZE*MAX_HOUSES;
// Deployed troops, summons and promotions never consume a second slot.
export const population=l=>l.peasants.length+l.slots.reduce((n,p)=>p?n+1:n,0);
export const populationLimit=l=>l.houses*HOUSE_SIZE;
export function populationMessage(l){
  if(l.houses<MAX_HOUSES)return 'Population full. Build a house for '+HOUSE_SIZE+' more places.';
  return 'Population full. Dismiss a troop or peasant to free a place.';
}
const LEGACY_CREW=4;
// A commander without workers must still be able to start gathering,
// even if their team never controls the bridge. Skirmish has no crew.
export const spendableGold=l=>l.peasants?.length===0?Math.max(0,l.gold-PEASANT_COST):l.gold;
// Distance is in centimetres and time in tenths of a second.
const WALK=50, HAUL=44, WORK=30;
export const YIELD={gold:8,lumber:7};
const jobs=['gold','lumber'];
export const KEEP_WOOD=[0,50,100];
export const INDUSTRY_BONUS=2;
const improvements={
  gold:[{gold:100,lumber:50},{gold:180,lumber:100},{gold:270,lumber:160}],
  lumber:[{gold:60,lumber:30},{gold:100,lumber:60},{gold:145,lumber:95}],
};
export const loadSize=(l,job)=>YIELD[job]+INDUSTRY_BONUS*(l.industry?.[job]??0);
export const industryCost=(l,job)=>jobs.includes(job)?improvements[job][l.industry[job]]??null:null;

// Siege engines and bows take more timber than infantry of the same price.
export function lumberPrice(id){
  const {role,cost}=CARDS[id];
  const share=role==='siege' ? .55 : role==='ranged' ? .4 : role==='frontline' ? .2 : .3;
  return Math.round(cost*share/5)*5;
}
export const opening=s=>s.muster?.timedStart===true&&s.wave===0;
export const beforeMarch=s=>s.status==='preparation'||opening(s);
export const lumberRefund=(s,p)=>s.muster.frontier
  ?Math.floor(lumberPrice(p.id)*(beforeMarch(s)?1:.75)):0;
export const workers=(leader,job)=>leader.peasants.filter(p=>p.job===job).length;
// Assign permanent tracks by crew index, so moving a worker to another job
// never slides everyone else sideways. Tracks end at the keep's loading apron.
function track(job,i){
  const mining=job==='gold',site=mining?estate.mine0:estate.mine1;
  const d=mining?-1:1, row=[0,-2,1,2,-1][i%5],rear=i>=5;
  let start,end;
  if(i<10){
    // Preserve the original routes, including partial loads in older saves.
    start={x:estate.hall.x-5-(rear?1.9:0),z:d*(3.1+row*1.15)};
    const stops=mining?[4.45,-3.1,3.1,-1.8,1.9,-3.6,2.6,-2.5,4,-4.2]
      :[4.8,4.8,6.5,5.8,5.7,5,6.6,5.4,6.9,6.1];
    end={x:site.x+stops[i],z:site.z+(mining?3.9:0)+d*row*1.35};
  }else{
    // Stagger additional crews in eight lanes behind the original apron.
    // Each worker gets a permanent stop on both roads, even after a transfer.
    const lane=(i-10)%8,bank=Math.floor((i-10)/8);
    start={x:estate.hall.x-8.3-1.18*bank,z:d*(.65+1.08*lane)};
    end={x:site.x+(mining?1.1:5.4)-1.4*bank-.12*lane,
      z:site.z+(mining?10.6:-6.5)+d*1.18*lane};
  }
  const length=Math.round(100*Math.hypot(end.x-start.x,end.z-start.z));
  const ticks=Math.ceil(length/WALK)+WORK+Math.ceil(length/HAUL);
  return {start,end,length,ticks};
}
const tracks=Object.fromEntries(jobs.map(job=>[job,Array.from({length:MAX_CREW},(_,i)=>track(job,i))]));
export const loaded=p=>p.work===WORK;
export const tripTicks=(job,i)=>tracks[job][i].ticks;
export function remaining(p,i){
  const {length}=tracks[p.site][i];
  return loaded(p)?Math.ceil(p.distance/HAUL):
    Math.ceil((length-p.distance)/WALK)+WORK-p.work+Math.ceil(length/HAUL);
}
function production(l,job,ticks){
  const amount=loadSize(l,job);
  return Math.round(l.peasants.reduce((sum,p,i)=>sum+(p.job===job?amount*ticks/tripTicks(job,i):0),0));
}
export const output=(l,job)=>production(l,job,100);
export const perMinute=(l,job)=>production(l,job,600);
// Orders made after the deployment tick can only affect the following march.
// Finish each current route before counting any trips to a newly assigned site.
export function forecast(l,ticks){
  const totals={gold:0,lumber:0};
  l.peasants.forEach((p,i)=>{
    const left=Math.ceil(ticks)-1-remaining(p,i);
    if(left<0)return;
    totals[p.site]+=loadSize(l,p.site);
    totals[p.job]+=Math.floor(left/tripTicks(p.job,i))*loadSize(l,p.job);
  });
  return totals;
}
export function workerPose(p,i,partial=0){
  const {start,end,length}=tracks[p.site][i];
  const returning=loaded(p),working=!returning&&p.distance===length;
  // A negative online presentation offset only applies on a moving leg.
  const f=working?1:Math.max(0,Math.min(1,(p.distance+partial*(returning?-HAUL:WALK))/length));
  const dx=end.x-start.x,dz=end.z-start.z;
  return {x:start.x+dx*f,z:start.z+dz*f,heading:Math.atan2(dx,dz)+(returning?Math.PI:0),
    returning,working,mining:p.site==='gold'};
}
const newWorker=job=>({job,site:job,distance:0,work:0});
export function foundKeep(leader){
  leader.houses=1;
  leader.lumber=100;
  leader.industry={gold:0,lumber:0};
  leader.startingCrew=STARTING_CREW;
  leader.peasants=[];
}
// Preserve fractional progress in saves from the original 10-second loop.
export function migrateCrew(l,tick){
  // Existing matches keep their four original workers. They were never
  // purchased, so undoing hires cannot turn them into gold.
  if(l.startingCrew===undefined)l.startingCrew=LEGACY_CREW;
  if(l.industry===undefined)l.industry={gold:0,lumber:0};
  if(!Array.isArray(l.peasants)||l.peasants.length>MAX_CREW)return;
  if(l.houses===undefined)l.houses=Math.max(1,Math.ceil(population(l)/HOUSE_SIZE));
  l.peasants.forEach((p,i)=>{
    if(!p||!jobs.includes(p.job)||p.site!==undefined||!Number.isInteger(p.since)||p.since<0||p.since>tick)return;
    const steps=Math.floor((tick-p.since)%100*tripTicks(p.job,i)/100);
    const worker=l.peasants[i]=newWorker(p.job);
    for(let j=0;j<steps;j++)advance(worker,i);
  });
}
export function validKeep(l,tick){
  const drop=l.delivery;
  // The last delivery in an old save can predate the smaller loads.
  const maxLoad=j=>l.startingCrew===LEGACY_CREW?(j==='gold'?26:24)+6*l.industry[j]:loadSize(l,j);
  return Number.isInteger(l.houses)&&l.houses>=1&&l.houses<=MAX_HOUSES&&
    Number.isInteger(l.lumber)&&l.lumber>=0&&l.lumber<=99999&&l.mines.every(n=>n===0)&&
    l.industry&&typeof l.industry==='object'&&!Array.isArray(l.industry)&&Object.keys(l.industry).length===jobs.length&&
    jobs.every(j=>Number.isInteger(l.industry[j])&&l.industry[j]>=0&&l.industry[j]<=l.keep)&&
    (drop===undefined||drop&&Number.isInteger(drop.tick)&&drop.tick>0&&drop.tick<=tick&&
      jobs.every(j=>Number.isInteger(drop[j])&&drop[j]>=0&&drop[j]<=populationLimit(l)*maxLoad(j)))&&
    (l.startingCrew===STARTING_CREW||l.startingCrew===LEGACY_CREW)&&
    Array.isArray(l.peasants)&&l.peasants.length>=l.startingCrew&&population(l)<=populationLimit(l)&&
    l.peasants.every((p,i)=>{
      if(!p||!jobs.includes(p.job)||!jobs.includes(p.site)||p.since!==undefined||
        (p.delivered!==undefined&&p.delivered!==true))return false;
      const {length}=tracks[p.site][i];
      return Number.isInteger(p.distance)&&p.distance>=0&&p.distance<=length&&
        Number.isInteger(p.work)&&p.work>=0&&p.work<=WORK&&
        (!p.work||p.distance===length||loaded(p)&&p.distance>0)&&
        (tick>0||p.distance===0)&&(p.distance>0||p.job===p.site);
    });
}

export const refundableHire=l=>l.peasants.length>l.startingCrew&&!l.peasants.at(-1).delivered;
export const canDismissPeasant=(l,preparing)=>l.houses===MAX_HOUSES&&population(l)===populationLimit(l)&&
  l.peasants.length>l.startingCrew&&!(preparing&&refundableHire(l));
export function manageCrew(l,cmd,preparing,pay){
  const {type,job}=cmd,crew=l.peasants;
  const fail=message=>({ok:false,message});
  if(type==='refundPeasant'){
    if(!preparing||!refundableHire(l))return fail('Refund a new hire before their first delivery and the first wave.');
    crew.pop();pay(-PEASANT_COST);
    return {ok:true,message:'Peasant refunded'};
  }
  if(type==='dismissPeasant'){
    if(!canDismissPeasant(l,preparing))return fail('Dismiss a peasant only when all '+MAX_HOUSES+' houses are full.');
    crew.pop();
    return {ok:true,message:'Peasant dismissed. One place freed.'};
  }
  if(!jobs.includes(job))return fail('Choose a gold mine or forest.');
  if(type==='hire'){
    if(population(l)>=populationLimit(l))return fail(populationMessage(l));
    if(l.gold<PEASANT_COST)return fail('Need '+(PEASANT_COST-l.gold)+' more gold.');
    pay(PEASANT_COST);
    crew.push(newWorker(job));
  }else{
    if(!crew.length)return fail('Hire a peasant at the keep first.');
    // Prefer canceling an outstanding transfer, then a worker at the keep
    // or the one who will get home first. Never change cargo mid-trip.
    let p=null,best=Infinity;
    crew.forEach((worker,i)=>{
      if(worker.job===job)return;
      const wait=worker.site===job?-1:worker.distance===0?0:remaining(worker,i);
      if(wait<best){p=worker;best=wait;}
    });
    if(!p)return fail('Everyone is already working here.');
    p.job=job;
    if(!p.distance)p.site=job;
    if(p.site!==job)return {ok:true,message:'Switching to '+job+' after delivery'};
  }
  return {ok:true,message:(type==='hire'?'New peasant':'Peasant')+' sent to the '+(job==='gold'?'mines':'forest')};
}

function advance(p,i){
  const {length}=tracks[p.site][i];
  if(loaded(p)){
    p.distance=Math.max(0,p.distance-HAUL);
    if(p.distance===0){
      const delivered=p.site;
      p.work=0;p.site=p.job;
      return delivered;
    }
  }else if(p.distance<length){
    p.distance=Math.min(length,p.distance+WALK);
  }else p.work++;
}

export function gather(l,tick){
  let gold=0,lumber=0;
  for(let i=0;i<l.peasants.length;i++){
    const resource=advance(l.peasants[i],i);
    if(resource)l.peasants[i].delivered=true;
    if(resource==='gold')gold+=loadSize(l,'gold');
    if(resource==='lumber')lumber+=loadSize(l,'lumber');
  }
  if(gold||lumber){
    gold=Math.min(99999-l.gold,gold);
    lumber=Math.min(99999-l.lumber,lumber);
    l.lumber+=lumber;
    l.delivery={tick,gold,lumber};
  }
  return gold;
}

// Buy two miners, field a first troop, then alternate hires with recruits.
// The first woodcutter can wait until the commander has a source of gold.
export function crewOrder(l,count,easy,hard){
  const size=l.peasants.length;
  const target=Math.min(easy?8:MAX_CREW-CAPACITY,2+count+(count&&hard?1:0));
  const wood=workers(l,'lumber');
  const need=!count||size<2?0:l.lumber<65?Math.ceil(size/3):l.lumber>200?1:Math.max(1,Math.floor(size/3));
  if(size&&wood===size)return {type:'assign',job:'gold'};
  if(size+count>=populationLimit(l)&&l.houses<MAX_HOUSES){
    if(size>1&&!wood&&l.lumber<HOUSE_COST.lumber)return {type:'assign',job:'lumber'};
    return {type:'house'};
  }
  if(size<target)return {type:'hire',job:wood<need?'lumber':'gold'};
  if(wood!==need)return {type:'assign',job:wood<need?'lumber':'gold'};

  // Get a fighting line out before improving the supply chain. Alternate
  // investments with recruits and let the keep gate each successive rank.
  for(const job of jobs){
    const rank=l.industry[job];
    if(rank>=l.keep||count<(job==='gold'?3:5)+rank*3)continue;
    return {type:'industry',job};
  }
}

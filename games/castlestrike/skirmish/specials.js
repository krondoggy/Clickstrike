import { CARDS } from './armies.js';

// Each entry describes a SECOND ability. The original traits, attacks,
// summons and control immunity continue to use the engine's normal rules.
const skill=(name,color,seconds,base,step,describe,cast)=>({name,color,seconds,base,step,describe,cast});
export const SPECIALS={
  footman:skill('Shieldbreaker','#ffbf5f',8,29,14,
    n=>'Bash for '+n+' damage and stun for 0.7s.',
    ({hit,target},n)=>hit(target,n,'normal',.7)),
  archer:skill('Split arrow','#c4ff8d',7,26,12,
    n=>'Volley up to 3 enemies for '+n+' each. Flyers take double.',
    ({area,hit},n)=>area(5,3).forEach(t=>hit(t,n*(air(t)?2:1),'piercing'))),
  spearman:skill('Impale','#eddfaf',7,37,17,
    n=>'Pierce up to 3 enemies in a line for '+n+' damage each.',
    ({line,hit},n)=>line(5,1,3).forEach(t=>hit(t,n,'normal'))),
  knight:skill('Dawn rush','#ffd775',9,58,27,
    n=>'Trample a cone for '+n+' damage and slow by 40% for 2s.',
    ({cone,hit,status},n)=>cone(4,4).forEach(t=>{hit(t,n,'normal');status(t,'slows',.4,2);})),
  priest:skill('Sanctuary','#fff2b0',9,66,32,
    n=>'Ward the most wounded nearby ally with a '+n+' HP shield for 5s.',
    ({allies,shield},n)=>shield(allies(10)[0],n,5)),
  mage:skill('Starfall','#92bdff',9,52,23,
    n=>'Call down a meteor for '+n+' damage to up to 4 foes within 3m.',
    ({area,hit},n)=>area(3,4).forEach(t=>hit(t,n))),
  ballista:skill('Gate spike','#ffac4b',10,84,41,
    n=>'Fire a heavy bolt for '+n+' damage. Double against buildings.',
    ({hit,target},n)=>hit(target,n*(target.kind?2:1),'siege')),
  gryphon:skill('Storm cage','#7af6ff',9,46,22,
    n=>'Shock up to 3 foes for '+n+' each and root them for 1.2s.',
    ({area,hit},n)=>area(4,3).forEach(t=>hit(t,n,'magic',1.2,'root'))),
  paladin:skill('Sunrise','#ffe380',11,56,27,
    n=>'Heal up to 5 nearby allies for '+n+' and lift their curses.',
    ({allies,mend},n)=>allies(7).slice(0,5).forEach(t=>{t.curseTime=0;mend(t,n);})),

  grunt:skill('Blood price','#ff654b',7,34,16,
    n=>'Slash for '+n+' damage, doubled below half health.',
    ({u,hit,target},n)=>hit(target,n*(u.hp<u.maxHp/2?2:1),'normal')),
  headhunter:skill('Venom bloom','#c7ee4d',8,7,3,
    n=>'Spread venom to 3 foes for '+n+' damage per second for 2s.',
    ({area,status},n)=>area(3.6,3).forEach(t=>status(t,'poisons',n,2))),
  raider:skill('Pack ambush','#ff995d',7,46,22,
    n=>'Bite for '+n+' damage. Deal 50% extra to rooted or stunned prey.',
    ({hit,target:t},n)=>hit(t,n*(t.rootTime||t.stunTime?1.5:1),'normal')),
  shaman:skill('Ember pact','#ff8530',9,40,20,
    n=>'Restore '+n+' HP to 3 allies and rally them for 2s (+35% attack speed).',
    ({allies,mend},n)=>allies(9).slice(0,3).forEach(t=>{mend(t,n);t.rallyTime=Math.max(2,t.rallyTime);})),
  ironmaw:skill('Rend plate','#ffc085',8,2,1,
    n=>'Shred '+n+' armor from up to 4 foes in front for 5s. Hit each for 32.',
    ({cone,status,hit},n)=>cone(3.7,4).forEach(t=>{hit(t,32,'normal');status(t,'armorBreaks',n,5);})),
  demolisher:skill('Pitch shower','#ff6932',10,39,19,
    n=>'Bombard up to 5 targets for '+n+' each and burn troops for 6/s for 3s.',
    ({area,hit,status},n)=>area(4,5).forEach(t=>{hit(t,n,'siege');if(!t.kind)status(t,'poisons',6,3);})),
  tauren:skill('Fault line','#ff9c45',10,72,34,
    n=>'Crack the ground in a 7m line for '+n+' damage and root 5 foes for 1s.',
    ({line,hit},n)=>line(7,1.85,5).forEach(t=>hit(t,n,'normal',1,'root'))),
  wyvern:skill('Acid rain','#b3fb46',8,44,21,
    n=>'Spit acid at up to 3 foes for '+n+' each and strip 3 armor for 4s.',
    ({area,hit,status},n)=>area(3.5,3).forEach(t=>{hit(t,n);status(t,'armorBreaks',3,4);})),
  blademaster:skill('Ash cyclone','#ff5029',9,86,42,
    n=>'Spin through up to 5 nearby foes for '+n+' each. Heal 12 HP per hit.',
    ({circle,hit,mend,u},n)=>circle(4,5).forEach(t=>{hit(t,n,'normal');mend(u,12);})),

  ghoul:skill('Devour','#ff9279',7,29,14,
    n=>'Bite for '+n+' damage and regain '+n+' HP.',
    ({u,target,hit,mend},n)=>{hit(target,n,'normal');mend(u,n);}),
  skeleton:skill('Bone bulwark','#d3ebd5',9,50,25,
    n=>'Form a '+n+' HP bone shield for 5s and jab for 22.',
    ({shield,u,hit,target},n)=>{shield(u,n,5);hit(target,22,'normal');}),
  cryptfiend:skill('Silk tomb','#d8bfff',9,31,15,
    n=>'Bind up to 3 foes in webs for 1.6s and deal '+n+' damage.',
    ({area,hit},n)=>area(3,3).forEach(t=>hit(t,n,'magic',1.6,'root'))),
  necromancer:skill('Grave tithe','#8fff98',9,36,18,
    n=>'Deal '+n+' magic damage. Heal up to 3 allies for '+n+', favoring summons.',
    ({allies,hit,mend,target},n)=>{
      hit(target,n);
      allies(12).sort((a,b)=>Number(!!b.summonedBy)-Number(!!a.summonedBy)).slice(0,3).forEach(t=>mend(t,n));
    }),
  banshee:skill('Death wail','#95ffe2',9,41,20,
    n=>'Scream for '+n+' damage and curse up to 4 foes for 4s.',
    ({area,hit},n)=>area(4,4).forEach(t=>{hit(t,n);t.curseTime=Math.max(4,t.curseTime);})),
  abomination:skill('Rot burst','#b5e65e',10,12,6,
    n=>'Infect 5 nearby foes for '+n+'/s and slow them by 45% for 4s.',
    ({circle,status},n)=>circle(4.6,5).forEach(t=>{status(t,'poisons',n,4);status(t,'slows',.45,4);})),
  graveengine:skill('Last toll','#ad8cff',10,51,25,
    n=>'Sound a death knell for '+n+' damage to 4 targets. Double against cursed troops.',
    ({area,hit},n)=>area(4,4).forEach(t=>hit(t,n*(t.curseTime>0?2:1),t.kind?'siege':'magic'))),
  frostwyrm:skill('Glacial rift','#89eaff',10,58,28,
    n=>'Freeze a lane of up to 5 foes for 0.8s and deal '+n+' damage each.',
    ({line,hit},n)=>line(12,2.4,5).forEach(t=>hit(t,n,'magic',.8))),
  deathknight:skill('End of days','#db93ff',11,96,46,
    n=>'Reap 4 nearby foes for '+n+' each. Gain a 35 HP ward per target for 5s.',
    ({circle,shield,u,hit},n)=>{
      const victims=circle(5,4);victims.forEach(t=>hit(t,n));shield(u,victims.length*35,5);
    }),
};
export const MAX_SKILL=3;
export function costOf(id,tier){
  if(tier>=MAX_SKILL)return null;
  return Math.ceil((60+CARDS[id].cost*.4)*[1,1.9,3.3][tier]/5)*5;
}
export function skillValue(id,tier){
  const d=SPECIALS[id];
  return d.base+d.step*tier;
}
export const skillText=(id,tier)=>SPECIALS[id].describe(skillValue(id,tier));
const air=t=>CARDS[t.unitId]?.role==='flying';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=t=>({x:t.x,z:t.z,y:air(t)?3.9:t.kind?2.3:1.2});

// Keep transient sound and animation cues out of replays and campaign saves.
const cues=new WeakMap();
export function takeCasts(state){
  const queue=cues.get(state);
  if(!queue)return [];
  cues.delete(state);
  return queue;
}

export function castSpecial(s,u,target,tools){
  if(u.summonedBy||!u.attacks||s.time<u.specialReady)return;
  const id=u.unitId,card=CARDS[id],d=SPECIALS[id];
  const winding=u.castAt>0;
  if(winding&&s.time+.00001<u.castAt)return;
  // A stagger or loss of target cancels a windup without spending cooldown.
  const late=winding&&s.time-u.castAt>.11;
  u.castAt=0;
  if(late||!target||target.hp<=0||(target.kind&&card.role!=='siege')||
    distance(u,target)>u.range+(winding?1.6:.55))return;
  if(!winding){
    u.castAt=s.time+.4;
    return;
  }
  const {nearby,abilityHits,applyStatus,heal}=tools;
  const victims=new Set(),friends=new Set();
  const sortFrom=p=>(a,b)=>distance(p,a)-distance(p,b)||a.id.localeCompare(b.id);
  const foes=(from,r)=>nearby(from,target.team,r,card.canHitAir).sort(sortFrom(from));
  const includeTarget=(list,max)=>[target,...list.filter(t=>t!==target)].slice(0,max);
  const along=(range,width,max,fan=false)=>{
    const length=distance(u,target)||1;
    const x=(target.x-u.x)/length,z=(target.z-u.z)/length;
    return includeTarget(foes(u,range).filter(t=>{
      const a=t.x-u.x,b=t.z-u.z,depth=a*x+b*z;
      return depth>0&&Math.abs(a*z-b*x)<(fan?depth:width);
    }),max);
  };
  d.cast({
    u,target,
    area:(r,k)=>includeTarget(foes(target,r),k),
    circle:(r,k)=>includeTarget(foes(u,r),k),
    line:along,cone:(r,k)=>along(r,0,k,true),
    allies:r=>nearby(u,u.team,r).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id.localeCompare(b.id)),
    hit(t,damage,type='magic',duration=0,control='stun'){
      victims.add(t);
      abilityHits.push({target:t,damage,type,source:u,...(duration?{control,duration}:{})});
    },
    // Keep enhanced poison and slows independent of the caster's basic
    // attack. Only the strongest instance of each status applies.
    status(t,key,n,seconds){
      victims.add(t);
      applyStatus(t,key,n,seconds,{id:u.id+'-special',team:u.team,unitId:id});
    },
    mend(t,n){friends.add(t);heal(t,n,u);},
    shield(t,n,seconds){
      friends.add(t);
      if(n<t.shield)return;
      t.shield=n;t.escortUntil=s.time+seconds;
      t.shieldSource={id:u.id,team:u.team};
    },
  },skillValue(id,u.specialLevel));
  u.specialReady=s.time+d.seconds;
  const queue=cues.get(s)||[];
  if(queue.length>=96)queue.shift();
  queue.push({unitId:id,sourceId:u.id,at:s.time,source:point(u),tier:u.specialLevel,
    targets:[...victims].map(point),allies:[...friends].map(point)});
  cues.set(s,queue);
}

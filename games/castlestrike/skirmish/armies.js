import { FILES, ROW_SPACING, pointOf, position, isSlot } from './board.js';
// Stable unit IDs also identify saved formations, combat abilities and portraits.
// These profiles belong to the rotating 3v3 ruleset. Classic and Duel set their own stats.
import { multiplier } from './forge.js';
import { RECRUITS } from '../src/recruits.js';
import { UNIT_MAP } from '../src/data.js';
import { unitType } from '../src/unit-types.js';

export const ARMIES = {
  alliance: {
    name:'Sunward', style:'Shield lines', trait:'Sunwall',
    effect:'Infantry shield archers, casters and siege directly behind them for 70 damage over 41s.',
    tip:'Place infantry to the right of your ranged troops.',
    counter:'Break the line with magic or go around it with riders.',
  },
  horde: {
    name:'Cinderclan', style:'Flank attacks', trait:'Pack hunt',
    effect:'Place two or more troops in the top or bottom row. Everyone in that row attacks 15% faster.',
    tip:'Pair troops in an outside row for faster attacks.',
    counter:'Use infantry against cavalry and spread out to avoid cleaves.',
  },
  undead: {
    name:'Veilbound', style:'Undead swarms', trait:'Soul harvest',
    effect:'When a troop falls for good, it heals allies within 6 meters for 32 HP. Summons give no healing.',
    tip:'Keep troops together to heal allies when they fall.',
    counter:'Spread out and use area damage to clear summons.',
  },
  grove: {
    name:'Briarwild', style:'Roots & healing', trait:'Wild bloom',
    effect:'Each opening special heals the most wounded ally within 6m for 30 HP.',
    tip:'Keep beasts close to druids and dryads for healing.',
    counter:'Burst down their healers or pin the beasts away from them.',
  },
  storm: {
    name:'Stormkin', style:'Chain lightning', trait:'Conduction',
    effect:'Offensive opening specials arc for 22 magic damage to one extra enemy within 4m.',
    tip:'Use shamans to punish tightly packed formations.',
    counter:'Spread your troops out to deny lightning arcs.',
  },
  oath: {
    name:'Oathbound', style:'Sacred wards', trait:'Last vow',
    effect:'Fallen troops give the two most wounded allies within 5m a 50 HP shield for 5s.',
    tip:'Keep paladins near the front to protect the next rank.',
    counter:'Separate the ranks or outlast their short shields.',
  },
};
export const FACTION = Object.keys(ARMIES);
export const SHIELD_SECONDS = 41;
export const PACK_SPEED = 1.15;
export const HARVEST = {radius:6,heal:32};
export const BLOOM = {radius:6,heal:30};
export const VOW = {radius:5,shield:50,seconds:5};
const proximity = {undead:['harvest',HARVEST.radius],grove:['bloom',BLOOM.radius],oath:['vow',VOW.radius]};

// HP, hit damage, armor, attack interval and reach are applied at deployment.
// The same calculation drives the cards, including late-game hero growth.
// A counter is a unit ID. Its name, type and icon all come from that same card.
const unit = (id,name,cost,hp,damage,armor,attackSpeed,range,ability,text,counter) =>
  ({...UNIT_MAP[id],name,cost,hp,damage,armor,attackSpeed,range,ability,text,abilityDescription:text,counter});
const profiles = [
  ...RECRUITS,
  unit('footman','Sun Guard',95,430,21,6,1.2,1.65,'Gilded guard','Takes 22% less damage from ranged attacks.','banshee'),
  unit('archer','Skylark',115,205,34,1,1.2,11,'High aim','Deals 35% extra damage to flyers.','raider'),
  unit('spearman','Pikeguard',90,310,26,3,1.25,2.7,'Hold the line','Hits cavalry 55% harder. Blocks head-on charge bonuses after standing still for 0.5s.','headhunter'),
  unit('knight','Dawnrider',205,610,51,6,1.2,2,'Sun charge','After running 4 meters, strikes for 190% damage and stuns for 1s.','skeleton'),
  unit('priest','Solace',150,245,15,1,1.5,9,'Daybreak','Restores 65 HP to a wounded ally every 4s.','raider'),
  unit('mage','Tempest',190,240,53,0,1.65,10,'Arc flash','Hits heavy armor 70% harder. Every third hit arcs to two more foes for 55% damage.','raider'),
  unit('ballista','Sunlance',235,405,112,2,3.6,16,'Sunburst','Long-range bolts splash 55% damage onto nearby ground troops.','wyvern'),
  unit('gryphon','Skycrest',290,495,66,3,1.7,8,'Thunderhead','Lightning splashes for 40% damage against air and ground.','cryptfiend'),
  unit('paladin','Aldric',425,1100,55,8,1.35,2,'Golden oath','Grants nearby allies 2 armor and heals the group for 55 every 7s.','banshee'),

  unit('grunt','Ashfang',95,404,32,3,1.25,1.7,'Red fever','Below half health, deals 35% more damage.','knight'),
  unit('headhunter','Dartling',105,211,28,1,1.15,9,'Viper dart','Poisons for 5 damage per second for 5s. Hits refresh the venom.','priest'),
  unit('raider','Wolfrider',145,380,37,2,1.15,2.4,'Snare','Pins a victim in place for 2s, up to once every 5s.','spearman'),
  unit('shaman','Firecaller',165,265,25,1,1.55,8.5,'War chant','Gives four allies 30% attack haste for 7s. Hits strip 3 armor from heavy units.','knight'),
  unit('ironmaw','Ironjaw',175,535,54,4,1.45,2,'Wide swing','Hits nearby ground troops for 45% of the main hit.','gryphon'),
  unit('demolisher','Cinderpot',215,365,89,1,3,15,'Fire pitch','Splashes 45% on the ground and burns the target for 6 per second for 5s.','knight'),
  unit('tauren','Quakehorn',260,940,70,6,1.9,2.2,'Stampede','Every 6s, stuns nearby ground troops for 1s and deals 55 damage.','archer'),
  unit('wyvern','Venomwing',265,430,65,2,1.45,8,'Fell sting','Poisons for 9 damage per second for 6s and reduces healing received by 35%.','cryptfiend'),
  unit('blademaster','Korr',415,835,72,5,1.1,2.2,'Fire dance','Every third hit deals 180% damage and cleaves nearby ground troops.','raider'),

  unit('ghoul','Gnawer',80,300,26,1,.95,1.6,'Ravenous','Heals for 24% of damage dealt to troops in melee.','footman'),
  unit('skeleton','Boneguard',105,320,22,4,1.35,1.8,'Reassemble','Blocks head-on charge bonuses after standing still for 0.5s. Revives once at 35% HP unless summoned.','mage'),
  unit('cryptfiend','Silkfang',125,295,35,2,1.4,10,'Graveweb','Hits air targets 30% harder and slows them by 60% for 3s.','footman'),
  unit('necromancer','Soulbinder',195,235,20,0,1.6,9,'Bone tide','Raises two skeletons every 12s in combat. Up to four last for 22s each.','ironmaw'),
  unit('banshee','Siren',175,255,39,1,1.45,10.5,'Lament','Reduces a victim’s damage by 22% for 6s. Target heavy hitters.','ghoul'),
  unit('abomination','Blightgut',235,825,44,4,1.85,2.1,'Miasma','Ground enemies within 3.5 meters take 8 magic damage each second.','gryphon'),
  unit('graveengine','Soulbell',225,455,88,2,3.3,15.5,'Death knell','Splashes 55% damage and curses ground troops hit for 3s, cutting damage by 22%.','wyvern'),
  unit('frostwyrm','Rimewing',310,585,68,3,1.9,8.5,'Deep freeze','Breath splashes 40% damage and slows enemies 35% for 3s.','archer'),
  unit('deathknight','Morvath',430,990,60,7,1.4,2.2,'Soul drain','Every 6s in combat, heals nearby allies for 40 and hits ground enemies for 35.','mage'),
].map(d=>({...d,job:unitType(d.role)}));
export const CARDS = Object.fromEntries(profiles.map(d=>[d.id,d]));
export const TROOPS = Object.fromEntries(FACTION.map(f=>[f,profiles.filter(u=>u.faction===f).sort((a,b)=>Number(!!a.rig)-Number(!!b.rig))]));
export const price = id => CARDS[id].cost;
const advanced=new Set(['knight','mage','ballista','ironmaw','tauren','demolisher','banshee','abomination','graveengine']);
export const unlock=def=>def.rig?def.tier:def.hero||def.role==='flying'?3:advanced.has(def.id)?2:1;
export const front = def => def.role==='frontline';

const outerWing=(p)=>Math.abs(p.z)>=(FILES/2-1)*ROW_SPACING?Math.sign(p.z):0;
export function covered(slots,slot) {
  const unit=slots[slot],def=CARDS[unit?.id];
  if(!def || def.faction!=='alliance' || !['ranged','magic','support','siege'].includes(def.role))return false;
  const p=pointOf(slot,unit);
  return slots.some((other,k)=>{
    if(!other||!front(CARDS[other.id]))return false;
    const q=pointOf(k,other);
    return q.x>p.x&&Math.abs(q.z-p.z)<=ROW_SPACING/2;
  });
}
export function pack(slots,slot){
  if(CARDS[slots[slot]?.id]?.faction!=='horde')return false;
  const wing=outerWing(pointOf(slot,slots[slot]));
  return !!wing&&slots.some((u,k)=>u&&k!==slot&&outerWing(pointOf(k,u))===wing);
}
// Preview the same formation effects used by deployment, without issuing orders.
export function placementHint(slots,slot,id,point){
  const d=CARDS[id];
  if(!d||!isSlot(slot)||slots[slot])return '';
  if(proximity[d.faction]){
    const [hint,radius]=proximity[d.faction],a=position(0,slot,{point});
    return slots.some((u,j)=>{
      if(!u)return false;
      const b=position(0,j,u);
      return Math.hypot(a.x-b.x,a.z-b.z)<=radius;
    })?hint:'';
  }
  const plan=slots.slice();plan[slot]={id,point};
  if(pack(plan,slot))return 'pack';
  if(covered(plan,slot))return 'guard';
  if(front(d)&&slots.some((u,j)=>u&&covered(plan,j)&&!covered(slots,j)))return 'guard';
  return '';
}
export function profile(id,rank=1,wave=1,paired=false,forge){
  const d=CARDS[id],growth=d.hero?Math.floor((Math.max(1,wave)-1)/5):0;
  const factor=1+(rank-1)*.32;
  return {
    maxHp:Math.round(d.hp*factor*(1+growth*.12)*multiplier(forge,1)),
    damage:Math.round(d.damage*factor*(1+growth*.1)*multiplier(forge,0)),
    armor:d.armor,range:d.range,attackSpeed:d.attackSpeed/(paired?PACK_SPEED:1)/multiplier(forge,2),
  };
}

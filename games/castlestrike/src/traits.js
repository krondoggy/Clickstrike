import { groveTraits } from './traits-grove.js';
import { stormTraits } from './traits-storm.js';
import { oathTraits } from './traits-oath.js';

// The enlistment card and the simulation read the same innate ability.
// Each rule is stateless. Timers, attack counts and debuffs live on fighters
// so replays, saves and online matches all advance on the simulation clock.
export const traits = {
  ...groveTraits, ...stormTraits, ...oathTraits,
  engineer: {
    id:'hotRivets', area:true,
    text:'Strip 2 armor for 4s. Hitting cracked armor sends rivets into 2 nearby ground foes for 50% damage.',
    strike({source,target,damage,type},packets,{nearby,distance}){
      if(!target.armorBreak)return;
      const victims=nearby(target,target.team,3.5,false).filter(v=>v!==target);
      victims.sort((a,b)=>distance(a,target)-distance(b,target)||a.id.localeCompare(b.id));
      for(const v of victims.slice(0,2))packets.push({source,target:v,damage:damage*.5,type,splash:true});
    },
    impact({source,target},dealt,{applyStatus}){
      // Don't replace a stronger armor break from this Engineer's Sabotage.
      if(!target.armorBreaks.some(s=>s.sourceId===source.id&&s.amount>2))
        applyStatus(target,'armorBreaks',2,4,source);
    },
  },
  drummer: {
    id:'warDrums', cooldown:7, rangeRing:10, sustain:true,
    text:'Every 7s in battle, the nearest 4 allies attack 30% faster for 5s. Those below half health also recover 30 HP.',
    activate(u,target,{nearby,distance,healGroup,effect}){
      if(!target||distance(u,target)>18)return false;
      const allies=nearby(u,u.team,10).filter(v=>v!==u);
      if(!allies.length)return false;
      allies.sort((a,b)=>distance(u,a)-distance(u,b)||a.id.localeCompare(b.id));
      const band=allies.slice(0,4);
      for(const v of band)v.hasteTime=Math.max(v.hasteTime,5);
      healGroup(u,band.filter(v=>v.hp<v.maxHp*.5),30);
      effect('rally',u,u,1,undefined,{semanticKind:'rally',radius:10});
      return true;
    },
  },
  reaper: {
    id:'soulScythe', area:true,
    text:'Cut the weakest other ground foe within 4m of your target for 60% damage, or 120% if that foe is cursed.',
    strike({source,target,damage,type},packets,{nearby}){
      const foes=nearby(target,target.team,4,false).filter(v=>v!==target);
      const victim=foes.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id.localeCompare(b.id))[0];
      if(victim)packets.push({source,target:victim,damage:damage*(victim.curseTime>0?1.2:.6),type,splash:true});
    },
  },
};

export const traitRules=Object.fromEntries(Object.values(traits).map(rule=>[rule.id,rule]));

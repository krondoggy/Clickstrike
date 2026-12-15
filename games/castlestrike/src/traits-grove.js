// Briarwild troops share openings through existing roots, slows and poison.
// Resolve ties by unit ID so reversing the roster cannot redirect a seed.
const weakest=(a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id.localeCompare(b.id);

export const groveTraits={
  oak:{
    id:'deepRoots',cancelsCharge:true,braceHold:.5,braceFacingDot:.5,interceptRadius:4,
    text:'Blocks head-on charges after standing still for 0.5s. +40% vs cavalry. Every third hit roots for 1s.',
    strike(p,packets,{def}){
      if(p.target.kind)return;
      if(def(p.target).role==='cavalry')p.damage*=1.4;
      if(p.attack.attackNumber%3===0){p.control='root';p.duration=1;}
    },
  },
  dryad:{
    id:'thornSap',area:true,
    text:'Poisons for 4 damage per second for 4s. Slowed or rooted foes spread it to the nearest ally within 3m.',
    impact({source,target},dealt,{applyStatus,nearby,distance}){
      applyStatus(target,'poisons',4,4,source);
      if(!target.slowTime&&!target.rootTime)return;
      const next=nearby(target,target.team,3).filter(t=>t!==target)
        .sort((a,b)=>distance(a,target)-distance(b,target)||a.id.localeCompare(b.id))[0];
      if(next)applyStatus(next,'poisons',4,4,source);
    },
  },
  nightcat:{
    id:'wildHunger',sustain:true,
    text:'Steals 16% of damage dealt to troops, or 48% if no other ground foe is within 3m of the victim.',
    impact({source,target},dealt,{nearby,healGroup}){
      if(!(source.hp>0)||!dealt)return;
      const pack=nearby(target,target.team,3,false).some(t=>t!==target);
      healGroup(source,[source],dealt*(pack ? .16 : .48));
    },
  },
  druid:{
    id:'greenTouch',cooldown:4,rangeRing:11,sustain:true,
    text:'Every 4s, heals the weakest ally within 11m for 55 HP, or 90 HP near a rooted foe (4m).',
    activate(u,target,{nearby,enemy,healGroup}){
      const patient=nearby(u,u.team,11).filter(t=>t.hp<t.maxHp).sort(weakest)[0];
      if(!patient)return false;
      const rooted=nearby(patient,enemy(u.team),4).some(t=>t.rootTime>0);
      healGroup(u,[patient],rooted?90:55);
      return true;
    },
  },
  briarhide:{
    id:'cornered',
    text:'Each ground foe within 3m adds 8% attack damage, up to 3 foes. Double the bonus below half HP.',
    strike(p,packets,{nearby}){
      const foes=nearby(p.source,p.target.team,3,false);
      p.damage*=1+Math.min(3,foes.length)*(p.attack.fury ? .16 : .08);
    },
  },
  moth:{
    id:'moonDust',
    text:'Curses troops for 4s, cutting damage by 22%. Hits on cursed troops also remove haste.',
    impact({target}){
      if(target.hp<=0)return;
      if(target.curseTime>0)target.hasteTime=target.rallyTime=0;
      target.curseTime=Math.max(target.curseTime,4);
    },
  },
  briarshot:{
    id:'burrShell',radius:3.5,damageRatio:.45,area:true,
    text:'Roots the direct target for 1s. Other ground troops within 3.5m take 45% splash and slow by 30% for 3s.',
    impact({source,target,main},dealt,{applyControl,applyStatus}){
      if(main)applyControl(target,'root',1,source);
      else applyStatus(target,'slows',.3,3,source);
    },
  },
  owl:{
    id:'silentWings',
    text:'Deals 25% extra damage to flyers and siege. Takes 15% less damage from troops at least 7m away.',
    guard(target,source){
      return source?.unitId&&Math.hypot(source.x-target.x,source.z-target.z)>=7 ? .85 : 1;
    },
    strike(p,packets,{def}){
      if(p.target.kind)return;
      const role=def(p.target).role;
      if(role==='flying'||role==='siege')p.damage*=1.25;
    },
  },
  sylva:{
    id:'starSeeds',area:true,
    text:'Seeds bounce twice to the weakest new foe within 4m of each hit. Deal 45% damage, or 75% to rooted foes.',
    strike({source,target,damage,type},packets,{nearby,effect}){
      let from=target;
      for(let i=0;i<2;i++){
        const t=nearby(from,target.team,4).filter(v=>v!==target&&v!==from).sort(weakest)[0];
        if(!t)break;
        packets.push({source,target:t,damage:damage*(t.rootTime>0 ? .75 : .45),type,splash:true});
        effect('magic',from,t,.35,undefined,{semanticKind:'bolt',phase:'impact',team:source.team,
          sourceId:source.id,unitId:source.unitId,sourceUnitId:source.unitId});
        from=t;
      }
    },
  },
  spore:{
    id:'sporeCloud',cooldown:3,rangeRing:3.5,area:true,
    text:'Every 3s, hit ground foes within 3.5m for 20 magic damage. Gain a 3s ward of 12 HP per poisoned foe, up to 36.',
    activate(u,target,{nearby,enemy,abilityHits,ward,effect}){
      const foes=nearby(u,enemy(u.team),3.5,false);
      if(!foes.length)return false;
      let poisoned=0;
      for(const t of foes){
        abilityHits.push({source:u,target:t,damage:20,type:'magic'});
        if(t.poisonTime>0)poisoned++;
      }
      if(poisoned)ward(u,u,12*Math.min(3,poisoned),3);
      effect('magic',u,u,.55,undefined,{semanticKind:'poison',radius:3.5});
      return true;
    },
  },
};

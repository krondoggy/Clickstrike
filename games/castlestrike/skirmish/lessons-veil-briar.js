import {lesson} from './lesson.js';

// Ally lists arrive in order of remaining health fraction. Preserve that order
// within each group, so a wounded summon gets first aid before a fresh one.
const minionsFirst=group=>group.sort((a,b)=>Number(!!b.summonedBy)-Number(!!a.summonedBy));
const health=t=>t.hp/t.maxHp;
const weakest=(a,b)=>health(a)-health(b);
const group=(u,allies,radius)=>{
  const targets=allies(radius);
  return targets.length?targets:[u];
};

export const veilBriar={
  // Veilbound
  ghoul:[
    lesson('Tendon Gnaw','strike','Bite for 12 and slow the victim by 35% for 2s. Heal 6 HP.',
      ({u,target,hit,status,mend})=>{hit(target,12,'normal');status(target,'slows',.35,2);mend(u,6);}),
    lesson('Grave Fever','hex','Infect two foes for 4 damage per second for 3s. Heal 6 HP per foe.',
      ({u,area,mend,status})=>{
        const foes=area(2.2,2);
        foes.forEach(t=>status(t,'poisons',4,3));
        mend(u,6*foes.length);
      }),
    lesson('Feeding Frenzy','strike','Claw for 16, or 28 against poisoned prey. Rally yourself for 1s.',
      ({u,target,hit,rally})=>{hit(target,target.poisonTime>0?28:16,'normal');rally(u,1);}),
  ],
  skeleton:[
    lesson('Rib Javelin','volley','Pierce two foes in a line for 12 each. Strip 2 armor from the first for 3s.',
      ({line,hit,status})=>line(4,.85,2).forEach((t,i)=>{
        hit(t,12,'piercing');
        if(!i)status(t,'armorBreaks',2,3);
      })),
    lesson('Borrowed Bones','heal','Stitch 20 HP onto the weakest ally and cleanse them. Prefer summons.',
      ({u,allies,mend,cleanse})=>{
        const t=minionsFirst(allies(5))[0]??u;
        cleanse(t);mend(t,20);
      }),
    lesson('Second Burial','strike','Bash for 20 and stun for 0.4s. After reviving, deal 42 instead.',
      ({u,target,hit})=>hit(target,u.resurrected?42:20,'normal',.4)),
  ],
  cryptfiend:[
    lesson('Spindle Venom','hex','Poison two foes for 6 per second for 3s. Flyers take 9 per second.',
      ({area,role,status})=>area(3,2).forEach(t=>status(t,'poisons',role(t)==='flying'?9:6,3))),
    lesson('Thread the Needle','volley','Pierce three foes for 13 each. Strip 3 armor from slowed foes for 3s.',
      ({line,hit,status})=>line(13,.9,3).forEach(t=>{
        hit(t,13,'piercing');
        if(t.slowTime>0)status(t,'armorBreaks',3,3);
      })),
    lesson('Silk Carapace','ward','Drain two foes for 10 each. Gain a 16 HP ward per victim for 4s.',
      ({u,area,hit,shield})=>{
        const foes=area(4,2);
        foes.forEach(t=>hit(t,10));
        shield(u,16*foes.length,4);
      }),
  ],
  necromancer:[
    lesson('Marrow Mantle','ward','Ward two allies for 25 HP for 4s. Summons get priority and 40 HP.',
      ({u,allies,shield})=>minionsFirst(group(u,allies,11)).slice(0,2).forEach(t=>shield(t,t.summonedBy?40:25,4))),
    lesson('Choir of Bones','volley','Hurl a bolt for 24, plus 10 per nearby summon, up to 64 damage.',
      ({allies,target,hit})=>hit(target,24+10*Math.min(4,allies(12).filter(t=>t.summonedBy).length))),
    lesson('Call of the Crypt','nova','Curse two foes for 3s and rally up to three nearby allies for 2s.',
      ({area,allies,curse,rally})=>{
        area(3,2).forEach(t=>curse(t,3));
        minionsFirst(allies(10)).slice(0,3).forEach(t=>rally(t,2));
      }),
  ],
  banshee:[
    lesson('Hollow Echo','volley','An echo hits up to three foes for 14 each, doubled against cursed foes.',
      ({area,hit})=>area(4,3).forEach(t=>hit(t,t.curseTime>0?28:14))),
    lesson('Stolen Voice','hex','Stun the hardest hitter among five foes for 0.6s and deal 24.',
      ({area,hit})=>{
        const [loudest]=area(4,5).sort((a,b)=>b.damage-a.damage);
        hit(loudest,24,'magic',.6);
      }),
    lesson('Dirge of the Lost','heal','Siphon 12 from each of four foes. Heal the weakest ally for 10 per foe.',
      ({u,area,allies,hit,mend})=>{
        const foes=area(4.5,4);
        foes.forEach(t=>hit(t,12));
        mend(allies(9)[0]??u,10*foes.length);
      }),
  ],
  abomination:[
    lesson('Corrosive Bile','hex','Melt 2 armor from three foes in a cone for 4s and scald each for 18.',
      ({cone,status,hit})=>cone(4,3).forEach(t=>{status(t,'armorBreaks',2,4);hit(t,18);})),
    lesson('Rot Harvest','heal','Drain four nearby foes for 12 each. Heal 8 per foe, or 16 if poisoned.',
      ({u,circle,hit,mend})=>{
        let meal=0;
        for(const t of circle(4,4)){hit(t,12);meal+=t.poisonTime>0?16:8;}
        mend(u,meal);
      }),
    lesson('Burst Stitches','nova','Spray five foes for 18 each. Below half HP, also curse them for 3s.',
      ({u,circle,hit,curse})=>circle(4.5,5).forEach(t=>{hit(t,18);if(health(u)<.5)curse(t,3);})),
  ],
  graveengine:[
    lesson('Cracked Belfry','volley','Hit three in a line for 25 siege damage. Buildings take 65.',
      ({line,hit})=>line(19,1.6,3).forEach(t=>hit(t,t.kind?65:25,'siege'))),
    lesson('Pallbearers','nova','Toll for 22 on four targets. Stun cursed troops for 0.5s.',
      ({area,hit})=>area(4,4).forEach(t=>hit(t,22,'siege',!t.kind&&t.curseTime>0 ? .5 : 0))),
    lesson('Bell of Names','strike','Strike for 45 plus 15 per cursed troop among five nearby targets.',
      ({target,area,hit})=>hit(target,45+15*area(5,5).filter(t=>t.curseTime>0).length,'siege')),
  ],
  frostwyrm:[
    lesson('Sleet Fangs','volley','Scatter ice across four foes for 22 each. Flyers take 44.',
      ({area,hit,role})=>area(4,4).forEach(t=>hit(t,role(t)==='flying'?44:22,'piercing'))),
    lesson('Whiteout','hex','Hit three foes in a cone for 18 and curse them for 3s.',
      ({cone,hit,curse})=>cone(11,3).forEach(t=>{hit(t,18);curse(t,3);})),
    lesson('Rime Armor','ward','Blast four foes for 18. Gain a 24 HP ward plus 15 per slowed foe for 5s.',
      ({u,area,hit,shield})=>{
        const foes=area(4.5,4);
        foes.forEach(t=>hit(t,18));
        shield(u,24+15*foes.filter(t=>t.slowTime>0).length,5);
      }),
  ],
  deathknight:[
    lesson('Oath of Dust','heal','Cleanse and rally 3 allies for 2s. Heal each for 30, or 50 below half HP.',
      ({u,allies,cleanse,rally,mend})=>group(u,allies,7).slice(0,3).forEach(t=>{
        cleanse(t);rally(t,2);mend(t,health(t)<.5?50:30);
      })),
    lesson('Black Procession','volley','Trample four foes in a line for 28 each. Curse them for 4s.',
      ({line,hit,curse})=>line(7,1.5,4).forEach(t=>{hit(t,28,'normal');curse(t,4);})),
    lesson('Empty Throne','nova','Strike four foes for 32 each. The most wounded takes 50 more.',
      ({circle,hit})=>circle(5,4).sort(weakest).forEach((t,i)=>hit(t,i?32:82))),
  ],
  reaper:[
    lesson('Hooked Crescent','strike','Cut two foes in a cone for 13 each and root the first for 0.8s.',
      ({cone,hit})=>cone(3.5,2).forEach((t,i)=>hit(t,13,'normal',i?0:.8,'root'))),
    lesson('Thin the Veil','hex','Cut the weakest of three foes for 20 and strip 3 armor for 4s.',
      ({area,hit,status})=>{
        const [t]=area(3.5,3).sort(weakest);
        hit(t,20);status(t,'armorBreaks',3,4);
      }),
    lesson('Severance','strike','Slash for 24, plus 4 per 10% HP the target has lost.',
      ({target,hit})=>hit(target,24+4*Math.floor(10*(1-health(target))+1e-9),'normal')),
  ],

  // Briarwild
  oak:[
    lesson('Splinter Crown','nova','Splinters hit three nearby foes for 13 each. Rooted foes take 24.',
      ({circle,hit})=>circle(3.6,3).forEach(t=>hit(t,t.rootTime>0?24:13,'piercing'))),
    lesson('Ironbark','ward','Gain a 28 HP ward for 4s and strip 1 armor from the target for 3s.',
      ({u,target,shield,status})=>{shield(u,28,4);status(target,'armorBreaks',1,3);}),
    lesson('Old Growth','heal','Smite for 16. Heal two allies for 14 each, or 24 if the foe is cavalry.',
      ({target,role,allies,hit,mend})=>{
        hit(target,16,'normal');
        allies(5).slice(0,2).forEach(t=>mend(t,role(target)==='cavalry'?24:14));
      }),
  ],
  dryad:[
    lesson('Foxglove','hex','Prick for 10 and poison the victim for 8 per second for 2s.',
      ({target,hit,status})=>{hit(target,10,'piercing');status(target,'poisons',8,2);}),
    lesson('Barbed Flight','volley','Skewer two in a line for 11 each and root flyers for 1s.',
      ({line,role,hit})=>line(13,1,2).forEach(t=>hit(t,11,'piercing',role(t)==='flying'?1:0,'root'))),
    lesson('Sap Draw','heal','Siphon 16 and heal the weakest ally for 10, or 24 from poisoned prey.',
      ({u,target,hit,allies,mend})=>{hit(target,16);mend(allies(9)[0]??u,target.poisonTime>0?24:10);}),
  ],
  nightcat:[
    lesson('Velvet Paw','strike','Swipe for 16 and stun for 0.3s, or 0.7s against support troops.',
      ({target,role,hit})=>hit(target,16,'normal',role(target)==='support' ? .7 : .3)),
    lesson('Moonlit Hunt','hex','Expose two foes to lose 2 armor for 3s. Claw the weaker for 15.',
      ({area,status,hit})=>{
        const pair=area(2.8,2).sort(weakest);
        pair.forEach(t=>status(t,'armorBreaks',2,3));hit(pair[0],15,'normal');
      }),
    lesson('Lone Prey','strike','Maul for 24, doubled if no other ground foe is within 3m of the victim.',
      ({target,area,hit})=>hit(target,area(3,2).length===1?48:24,'normal')),
  ],
  druid:[
    lesson('Willow Cradle','ward','Ward the two weakest allies for 35 HP each for 5s.',
      ({u,allies,shield})=>group(u,allies,10).slice(0,2).forEach(t=>shield(t,35,5))),
    lesson('Nettle Ring','nova','Sting three foes for 16 and root them for 0.8s.',
      ({area,hit})=>area(3,3).forEach(t=>hit(t,16,'magic',.8,'root'))),
    lesson('Summer Solstice','heal','Heal three allies for 22 each. Rally those above half HP afterward for 2s.',
      ({u,allies,mend,rally})=>group(u,allies,10).slice(0,3).forEach(t=>{
        mend(t,22);if(health(t)>.5)rally(t,2);
      })),
  ],
  briarhide:[
    lesson('Rasping Claws','strike','Rake the target for 24 and strip 2 armor for 3s.',
      ({target,hit,status})=>{hit(target,24,'normal');status(target,'armorBreaks',2,3);}),
    lesson('Den Roar','hex','Curse two nearby foes for 2s and rally yourself for 1.5s.',
      ({u,circle,curse,rally})=>{circle(3.8,2).forEach(t=>curse(t,2));rally(u,1.5);}),
    lesson('Cornered Maul','nova','Crush two foes in front for 19 each. Below half HP, heal 14 per hit.',
      ({u,cone,hit,mend})=>{
        const foes=cone(4,2);
        foes.forEach(t=>hit(t,19,'normal'));
        if(health(u)<.5)mend(u,14*foes.length);
      }),
  ],
  moth:[
    lesson('Sleep Dust','hex','Dust three foes for 12 each. Stun the healthiest for 0.5s.',
      ({area,hit})=>area(4,3).sort(weakest).forEach((t,i,foes)=>hit(t,12,'magic',i===foes.length-1 ? .5 : 0))),
    lesson('Lunar Molt','ward','Drain 18. Ward the weakest ally for 4s with 22 HP or 40 from a cursed foe.',
      ({u,target,hit,allies,shield})=>{
        hit(target,18);shield(allies(9)[0]??u,target.curseTime>0?40:22,4);
      }),
    lesson('Dust to Stars','volley','Three stars strike for 12 each, plus 6 per missing armor point, up to 36.',
      ({area,hit})=>area(4,3).forEach(t=>hit(t,12+6*Math.min(4,t.armorBreak||0)))),
  ],
  briarshot:[
    lesson('Burr Barrage','volley','Burst across four targets for 18 siege damage each. Rooted foes take 32.',
      ({area,hit})=>area(3.6,4).forEach(t=>hit(t,t.rootTime>0?32:18,'siege'))),
    lesson('Sap Flood','hex','Drench three targets for 16 each. Slow troops by 50% for 3s.',
      ({area,hit,status})=>area(4,3).forEach(t=>{
        hit(t,16,'siege');
        if(!t.kind)status(t,'slows',.5,3);
      })),
    lesson('Wallflower','strike','Burst for 38, or 84 against buildings. Heal two nearby allies for 16 each.',
      ({target,hit,allies,mend})=>{
        hit(target,target.kind?84:38,'siege');
        allies(8).slice(0,2).forEach(t=>mend(t,16));
      }),
  ],
  owl:[
    lesson('Ghost Feathers','volley','Fan three quills for 16 each. Flyers and siege take 32.',
      ({cone,hit,role})=>cone(11,3).forEach(t=>hit(t,['flying','siege'].includes(role(t))?32:16,'piercing'))),
    lesson('Frost Perch','hex','Freeze the most wounded of three foes for 0.6s and deal 36 damage.',
      ({area,hit})=>hit(area(4,3).sort(weakest)[0],36,'magic',.6)),
    lesson('Night Watch','ward','Dive for 30. Ward the weakest ally for 30 HP for 4s and cleanse them.',
      ({u,target,hit,allies,shield,cleanse})=>{
        const t=allies(10)[0]??u;
        hit(target,30,'piercing');cleanse(t);shield(t,30,4);
      }),
  ],
  sylva:[
    lesson('Thorn Coronation','nova','Pierce four foes for 24 each and pin them for 1s.',
      ({area,hit})=>area(4.5,4).forEach(t=>hit(t,24,'piercing',1,'root'))),
    lesson('Council of Leaves','heal','Cleanse four allies and heal each for 26 HP, doubled on warded allies.',
      ({u,allies,cleanse,mend})=>group(u,allies,10).slice(0,4).forEach(t=>{
        cleanse(t);mend(t,t.shield>0?52:26);
      })),
    lesson('Celestial Orchard','volley','Strike four foes for 22 each. Rally one ally per target for 2s.',
      ({area,allies,hit,rally})=>{
        const foes=area(5,4);
        foes.forEach(t=>hit(t,22));
        allies(10).slice(0,foes.length).forEach(t=>rally(t,2));
      }),
  ],
  spore:[
    lesson('Clinging Spores','hex','Stick to three foes for 9 damage each and slow them by 35% for 2s.',
      ({circle,hit,status})=>circle(4,3).forEach(t=>{hit(t,9);status(t,'slows',.35,2);})),
    lesson('Puffball Chain','nova','Blast four foes for 10 each. Poisoned foes lose 2 armor for 3s.',
      ({circle,hit,status})=>circle(4.2,4).forEach(t=>{hit(t,10);if(t.poisonTime>0)status(t,'armorBreaks',2,3);})),
    lesson('Fungal Feast','heal','Drain 12 from two foes. Heal 6 per foe, or 12 if their armor is stripped.',
      ({u,area,hit,mend})=>area(3,2).forEach(t=>{hit(t,12);mend(u,t.armorBreak>0?12:6);})),
  ],
};

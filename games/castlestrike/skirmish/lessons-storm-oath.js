import {lesson} from './lesson.js';
import {CARDS} from './armies.js';

export const stormOath={
  // Stormkin
  crag:[
    lesson('Loose Shale','strike','Hit for 16 damage, or 30 if the target has lost armor.',
      ({target,hit})=>hit(target,target.armorBreak>0?30:16,'normal')),
    lesson('Basalt Hide','ward','Gain a 35 HP shield for 4s and shed slows, poison, armor loss and curses.',
      ({u,shield,cleanse})=>{shield(u,35,4);cleanse(u);}),
    lesson('Broken Ground','nova','Crack the earth under 3 foes for 13 each. Slow them by 35% for 2s.',
      ({circle,hit,status})=>circle(3.5,3).forEach(t=>{hit(t,13,'normal');status(t,'slows',.35,2);})),
  ],
  harpoon:[
    lesson('Whale Barb','hex','Bleed the target for 8/s for 3s. Strip 2 armor for 3s.',
      ({target,status})=>{status(target,'poisons',8,3);status(target,'armorBreaks',2,3);}),
    lesson('Kestrel Line','volley','Skewer 2 in a line for 17 each. Flyers take 34.',
      ({line,hit,role})=>line(13,1.3,2).forEach(t=>hit(t,role(t)==='flying'?34:17,'piercing'))),
    lesson('Haul In','strike','Hit for 26 and slow by 45% for 2s. Rally yourself for 2s.',
      ({u,target,hit,status,rally})=>{hit(target,26,'piercing');status(target,'slows',.45,2);rally(u,2);}),
  ],
  ram:[
    lesson('Gore','strike','Gouge for 24 damage and break 3 armor for 4s.',
      ({target,hit,status})=>{hit(target,24,'normal');status(target,'armorBreaks',3,4);}),
    lesson('Scree Run','nova','Trample 3 foes for 14 each. Gain a 12 HP ward per hit for 4s.',
      ({u,cone,hit,shield})=>{
        const trampled=cone(4,3);
        trampled.forEach(t=>hit(t,14,'normal'));
        shield(u,12*trampled.length,4);
      }),
    lesson('Summit Break','volley','Batter 3 in a line for 18 each. Double against ranged and support units.',
      ({line,hit,role})=>line(5,1.5,3).forEach(t=>hit(t,['ranged','support'].includes(role(t))?36:18,'normal'))),
  ],
  stormseer:[
    lesson('Static Knot','hex','Arc to 2 foes for 17 each and root them for 1s.',
      ({area,hit})=>area(3,2).forEach(t=>hit(t,17,'magic',1,'root'))),
    lesson('Copper Veins','strike','Shock for 32 damage, or 54 against heavy armor.',
      ({target,hit})=>hit(target,CARDS[target.unitId]?.armorType==='heavy'?54:32)),
    lesson('Lonely Thunder','nova','Call lightning for 66 damage split evenly among up to 3 targets.',
      ({area,hit})=>{
        const struck=area(4,3);
        struck.forEach(t=>hit(t,66/struck.length));
      }),
  ],
  golem:[
    lesson('Lodestone','hex','Weigh down 3 nearby foes for 16 each and weaken their attacks for 2s.',
      ({circle,hit,curse})=>circle(4,3).forEach(t=>{hit(t,16);curse(t,2);})),
    lesson('Reassembly','heal','Restore 48 HP to yourself. Double the healing below 30% HP.',
      ({u,mend})=>mend(u,u.hp<u.maxHp*.3?96:48)),
    lesson('Mantle Burst','nova','Blast 4 nearby foes for 18 each, or 28 while shielded.',
      ({u,circle,hit})=>circle(4,4).forEach(t=>hit(t,u.shield>0?28:18))),
  ],
  rune:[
    lesson('Seal of Winter','hex','Strike 2 foes for 18 each. Slow both by 50% for 3s.',
      ({area,hit,status})=>area(3.5,2).forEach(t=>{hit(t,18);status(t,'slows',.5,3);})),
    lesson('Witchfire','volley','Burn 3 in a line for 6/s for 3s. Cursed foes burn for 10/s.',
      ({line,status})=>line(12,1.6,3).forEach(t=>status(t,'poisons',t.curseTime>0?10:6,3))),
    lesson('Unwritten Name','strike','Deal 42 damage and heal 22 HP, or 46 HP if the foe is rooted.',
      ({u,target,hit,mend})=>{hit(target,42);mend(u,target.rootTime>0?46:22);}),
  ],
  coil:[
    lesson('Capacitor','strike','Discharge for 58 siege damage. Buildings take 104.',
      ({target,hit})=>hit(target,target.kind?104:58,'siege')),
    lesson('Iron Filings','nova','Blast 4 targets for 24 siege damage. Troops lose 2 armor for 4s.',
      ({area,hit,status})=>area(4,4).forEach(t=>{hit(t,24,'siege');if(!t.kind)status(t,'armorBreaks',2,4);})),
    lesson('Overload','volley','Blast the target for 60 and up to 3 others in a line for 20 each.',
      ({line,hit})=>line(20,1.4,4).forEach((t,i)=>hit(t,i?20:60,'siege'))),
  ],
  roc:[
    lesson('Ice Needles','volley','Rake 3 foes for 20 each. Slowed foes take 32.',
      ({area,hit})=>area(4,3).forEach(t=>hit(t,t.slowTime>0?32:20,'piercing'))),
    lesson('Cloud Nest','ward','Give the 2 weakest nearby allies a 37 HP shield for 4s.',
      ({allies,shield})=>allies(8).slice(0,2).forEach(t=>shield(t,37,4))),
    lesson('Talons of Hail','strike','Dive for 48 damage, or 72 against flyers. Stun for 0.6s.',
      ({target,hit,role})=>hit(target,role(target)==='flying'?72:48,'normal',.6)),
  ],
  tor:[
    lesson('Hammerwake','volley','Crush a line of 4 foes for 30 each. Strip 3 armor for 4s.',
      ({line,hit,status})=>line(7,1.9,4).forEach(t=>{hit(t,30,'normal');status(t,'armorBreaks',3,4);})),
    lesson('Thunder Moot','ward','Shield 3 nearby allies for 38 HP for 5s and rally them for 2s.',
      ({allies,shield,rally})=>allies(7).slice(0,3).forEach(t=>{shield(t,38,5);rally(t,2);})),
    lesson('High Reckoning','nova','Strike 4 in a cone for 32 each. Foes below half health take 56.',
      ({cone,hit})=>cone(6,4).forEach(t=>hit(t,t.hp<t.maxHp*.5?56:32))),
  ],
  rain:[
    lesson('Dewdrop','heal','Cleanse and heal the weakest nearby ally for 42, or 78 below 40% HP.',
      ({allies,cleanse,mend,u})=>{
        const t=allies(10)[0]||u;
        cleanse(t);mend(t,t.hp<t.maxHp*.4?78:42);
      }),
    lesson('Driving Rain','hex','Drench 3 foes for 14 each. Slow them by 40% and weaken attacks for 2s.',
      ({area,hit,status,curse})=>area(3.5,3).forEach(t=>{hit(t,14);status(t,'slows',.4,2);curse(t,2);})),
    lesson('Mist Harbor','ward','Ward 3 nearby allies for 28 HP for 5s. The weakest gets 48 HP instead.',
      ({allies,shield})=>allies(10).slice(0,3).forEach((t,i)=>shield(t,i?28:48,5))),
  ],

  // Oathbound
  vigil:[
    lesson('Shield Rim','strike','Bash for 24 damage, or 42 while shielded.',
      ({u,target,hit})=>hit(target,u.shield>0?42:24,'normal')),
    lesson('Watch Relief','heal','Heal yourself and the weakest comrade for 25. Cleanse them or yourself.',
      ({u,allies,cleanse,mend})=>{
        const ally=allies(6).find(t=>t!==u);
        mend(u,25);cleanse(ally||u);
        if(ally)mend(ally,25);
      }),
    lesson('Close Ranks','hex','Pin 3 nearby foes for 1s. Deal 16 damage to each.',
      ({circle,hit})=>circle(3.5,3).forEach(t=>hit(t,16,'normal',1,'root'))),
  ],
  quarrel:[
    lesson('Wick Shot','strike','Shoot for 24 damage, or 42 if the foe is burning or poisoned.',
      ({target,hit})=>hit(target,target.poisonTime>0?42:24,'piercing')),
    lesson('Pinion','hex','Clip 2 foes for 16 each. Slow them by 45% for 3s and root flyers for 1s.',
      ({area,hit,status,role})=>area(4,2).forEach(t=>{
        hit(t,16,'piercing',role(t)==='flying'?1:0,'root');status(t,'slows',.45,3);
      })),
    lesson('Silver Fan','volley','Loose bolts at 3 foes for 18 each. Break 3 armor on the first for 4s.',
      ({area,hit,status,target})=>{area(4,3).forEach(t=>hit(t,18,'piercing'));status(target,'armorBreaks',3,4);}),
  ],
  monk:[
    lesson('Rising Knee','strike','Strike for 14 damage and rally yourself for 1.5s.',
      ({target,hit,rally,u})=>{hit(target,14,'normal');rally(u,1.5);}),
    lesson('Still Breath','heal','Cleanse yourself and restore 12 HP, or 32 below half health.',
      ({u,cleanse,mend})=>{cleanse(u);mend(u,u.hp<u.maxHp/2?32:12);}),
    lesson('Hollow Palm','hex','Deal 18 magic damage and weaken attacks for 2s. Break 2 armor for 3s.',
      ({target,hit,curse,status})=>{hit(target,18);curse(target,2);status(target,'armorBreaks',2,3);}),
  ],
  templar:[
    lesson('Votive Flame','heal','Scorch 2 nearby foes for 18 each. Heal the weakest ally for 18 per hit.',
      ({circle,hit,mend,allies,u})=>{
        const burned=circle(3,2);
        burned.forEach(t=>hit(t,18));mend(allies(6)[0]||u,18*burned.length);
      }),
    lesson('Chapel Door','ward','Ward 2 nearby allies for 45 HP for 4s. Cleanse both.',
      ({allies,shield,cleanse})=>allies(6).slice(0,2).forEach(t=>{shield(t,45,4);cleanse(t);})),
    lesson('Oathfire','nova','Smite 3 in a cone for 22 each. Burn them for 5/s for 2s.',
      ({cone,hit,status})=>cone(4.5,3).forEach(t=>{hit(t,22);status(t,'poisons',5,2);})),
  ],
  abbess:[
    lesson('Matins','heal','Heal 3 nearby allies for 20 each. Shielded allies regain 32 instead.',
      ({allies,mend})=>allies(9).slice(0,3).forEach(t=>mend(t,t.shield>0?32:20))),
    lesson('Incense Veil','hex','Strike 2 foes for 18 each and weaken their attacks for 3s.',
      ({area,hit,curse})=>area(4,2).forEach(t=>{hit(t,18);curse(t,3);})),
    lesson('Pilgrim Choir','heal','Cleanse 3 allies, restore 15 HP to each and rally them for 2s.',
      ({allies,cleanse,mend,rally})=>allies(9).slice(0,3).forEach(t=>{cleanse(t);mend(t,15);rally(t,2);})),
  ],
  crusader:[
    lesson('Banners High','ward','Shield yourself for 42 HP for 4s. Rally the 2 weakest allies for 2s.',
      ({u,allies,shield,rally})=>{shield(u,42,4);allies(6).slice(0,2).forEach(t=>rally(t,2));}),
    lesson('Horseshoe Cut','nova','Sweep 3 foes in a cone for 20 each. Slow them by 40% for 2.5s.',
      ({cone,hit,status})=>cone(4,3).forEach(t=>{hit(t,20,'normal');status(t,'slows',.4,2.5);})),
    lesson('Broken Lance','strike','Thrust for 46 damage and strip 4 armor for 4s. Siege units take 92.',
      ({target,hit,status,role})=>{hit(target,role(target)==='siege'?92:46,'normal');status(target,'armorBreaks',4,4);}),
  ],
  belfry:[
    lesson('Bell Metal','strike','Hit for 43 siege damage. Double against buildings and shielded foes.',
      ({target,hit})=>hit(target,target.kind||target.shield>0?86:43,'siege')),
    lesson('Dissonance','hex','Rattle 3 targets for 21 each. Weaken troop attacks for 3s.',
      ({area,hit,curse})=>area(4,3).forEach(t=>{hit(t,21,'siege');if(!t.kind)curse(t,3);})),
    lesson('Echo Vault','volley','Send a peal through 4 targets for 18 each, plus 8 per prior hit.',
      ({line,hit})=>line(18,1.8,4).forEach((t,i)=>hit(t,18+i*8,'siege'))),
  ],
  seraph:[
    lesson('Falling Feather','ward','Cleanse the weakest ally and grant a 68 HP shield for 5s.',
      ({allies,cleanse,shield,u})=>{
        const t=allies(10)[0]||u;
        cleanse(t);shield(t,68,5);
      }),
    lesson('Halo Blades','volley','Slash 3 in a line for 22 each. Heal yourself for 5 HP per hit.',
      ({line,hit,mend,u})=>{
        const cut=line(11,1.7,3);
        cut.forEach(t=>hit(t,22,'piercing'));mend(u,5*cut.length);
      }),
    lesson('Open Heaven','heal','Restore 24 HP to 3 allies. Allies below a third of their HP regain 48.',
      ({allies,mend})=>allies(10).slice(0,3).forEach(t=>mend(t,t.hp<t.maxHp/3?48:24))),
  ],
  iselle:[
    lesson('Royal Pikes','volley','Pierce 4 in a line for 28 each. Riders take 56 and are rooted for 1s.',
      ({line,hit,role})=>line(6,1.6,4).forEach(t=>{
        const rider=role(t)==='cavalry';
        hit(t,rider?56:28,'normal',rider?1:0,'root');
      })),
    lesson('Crown Guard','ward','Grant 3 nearby allies a 45 HP shield for 5s. Heal yourself for 24.',
      ({allies,shield,mend,u})=>{allies(7).slice(0,3).forEach(t=>shield(t,45,5));mend(u,24);}),
    lesson('United Front','nova','Strike 4 nearby foes for 26 each, plus 6 per shielded ally nearby (max 4).',
      ({allies,circle,hit})=>{
        const count=Math.min(4,allies(7).filter(t=>t.shield>0).length);
        circle(5,4).forEach(t=>hit(t,26+count*6));
      }),
  ],
  censor:[
    lesson('Black Writ','hex','Brand 2 foes for 13 each and curse them for 5s.',
      ({area,hit,curse})=>area(4,2).forEach(t=>{hit(t,13);curse(t,5);})),
    lesson('Forfeit','ward','Deal 24 damage. Gain a 4s ward for 18 HP, or 36 vs. a cursed target.',
      ({target,u,shield,hit})=>{hit(target,24);shield(u,target.curseTime>0?36:18,4);}),
    lesson('Trial by Fire','nova','Burn 3 foes for 7/s for 3s. Cursed foes also lose 3 armor for 3s.',
      ({area,status})=>area(4,3).forEach(t=>{
        status(t,'poisons',7,3);
        if(t.curseTime>0)status(t,'armorBreaks',3,3);
      })),
  ],
};

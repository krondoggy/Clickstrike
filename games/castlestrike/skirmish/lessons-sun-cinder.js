import {lesson} from './lesson.js';

// Sunward
export const sunCinder={
  footman:[
    lesson('Shield Hook','strike','Deal 12 damage and slow the foe by 40% for 2s.',
      ({target,hit,status})=>{hit(target,12,'normal');status(target,'slows',.4,2);}),
    lesson('Gilded Mantle','ward','Gain a 24 HP ward for 4s. If shielded, heal 16 HP instead.',
      ({u,shield,mend})=>u.shield>0?mend(u,16):shield(u,24,4)),
    lesson('Lion’s Reprisal','nova','Cleave 2 foes for 14 each, or 23 while shielded.',
      ({u,cone,hit})=>cone(3,2).forEach(t=>hit(t,u.shield>0?23:14,'normal'))),
  ],
  archer:[
    lesson('Pinion Shot','strike','Deal 18 damage. Slow the foe by 35% for 3s, or 60% if airborne.',
      ({target:t,hit,status,role})=>{
        hit(t,18,'piercing');status(t,'slows',role(t)==='flying' ? .6 : .35,3);
      }),
    lesson('Crosswind','volley','Pierce 3 in a line for 14 each. Slowed foes take 24 instead.',
      ({line,hit})=>line(15,1.5,3).forEach(t=>hit(t,t.slowTime>0?24:14,'piercing'))),
    lesson('Falcon’s Quarry','strike','Hit the weakest of 4 foes for 32 damage. Double against flyers.',
      ({area,hit,role})=>{
        const t=area(5,4).reduce((a,b)=>a.hp/a.maxHp<=b.hp/b.maxHp?a:b);
        hit(t,role(t)==='flying'?64:32,'piercing');
      }),
  ],
  spearman:[
    lesson('Barbed Point','hex','Jab for 16 damage and strip 2 armor for 4s.',
      ({target,hit,status})=>{hit(target,16,'normal');status(target,'armorBreaks',2,4);}),
    lesson('Pike Sweep','nova','Sweep 3 foes for 14 each. Cavalry takes 28 and slows by 45% for 2s.',
      ({cone,hit,status,role})=>cone(4,3).forEach(t=>{
        const rider=role(t)==='cavalry';
        hit(t,rider?28:14,'normal');if(rider)status(t,'slows',.45,2);
      })),
    lesson('Skewer','volley','Pin 2 in a line for 0.7s and hit for 22 each, doubled against flyers.',
      ({line,hit,role})=>line(6,1,2).forEach(t=>hit(t,role(t)==='flying'?44:22,'piercing',.7,'root'))),
  ],
  knight:[
    lesson('Lance of Morning','volley','Pierce 3 foes for 21 each. Deal 33 to slowed foes.',
      ({line,hit})=>line(6,1.25,3).forEach(t=>hit(t,t.slowTime>0?33:21,'normal'))),
    lesson('Rider’s Pennant','ward','Rally yourself and one ally within 6m for 1.8s. Gain a 26 HP ward for 3s.',
      ({u,allies,rally,shield})=>{
        const other=allies(6).find(t=>t!==u);
        rally(u,1.8);if(other)rally(other,1.8);shield(u,26,3);
      }),
    lesson('Break the Rear','strike','Strike for 38 and stun for 0.4s. Double damage against ranged or support.',
      ({target:t,hit,role})=>hit(t,['ranged','support'].includes(role(t))?76:38,'normal',.4)),
  ],
  priest:[
    lesson('Water of Life','heal','Cleanse the weakest ally within 10m and restore 30 HP.',
      ({u,allies,cleanse,mend})=>{const t=allies(10)[0]||u;cleanse(t);mend(t,30);}),
    lesson('Ray of Peace','hex','Deal 20 magic damage and cut the foe’s damage by 22% for 2.5s.',
      ({target,hit,curse})=>{hit(target,20);curse(target,2.5);}),
    lesson('Guiding Light','heal','Heal 2 allies within 9m for 20 each. Rally shielded recipients for 2s.',
      ({allies,mend,rally})=>allies(9).slice(0,2).forEach(t=>{mend(t,20);if(t.shield>0)rally(t,2);})),
  ],
  mage:[
    lesson('Falling Ice','nova','Blast 3 foes for 18 each and slow them by 30% for 3s.',
      ({area,hit,status})=>area(4,3).forEach(t=>{hit(t,18);status(t,'slows',.3,3);})),
    lesson('Glass Lightning','volley','Arc through 3 in a line for 20 each, doubled against slowed foes.',
      ({line,hit})=>line(14,1.6,3).forEach(t=>hit(t,t.slowTime>0?40:20))),
    lesson('Gravity Well','hex','Root 3 enemies for 0.8s. Each takes 16 damage per enemy caught.',
      ({area,hit})=>{
        const group=area(3,3);
        group.forEach(t=>hit(t,16*group.length,'magic',.8,'root'));
      }),
  ],
  ballista:[
    lesson('Harpoon Bolt','strike','Strike for 40 siege damage. Pin troops for 1s.',
      ({target:t,hit})=>hit(t,40,'siege',t.kind?0:1,'root')),
    lesson('Splinter Fan','nova','Hit 3 targets for 21 siege damage each. Strip 2 troop armor for 3s.',
      ({area,hit,status})=>area(3,3).forEach(t=>{
        hit(t,21,'siege');if(!t.kind)status(t,'armorBreaks',2,3);
      })),
    lesson('Crack the Keystone','strike','Deal 46 siege damage. Deal 92 to buildings, or 138 below half HP.',
      ({target:t,hit})=>hit(t,t.kind?(t.hp<t.maxHp/2?138:92):46,'siege')),
  ],
  gryphon:[
    lesson('Sky Talons','strike','Rake for 31 damage. Rooted prey also loses 3 armor for 4s.',
      ({target:t,hit,status})=>{hit(t,31,'piercing');if(t.rootTime>0)status(t,'armorBreaks',3,4);}),
    lesson('Gale Wings','ward','Ward yourself for 34 HP for 4s. Slow 2 foes by 40% for 2s.',
      ({u,area,shield,status})=>{shield(u,34,4);area(3.5,2).forEach(t=>status(t,'slows',.4,2));}),
    lesson('Storm Roost','nova','Shock 3 foes for 21 each. Each flyer struck restores 15 HP to you.',
      ({u,area,hit,role,mend})=>area(4.5,3).forEach(t=>{hit(t,21);if(role(t)==='flying')mend(u,15);})),
  ],
  paladin:[
    lesson('First Light','ward','Give 3 allies a 34 HP ward for 4s. Heal 22 HP instead if shielded.',
      ({allies,shield,mend})=>allies(7).slice(0,3).forEach(t=>t.shield>0?mend(t,22):shield(t,34,4))),
    lesson('Hammer of Noon','strike','Smite for 38, plus 14 per shielded ally within 7m, up to 80.',
      ({target,hit,allies})=>hit(target,38+14*Math.min(3,allies(7).filter(t=>t.shield>0).length))),
    lesson('Unbroken Oath','heal','Heal 3 nearby allies for 28 each. Rally those below half HP for 3s.',
      ({allies,mend,rally})=>allies(7).slice(0,3).forEach(t=>{if(t.hp<t.maxHp/2)rally(t,3);mend(t,28);})),
  ],
  engineer:[
    lesson('Scatter Rivets','volley','Hit 3 in a line for 16 each. Double against foes with broken armor.',
      ({line,hit})=>line(12,1.4,3).forEach(t=>hit(t,t.armorBreak>0?32:16,'piercing'))),
    lesson('Field Repairs','heal','Repair damaged siege within 9m for 56 HP, or heal the weakest ally for 28.',
      ({u,allies,mend,role})=>{
        const group=allies(9),engine=group.find(t=>role(t)==='siege'&&t.hp<t.maxHp);
        if(engine)mend(engine,56);else mend(group[0]||u,28);
      }),
    lesson('Flash Powder','nova','Blast 2 foes for 24 each. Stun the main target for 0.5s.',
      ({area,target,hit})=>area(3,2).forEach(t=>hit(t,24,'magic',t===target ? .5 : 0))),
  ],

  // Cinderclan
  grunt:[
    lesson('Hook and Tear','hex','Slash for 11 damage and bleed the foe for 4 per second for 2s.',
      ({target,hit,status})=>{hit(target,11,'normal');status(target,'poisons',4,2);}),
    lesson('Taste of Iron','heal','Bite for 12 and recover 10 HP, or 22 HP if the target is bleeding.',
      ({u,target:t,hit,mend})=>{hit(t,12,'normal');mend(u,t.poison>0?22:10);}),
    lesson('Last Snarl','nova','Cut 2 foes for 14 each. Below half HP, rally yourself for 2s.',
      ({cone,hit,u,rally})=>{cone(3,2).forEach(t=>hit(t,14,'normal'));if(u.hp<u.maxHp/2)rally(u,2);}),
  ],
  headhunter:[
    lesson('Numbing Dart','hex','Deal 9 damage and slow by 25% for 3s, or 50% if poisoned.',
      ({target:t,hit,status})=>{hit(t,9,'piercing');status(t,'slows',t.poison>0 ? .5 : .25,3);}),
    lesson('Snake Eyes','volley','Hit 2 foes for 10 each. Slowed foes lose 2 armor for 3s.',
      ({area,hit,status})=>area(4,2).forEach(t=>{hit(t,10,'piercing');if(t.slowTime>0)status(t,'armorBreaks',2,3);})),
    lesson('Venom Shock','strike','Burst for 14 magic damage plus twice the foe’s poison per second, up to 38.',
      ({target:t,hit})=>hit(t,14+Math.min(24,2*(t.poison||0)))),
  ],
  raider:[
    lesson('Wolf Snare','hex','Catch 2 enemies for 12 each and slow them by 40% for 3s.',
      ({area,hit,status})=>area(3,2).forEach(t=>{hit(t,12,'normal');status(t,'slows',.4,3);})),
    lesson('Hamstring','strike','Bite for 22. Slowed prey loses 2 armor for 3s, or 4 if airborne.',
      ({target:t,hit,status,role})=>{
        hit(t,22,'normal');if(t.slowTime>0)status(t,'armorBreaks',role(t)==='flying'?4:2,3);
      }),
    lesson('Call the Pack','nova','Howl for 16 damage. Rally yourself and one rider within 7m for 2s.',
      ({u,target,hit,allies,rally,role})=>{
        hit(target,16);rally(u,2);
        const rider=allies(7).find(t=>t!==u&&role(t)==='cavalry');
        if(rider)rally(rider,2);
      }),
  ],
  shaman:[
    lesson('Coal Ward','ward','Shield the weakest ally within 9m for 36 HP for 4s. Scorch the foe for 15.',
      ({u,allies,shield,target,hit})=>{shield(allies(9)[0]||u,36,4);hit(target,15);}),
    lesson('Smoke Veil','hex','Curse 2 foes for 2s, cutting damage by 22%. Burn each for 7/s for 2s.',
      ({area,curse,status})=>area(4,2).forEach(t=>{curse(t,2);status(t,'poisons',7,2);})),
    lesson('Feed the Flames','nova','Hit 3 foes for 17 each. Each burning foe heals the weakest ally for 12.',
      ({u,area,allies,hit,mend})=>{
        const ally=allies(9)[0]||u;
        area(4,3).forEach(t=>{hit(t,17);if(t.poison>0)mend(ally,12);});
      }),
  ],
  ironmaw:[
    lesson('Slag Hook','strike','Smash for 19 damage. Stun a foe with broken armor for 0.5s.',
      ({target:t,hit})=>hit(t,19,'normal',t.armorBreak>0 ? .5 : 0)),
    lesson('Furnace Belly','ward','Gain a 20 HP ward for 4s, plus 8 HP per nearby foe, up to 44 HP.',
      ({u,circle,shield})=>shield(u,20+8*circle(4,3).length,4)),
    lesson('Jawbreaker','nova','Cleave 3 foes for 15 each, plus 5 per point of armor lost, up to 35.',
      ({cone,hit})=>cone(4,3).forEach(t=>hit(t,15+Math.min(20,5*(t.armorBreak||0)),'normal'))),
  ],
  demolisher:[
    lesson('Tar Pit','hex','Splash 3 targets for 16 siege damage each. Slow troops by 45% for 3s.',
      ({area,hit,status})=>area(4,3).forEach(t=>{
        hit(t,16,'siege');if(!t.kind)status(t,'slows',.45,3);
      })),
    lesson('Fire Trail','volley','Scorch 4 in a line for 16 each, doubled against slowed troops.',
      ({line,hit})=>line(18,1.8,4).forEach(t=>hit(t,t.slowTime>0?32:16,'siege'))),
    lesson('Boiling Cauldron','nova','Blast 3 targets for 24 siege damage each. Buildings take 72 instead.',
      ({area,hit})=>area(3,3).forEach(t=>hit(t,t.kind?72:24,'siege'))),
  ],
  tauren:[
    lesson('Horn Toss','strike','Gore for 42 damage. Slow by 35% for 3s, or 65% against cavalry.',
      ({target:t,hit,status,role})=>{hit(t,42,'normal');status(t,'slows',role(t)==='cavalry' ? .65 : .35,3);}),
    lesson('Breaking Ground','nova','Crush 4 foes for 19 each and strip 2 armor for 4s.',
      ({circle,hit,status})=>circle(4,4).forEach(t=>{hit(t,19,'normal');status(t,'armorBreaks',2,4);})),
    lesson('Stone Harvest','ward','Hit 3 in a cone for 24 each. Gain a 20 HP ward per foe struck for 5s.',
      ({u,cone,hit,shield})=>{
        const group=cone(5,3);
        group.forEach(t=>hit(t,24,'normal'));shield(u,group.length*20,5);
      }),
  ],
  wyvern:[
    lesson('Corrosive Breath','hex','Deal 21 damage to 2 foes. Slow poisoned foes by 45% for 3s.',
      ({area,hit,status})=>area(4,2).forEach(t=>{hit(t,21);if(t.poison>0)status(t,'slows',.45,3);})),
    lesson('Wing Clipper','volley','Fire through 3 for 18 each. Pin flyers for 1s.',
      ({line,hit,role})=>line(11,1.6,3).forEach(t=>hit(t,18,'piercing',role(t)==='flying'?1:0,'root'))),
    lesson('Viper Dive','strike','Strike for 31 damage, plus 15 for poison and 15 for broken armor.',
      ({target:t,hit})=>hit(t,31+(t.poison>0?15:0)+(t.armorBreak>0?15:0),'piercing')),
  ],
  blademaster:[
    lesson('Twin Embers','volley','Slash 2 in a line for 32 each and burn them for 8 per second for 3s.',
      ({line,hit,status})=>line(5,1.5,2).forEach(t=>{hit(t,32,'normal');status(t,'poisons',8,3);})),
    lesson('Ring of Ash','nova','Hit 4 foes for 23 each. Each burning foe rallies you for 1s, up to 4s.',
      ({u,circle,hit,rally})=>{
        const group=circle(4,4);
        group.forEach(t=>hit(t,23,'normal'));
        const burning=group.filter(t=>t.poison>0).length;
        if(burning)rally(u,burning);
      }),
    lesson('Khan’s Verdict','strike','Cut down the weakest of 4 foes for 55. Triple damage below 30% HP.',
      ({circle,hit})=>{
        const t=circle(4,4).reduce((a,b)=>a.hp/a.maxHp<=b.hp/b.maxHp?a:b);
        hit(t,t.hp<t.maxHp*.3?165:55,'normal');
      }),
  ],
  drummer:[
    lesson('Marching Song','heal','Cleanse 2 allies within 8m and heal each for 18.',
      ({allies,mend,cleanse})=>allies(8).slice(0,2).forEach(t=>{cleanse(t);mend(t,18);})),
    lesson('Bone Rattle','hex','Shake 3 foes for 12 each. Cut the strongest foe’s damage by 22% for 2s.',
      ({area,hit,curse})=>{
        const group=area(4,3);
        group.forEach(t=>hit(t,12));curse(group.reduce((a,b)=>a.damage>=b.damage?a:b),2);
      }),
    lesson('Final Crescendo','nova','Beat for 24 damage plus 12 per nearby hasted ally, up to 72.',
      ({allies,hit,target})=>hit(target,24+12*Math.min(4,allies(8).filter(t=>t.hasteTime>0||t.rallyTime>0).length))),
  ],
};

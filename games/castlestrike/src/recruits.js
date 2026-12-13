// 3v3-only recruits. A rig supplies the underlying skeleton and locomotion.
// Each unit gets its own painted card, model details, combat profile and cast.
const recruit = (id,faction,name,job,role,tier,cost,hp,damage,armor,attackSpeed,range,speed,
  attackType,armorType,abilityId,ability,text,counter,answer,rig) => ({
  id,faction,name,job,role,tier,cost,hp,damage,armor,attackSpeed,range,speed,attackType,armorType,
  abilityId,ability,text,counter,answer,rig,model:id,hero:role==='hero',abilityDescription:text,
  canHitAir:role!=='siege' && range>3,
  supply:role==='hero'?6:role==='siege'?5:tier+1,
  targeting:{flanker:role==='cavalry'||id==='reaper',antiArmor:abilityId==='chain'||abilityId==='bloodlust',
    antiAir:role==='ranged',healer:abilityId==='renewal',heroHunter:abilityId==='curse',
    clusterHunter:role==='siege',structureHunter:role==='siege'},
});

export const RECRUITS = [
  recruit('oak','grove','Oakheart','Sentinel','frontline',1,105,450,23,5,1.35,1.9,1.95,'normal','heavy','brace','Deep roots','Braces against charges and hits cavalry 55% harder.','Magic','mage','ironmaw'),
  recruit('dryad','grove','Dryad','Venom','ranged',1,115,220,31,1,1.2,10,2.55,'piercing','light','venom','Thorn sap','Javelins poison the victim for 5 damage per second for 5s.','Riders','knight','headhunter'),
  recruit('nightcat','grove','Nightcat','Prowler','cavalry',1,135,325,31,2,1.05,1.7,3.45,'normal','medium','ravenous','Wild hunger','Restores 24% of damage dealt to enemy troops.','Pikes','spearman','raider'),
  recruit('druid','grove','Druid','Healer','support',1,155,240,19,0,1.6,9,2,'magic','light','renewal','Green touch','Restores 65 HP to a wounded ally within 11m every 4s.','Flankers','raider','mage'),
  recruit('briarhide','grove','Briarhide','Mauler','frontline',2,220,735,54,4,1.7,2,2.15,'normal','heavy','fury','Cornered','Deals 35% more damage below half health.','Kiting','banshee','raider'),
  recruit('moth','grove','Moth seer','Hexer','magic',2,175,245,38,1,1.5,10,2.15,'magic','light','curse','Moon dust','Cuts the victim’s damage by 22% for 6s.','Swarms','ghoul','banshee'),
  recruit('briarshot','grove','Seed hurler','Siege','siege',2,225,385,94,2,3.2,15,1.55,'siege','fortified','splash','Burr shell','Bursts for 55% damage to nearby ground troops.','Air strikes','gryphon','demolisher'),
  recruit('owl','grove','Snow owl','Air scout','flying',3,265,415,56,2,1.45,9,3.1,'piercing','light','skyhunter','Silent wings','Hunts other flyers for 35% bonus damage.','Webs','cryptfiend','gryphon'),
  recruit('sylva','grove','Sylva','Hero','hero',3,425,755,61,4,1.35,10,2.55,'magic','medium','thunder','Star seeds','Hits nearby air and ground troops for 40% splash damage.','Dives','knight','priest'),
  recruit('spore','grove','Sporecap','Toxin','frontline',2,130,345,21,1,1.3,1.6,2,'normal','medium','plague','Spore cloud','Deals 8 magic damage per second to ground troops within 3.5m.','Flyers','wyvern','ghoul'),

  recruit('crag','storm','Crag guard','Guardian','frontline',1,105,405,25,5,1.3,1.8,2,'normal','heavy','shieldwall','Stormhide','Takes 22% less damage from ranged troop attacks.','Magic','mage','footman'),
  recruit('harpoon','storm','Harpooner','Anti-air','ranged',1,120,255,35,2,1.4,10,2.35,'piercing','medium','web','Sky tether','Slows flyers by 60% for 3s and deals 30% bonus damage to them.','Heavy troops','oak','headhunter'),
  recruit('ram','storm','Ram rider','Charger','cavalry',1,165,460,37,4,1.4,2,3.1,'normal','heavy','charge','Horn rush','After 4m, the first hit deals 190% damage and stuns for 1s.','Pikes','spearman','knight'),
  recruit('stormseer','storm','Shaman','Lightning','magic',1,155,220,29,0,1.75,9,2.1,'magic','light','chain','Arc surge','Hits heavy armor 70% harder. Every third bolt arcs to two more foes.','Flankers','nightcat','shaman'),
  recruit('golem','storm','Golem','Breaker','frontline',2,250,890,56,6,1.95,2.3,1.75,'normal','heavy','stomp','Rockfall','Every 6s, stuns nearby ground enemies for 1s and deals 55 damage.','Kiting','moth','ironmaw'),
  recruit('rune','storm','Runewitch','Binding','magic',2,195,275,45,1,1.65,10,2.2,'magic','light','net','Rune snare','Roots the target for 2s every 5s. Targets can still attack.','Swarm','ghoul','banshee'),
  recruit('coil','storm','Storm coil','Siege','siege',2,240,400,110,2,3.6,16,1.4,'siege','fortified','splash','Shatterstone','Blasts nearby ground troops for 55% splash damage.','Flyers','owl','ballista'),
  recruit('roc','storm','Storm roc','Air burst','flying',3,295,485,65,2,1.8,8.5,3.05,'magic','light','thunder','Cloudburst','Lightning splashes for 40% damage against air and ground.','Anti-air','archer','gryphon'),
  recruit('tor','storm','Tor','Hero','hero',3,440,1030,63,6,1.45,2.4,2.4,'normal','heavy','cleave','Thunder cleave','Ground enemies near the target take 45% of each hit.','Magic','mage','paladin'),
  recruit('rain','storm','Raincaller','Cleanse','support',2,160,260,20,1,1.6,9.5,2.15,'magic','light','renewal','Cloud balm','Restores 65 HP to a wounded ally every 4s.','Riders','knight','priest'),

  recruit('vigil','oath','Vigil','Bulwark','frontline',1,100,420,23,6,1.35,1.8,1.9,'normal','heavy','shieldwall','High guard','Takes 22% less damage from ranged troop attacks.','Magic','mage','footman'),
  recruit('quarrel','oath','Arbalist','Anti-air','ranged',1,115,205,46,2,1.6,11,2.05,'piercing','light','skyhunter','Silver quarrel','Bolts deal 35% extra damage against flyers.','Riders','ram','archer'),
  recruit('monk','oath','Monk','Duelist','frontline',1,85,265,23,1,.95,1.55,2.65,'normal','medium','ravenous','Siphon','Regains 24% of damage dealt to troops.','Burst','mage','ghoul'),
  recruit('templar','oath','Paladin','War healer','frontline',1,170,480,31,5,1.5,2,2.1,'normal','heavy','renewal','Lay on hands','Heals a wounded ally within 11m for 65 HP every 4s.','Curses','banshee','paladin'),
  recruit('abbess','oath','Abbess','Blessing','support',2,195,270,21,1,1.65,9.5,2.05,'magic','light','beacon','Candlelight','Heals wounded allies within 6m for 55 HP every 7s.','Flankers','raider','priest'),
  recruit('crusader','oath','Crusader','Cavalry','cavalry',2,215,610,50,6,1.45,2.1,3.3,'normal','heavy','charge','Vanguard','After riding 4m, deals 190% damage and stuns for 1s.','Pikes','spearman','knight'),
  recruit('belfry','oath','War bell','Siege','siege',2,220,470,89,3,3.25,14.5,1.5,'siege','fortified','splash','Resonance','Each toll hits nearby ground troops for 55% splash damage.','Air strikes','roc','graveengine'),
  recruit('seraph','oath','Seraph','Air support','flying',3,280,450,47,3,1.55,8.5,2.85,'magic','light','renewal','Angelic grace','Restores 65 HP to a wounded ally every 4s.','Webs','cryptfiend','gryphon'),
  recruit('iselle','oath','Iselle','Hero','hero',3,430,1000,62,7,1.45,2.2,2.35,'normal','heavy','brace','Unbending','Braces to stop charges and deals 55% more damage to cavalry.','Ranged focus','dryad','deathknight'),
  recruit('censor','oath','Inquisitor','Scourge','magic',2,175,255,41,1,1.55,10,2.1,'magic','light','curse','Penance','Reduces enemy damage by 22% for 6s.','Flankers','nightcat','necromancer'),

  recruit('engineer','alliance','Engineer','Sapper','ranged',2,150,300,45,3,1.65,9,2,'piercing','medium','pitch','Hot rivets','Scorches the target for 6/s for 5s and splashes nearby ground foes.','Riders','ram','shaman'),
  recruit('drummer','horde','Drummer','War beat','support',2,145,355,24,2,1.4,7.5,2.3,'normal','medium','bloodlust','War drums','Inspires four allies with 30% haste for 7s and breaks heavy armor.','Long range','archer','grunt'),
  recruit('reaper','undead','Reaper','Finisher','cavalry',2,195,440,45,3,1.2,2.4,3.25,'normal','medium','cleave','Soul scythe','Nearby ground troops take 45% of the main hit.','Braced troops','spearman','banshee'),
];

export const EXPANSION = Object.fromEntries(RECRUITS.map((d,index)=>[d.id,{...d,index}]));

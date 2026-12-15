import { traits } from './traits.js';

// A rig supplies the underlying skeleton and locomotion. Each recruit has
// a separate base trait, combat profile, opening special and Academy path.
function recruit(id,faction,name,role,tier,cost,hp,damage,armor,attackSpeed,range,speed,
  attackType,armorType,ability,counter,rig){
  const {id:abilityId,text}=traits[id];
  return {
    id,faction,name,role,tier,cost,hp,damage,armor,attackSpeed,range,speed,attackType,armorType,
    abilityId,ability,text,counter,rig,model:id,hero:role==='hero',abilityDescription:text,
    canHitAir:role!=='siege' && range>3,
    supply:role==='hero'?6:role==='siege'?5:tier+1,
    targeting:{flanker:role==='cavalry',antiArmor:['stormseer','engineer'].includes(id),
      antiAir:role==='ranged',healer:['druid','rain','templar','seraph'].includes(id),
      heroHunter:['moth','censor'].includes(id),clusterHunter:role==='siege',structureHunter:role==='siege'},
  };
}

export const RECRUITS = [
  recruit('oak','grove','Oakheart','frontline',1,105,450,23,5,1.35,1.9,1.95,'normal','heavy','Deep roots','mage','ironmaw'),
  recruit('dryad','grove','Dryad','ranged',1,115,220,31,1,1.2,10,2.55,'piercing','light','Thorn sap','knight','headhunter'),
  recruit('nightcat','grove','Nightcat','cavalry',1,135,325,31,2,1.05,1.7,3.45,'normal','medium','Wild hunger','spearman','raider'),
  recruit('druid','grove','Druid','support',1,155,240,19,0,1.6,9,2,'magic','light','Green touch','raider','mage'),
  recruit('briarhide','grove','Briarhide','frontline',2,220,735,54,4,1.7,2,2.15,'normal','heavy','Cornered','banshee','raider'),
  recruit('moth','grove','Moth seer','magic',2,175,245,38,1,1.5,10,2.15,'magic','light','Moon dust','ghoul','banshee'),
  recruit('briarshot','grove','Seed hurler','siege',2,225,385,94,2,3.2,15,1.55,'siege','fortified','Burr shell','gryphon','demolisher'),
  recruit('owl','grove','Snow owl','flying',3,265,415,56,2,1.45,9,3.1,'piercing','light','Silent wings','cryptfiend','gryphon'),
  recruit('sylva','grove','Sylva','hero',3,425,755,61,4,1.35,10,2.55,'magic','medium','Star seeds','knight','priest'),
  recruit('spore','grove','Sporecap','frontline',2,130,345,21,1,1.3,1.6,2,'normal','medium','Spore cloud','wyvern','ghoul'),

  recruit('crag','storm','Crag guard','frontline',1,105,405,25,5,1.3,1.8,2,'normal','heavy','Stormhide','mage','footman'),
  recruit('harpoon','storm','Harpooner','ranged',1,120,255,35,2,1.4,10,2.35,'piercing','medium','Sky tether','oak','headhunter'),
  recruit('ram','storm','Ram rider','cavalry',1,165,460,37,4,1.4,2,3.1,'normal','heavy','Horn rush','spearman','knight'),
  recruit('stormseer','storm','Shaman','magic',1,155,220,29,0,1.75,9,2.1,'magic','light','Arc surge','nightcat','shaman'),
  recruit('golem','storm','Golem','frontline',2,250,890,56,6,1.95,2.3,1.75,'normal','heavy','Rockfall','moth','ironmaw'),
  recruit('rune','storm','Runewitch','magic',2,195,275,45,1,1.65,10,2.2,'magic','light','Rune snare','ghoul','banshee'),
  recruit('coil','storm','Storm coil','siege',2,240,400,110,2,3.6,16,1.4,'siege','fortified','Shatterstone','owl','ballista'),
  recruit('roc','storm','Storm roc','flying',3,295,485,65,2,1.8,8.5,3.05,'magic','light','Cloudburst','archer','gryphon'),
  recruit('tor','storm','Tor','hero',3,440,1030,63,6,1.45,2.4,2.4,'normal','heavy','Thunder cleave','mage','paladin'),
  recruit('rain','storm','Raincaller','support',2,160,260,20,1,1.6,9.5,2.15,'magic','light','Cloud balm','knight','priest'),

  recruit('vigil','oath','Vigil','frontline',1,100,420,23,6,1.35,1.8,1.9,'normal','heavy','High guard','mage','footman'),
  recruit('quarrel','oath','Arbalist','ranged',1,115,205,46,2,1.6,11,2.05,'piercing','light','Silver quarrel','ram','archer'),
  recruit('monk','oath','Monk','frontline',1,85,265,23,1,.95,1.55,2.65,'normal','medium','Siphon','mage','ghoul'),
  recruit('templar','oath','Paladin','frontline',1,170,480,31,5,1.5,2,2.1,'normal','heavy','Lay on hands','banshee','paladin'),
  recruit('abbess','oath','Abbess','support',2,195,270,21,1,1.65,9.5,2.05,'magic','light','Candlelight','raider','priest'),
  recruit('crusader','oath','Crusader','cavalry',2,215,610,50,6,1.45,2.1,3.3,'normal','heavy','Vanguard','spearman','knight'),
  recruit('belfry','oath','War bell','siege',2,220,470,89,3,3.25,14.5,1.5,'siege','fortified','Resonance','roc','graveengine'),
  recruit('seraph','oath','Seraph','flying',3,280,450,47,3,1.55,8.5,2.85,'magic','light','Angelic grace','cryptfiend','gryphon'),
  recruit('iselle','oath','Iselle','hero',3,430,1000,62,7,1.45,2.2,2.35,'normal','heavy','Unbending','dryad','deathknight'),
  recruit('censor','oath','Inquisitor','magic',2,175,255,41,1,1.55,10,2.1,'magic','light','Penance','nightcat','necromancer'),

  recruit('engineer','alliance','Engineer','ranged',2,150,300,45,3,1.65,9,2,'piercing','medium','Hot rivets','ram','shaman'),
  recruit('drummer','horde','Drummer','support',2,145,355,24,2,1.4,7.5,2.3,'normal','medium','War drums','archer','grunt'),
  recruit('reaper','undead','Reaper','cavalry',2,195,440,45,3,1.2,2.4,3.25,'normal','medium','Soul scythe','spearman','banshee'),
];

export const EXPANSION = Object.fromEntries(RECRUITS.map((d,index)=>[d.id,{...d,index}]));

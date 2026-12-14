import { part as put } from './model-parts.js';

const dusk='#172337', iron='#566780', silver='#c1d5e0', gold='#ffcc57', linen='#fff0c9';
const sides=[-1,1], half=Math.PI/2;

function sunGuard({head,plume,handL,body},{plate,trim,cloth}){
  // The crossbar runs into the eye slit. Keep the crown flat and reserve
  // the long white crest for the horseman.
  head.length=plume.length=0;
  put(head,'drum',iron,0,.24,.055,1.11,.91,1.03);
  put(head,'armor',plate,0,.55,.012,1.16,.53,1.1);
  put(head,'armor',plate,0,.027,.149,1.13,.58,1.026);
  put(head,'drum',dusk,0,.312,.089,1.19,.184,1.119);
  put(head,'drum',trim,0,.445,.049,1.22,.105,1.19);
  put(head,'drum',trim,0,-.194,.142,1.04,.064,.952);
  put(head,'box',trim,0,.134,.632,.169,.747,.104);
  put(head,'box',trim,0,.634,.514,.158,.48,.098,.42);
  put(head,'rock',gold,0,.434,.696,.185,.19,.11);
  for(const d of sides){
    put(head,'rock',trim,d*.563,.289,.133,.14,.314,.317);
    put(head,'box','#ffdc92',d*.182,.306,.599,.156,.049,.063,0,d*.36,d*.06);
    for(let i=0;i<3;i++)put(head,'box',dusk,d*(.163+i*.095),.018,.625-i*.043,.05,.205-i*.02,.046,0,d*.48);
  }
  put(plume,'armor',trim,0,.046,-.036,.28,.19,.41);
  put(plume,'pinion',cloth,0,.124,-.008,.819,1.065,.215,-.03,half,.15);
  for(const a of handL)if(a.kind!=='armor'){
    a.x*=1.16;a.sx*=1.16;a.y*=1.16;a.sy*=1.16;
  }
  put(body,'sash',cloth,0,-.134,.389,.598,.72,.12);
}

function skylark({head,body,cape,armL,armR,handL},{fabric,trim,cloth}){
  const copper='#d96726',pine='#1f422e';
  // A trailing hood and fletching are readable from above the bow.
  for(const a of head)if(a.kind==='cone'&&a.color===fabric){
    Object.assign(a,{y:.594,z:-.56,sy:1.48,rx:-1.17});
  }
  cape[0].color=pine;
  cape[1].color=cloth;
  cape[2].color=fabric;
  for(const arm of [armL,armR]){
    arm.splice(1);
    put(arm,'armor',pine,0,0,0,.602,.55,.71);
    put(arm,'taper',cloth,0,.1,0,.724,.265,.812);
    put(arm,'armor',fabric,0,.244,0,.572,.231,.674);
  }
  for(const d of sides){
    put(head,'cone','#e2a26b',d*.535,.305,.138,.196,.618,.195,-.55,0,-d*1.29);
    put(head,'leaf',copper,d*.312,.222,.424,.31,.85,.171,-.31,0,-d*.27);
    put(head,'leaf',trim,d*.433,.567,.196,.244,.67,.082,-.64,0,-d*.54);
    put(body,'leaf',fabric,d*.335,.755,.451,.98,.857,.125,0,d*.416,-d*.91);
  }
  for(let i=0;i<4;i++)put(head,'rock',i===3?gold:copper,-.439,.003-.158*i,.384+.037*i,.23,.309,.219);
  for(let i=-1;i<=1;i++)put(body,'leaf',i?'#ffedb5':'#ee6a28',.654+i*.13,1.544-i*i*.111,-.507,.291,.535,.093,0,.786,-.52-.23*i);
  for(const a of handL)if(a.kind==='box'){a.sx*=1.27;a.sz*=1.39;}
}

function pikeguard({head,plume,handL,handR},{trim,plate,cloth}){
  plume.length=0;
  put(plume,'spire',trim,0,.088,0,.21,.25,.19);
  put(head,'taper',iron,0,.47,-.017,1.739,.244,1.702);
  put(head,'drum',trim,0,.364,-.017,1.779,.065,1.73);
  put(head,'armor',iron,0,.589,-.01,1.135,.443,1.125);
  put(head,'box',trim,0,.66,.475,.098,.271,.154,.393);
  for(const d of sides){
    put(head,'sash',iron,d*.477,.086,.029,.186,.714,.678,0,0,d*.137);
    put(head,'fang','#45251b',d*.177,.04,.542,.285,.342,.095,0,d*.25,d*.36);
  }
  // Circular buckler and forked pennant.
  handL.splice(1);
  for(const [z,size,tint] of [[.244,.94,trim],[.303,.824,plate],[.347,.628,cloth],[.419,.355,trim]])
    put(handL,'drum',tint,0,0,z,size,.132,size,half);
  const pennant=handR.find(a=>a.kind==='sash');
  Object.assign(pennant,{sx:.838,sy:.421,z:-.368});
  put(handR,'pinion',gold,0,1.392,-.084,.86,.52,.06,0,half,-.127);
  put(handR,'leaf',silver,0,1.915,0,.723,.985,.121,0,half);
}

function dawnrider({head,plume,horse,beast,tail,handR},{cloth,plate,trim}){
  plume.length=0;
  put(plume,'armor',trim,0,.097,0,.388,.294,.39);
  for(let j=0;j<3;j++)put(plume,'pinion',j===0?linen:j===1?silver:cloth,0,.211-j*.095,.08,1.42-.127*j,1.038,.228,0,half,.107-.19*j);
  for(const a of [...beast,...tail])if(a.color==='#a06b34')a.color=iron;
  for(const d of sides){
    put(head,'leaf',linen,d*.559,.624,-.155,.549,1.174,.16,-.889,d*.35,-d*.39);
    put(horse,'mantle',trim,d*.607,1.419,-.426,1.61,.871,.064,0,half,-d*.01);
    put(horse,'mantle',cloth,d*.657,1.397,-.426,1.528,.786,.055,0,half);
    put(horse,'leaf',linen,d*.728,1.073,-.914,.74,.463,.054,0,half);
    put(beast,'sash',plate,d*.396,.732,.644,.607,.63,.067,-.29,d*1.33);
    put(beast,'pinion',linen,d*.434,.961,.631,1.033,.73,.131,0,half,.548);
  }
  for(const a of handR)if(a.kind==='blade')a.sy*=1.2;
}

function solace({head,body,handR,spark,armL,armR},c){
  const sun='#ffb732';
  c.glow=sun;
  for(const arm of [armL,armR])for(const a of arm)if(a.color===c.plate)a.color=linen;
  for(const a of spark)a.color=sun;
  for(const a of head)if(a.kind==='torus'){a.color=gold;a.z=-.509;}
  for(let i=-4;i<=4;i++){
    const t=i*.476;
    put(head,'pyramid',i%2?c.trim:gold,Math.sin(t)*.91,.556+Math.cos(t)*.902,-.533,.127,i%2?.324:.486,.132,0,0,-t);
  }
  for(const d of sides)put(body,'sash',linen,d*.297,.089,.486,.241,1.29,.123,.011,0,d*.084);
  // A small sun floats in an open coronet.
  handR.splice(5);
  put(handR,'torus',c.trim,0,1.731,0,.783,.783,.71);
  put(handR,'rock',sun,0,1.731,0,.433,.443,.429);
  put(handR,'leaf',gold,0,2.168,0,.395,.529,.091);
}

function tempest({head,handR,body,armL,armR},c){
  // No crown. Silver hair swept straight back over a high collar.
  for(let i=head.length-1;i>=0;i--){
    const a=head[i];
    if(a.kind==='rock'&&a.y>.6 || a.kind==='armor'&&a.color===c.trim)head.splice(i,1);
    else if(a.kind==='cone'&&a.z<0){a.sy=1.62;a.z=-.631;a.rx=-1.22-Math.abs(a.x)*.85;}
    else if(a.kind==='sphere'&&a.y===.26)a.color=c.glow;
  }
  put(head,'cone',linen,0,-.215,.486,.449,1.008,.31,2.86);
  for(const d of sides){
    put(head,'fang',silver,d*.399,.054,.239,.483,.851,.299,.938,0,d*.29);
    put(body,'leaf','#37529a',d*.486,1.121,-.26,.651,1.249,.319,-.438,0,-d*.69);
  }
  for(const arm of [armL,armR])for(const a of arm)if(a.color===c.trim)a.color=silver;
  handR.splice(5);
  put(handR,'bolt','#3154a4',0,1.766,0,1.005,1.354,.262);
  put(handR,'bolt',c.glow,0,1.777,.07,.747,1.21,.318);
  for(const d of sides)put(handR,'leaf',silver,d*.136,1.421,0,.452,.716,.184,0,0,-d*.914);
}

function sunlance({body,weapon,ammo},{plate,cloth,trim}){
  const oak='#7a4225';
  weapon[0].color=oak;
  for(const a of weapon)if(a.kind==='cone'){a.color=iron;a.sy*=1.22;}
  for(const d of sides){
    put(weapon,'box',iron,d*.747,.229,.65,1.598,.313,.278,0,d*.439);
    put(weapon,'box',trim,d*.225,.255,.201,.11,.157,2.86);
    put(body,'sash',cloth,d*.907,.952,-.966,.504,.874,.126,0,d*.69);
    put(body,'box',oak,d*.736,.963,-1.051,.237,1.301,.262);
    put(body,'pyramid',trim,d*.736,1.69,-1.051,.315,.409,.337);
    put(ammo,'leaf',linen,d*.106,0,-1.14,.786,.689,.065,0,d*.344,half);
  }
  ammo[1].color=silver;
  put(ammo,'leaf',plate,0,.02,1.313,.883,1.038,.122,half);
}

function skycrest({body,head,tail,wingL,wingR},{plate,cloth,trim}){
  // The rider and saddle move with the eagle's back.
  body.splice(3);
  put(body,'armor',plate,0,.776,-.207,.789,.813,.678,.147);
  put(body,'drum',iron,0,1.327,-.124,.648,.59,.594);
  put(body,'drum',trim,0,1.37,-.138,.714,.118,.652);
  put(body,'box',dusk,0,1.27,.175,.459,.096,.104);
  put(body,'pinion',trim,0,1.633,-.048,.881,.89,.23,0,half,.245);
  put(body,'mantle',cloth,0,1.042,-.325,.93,1.236,.167,1.359);
  put(head,'fang','#ffaf19',0,.027,1.375,.61,.669,.259,.44);
  for(const d of sides){
    put(body,'armor',trim,d*.367,.93,-.124,.409,.338,.421);
    put(body,'box',plate,d*.36,.757,.087,.235,.229,.71);
    put(head,'pinion',linen,d*.364,.429,.672,.966,.78,.184,.07,half,.297);
    put(head,'pinion','#833926',d*.443,.256,.634,.743,.374,.12,0,half,-.1);
    put(head,'leaf',linen,d*.262,.212,-.085,.76,1.28,.352,-1.175,0,-d*.52);
    put(tail,'leaf',linen,d*.217,.119,-1.05,.712,1.747,.125,-half,0,-d*.23);
  }
  for(const wing of [wingL,wingR])wing.find(a=>a.kind==='box').color=trim;
}

function aldric({head,handR,armL,armR,body},c){
  const fire='#ffa524';
  c.glow=fire;
  // The old king wears a low diadem, with a lion on each shoulder.
  for(let i=head.length-1;i>=0;i--){
    const a=head[i];
    if(a.kind==='leaf'||a.kind==='rock'&&a.y>.616)head.splice(i,1);
    else if(a.kind==='cone'&&a.z>.41)a.color=a.x===0?'#ddd6b4':'#aca086';
  }
  put(head,'leaf',gold,0,.627,.523,.497,.493,.094);
  for(const d of sides){
    const arm=d<0?armL:armR;
    for(let i=arm.length-1;i>=0;i--)if(arm[i].kind==='leaf')arm.splice(i,1);
    put(arm,'armor',c.trim,0,.178,.019,.918,.567,.878);
    put(arm,'rock','#9b5226',d*.186,.107,.374,.654,.745,.465);
    put(arm,'rock',gold,d*.176,.212,.512,.518,.465,.325);
    put(arm,'rock',c.trim,d*.183,.092,.679,.301,.229,.194);
    for(const j of sides)put(arm,'pyramid',gold,d*.189+j*.17,.421,.439,.192,.29,.21,0,0,-j*.34);
    put(body,'sash',c.trim,d*.241,-.142,.448,.325,.981,.151,0,0,d*.15);
  }
  handR.splice(2);
  put(handR,'box',dusk,0,1.042,0,.818,.786,1.246);
  for(const d of sides){
    put(handR,'box',c.trim,0,1.042,d*.531,.903,.872,.17);
    put(handR,'box',iron,0,1.042,d*.629,.763,.707,.078);
    put(handR,'rock',fire,d*.417,1.042,0,.128,.512,.648);
    put(handR,'box',gold,0,1.042,d*.67,.369,.369,.057,0,0,.785);
  }
}

function engineer({body,head,armL,armR,cape},c){
  const brass='#ce7339';
  // A square boiler replaces the long cloak, with two unequal smokestacks.
  cape.length=0;
  put(cape,'box',brass,0,-.35,-.29,1.134,1.08,.641);
  put(cape,'drum',dusk,0,-.336,-.617,.81,.145,.762,half);
  put(cape,'band',c.trim,0,-.334,-.718,.601,.601,.73);
  for(const a of body){
    if(a.kind==='cylinder'&&a.z<0){a.y+=a.x<0?.096:.285;a.z=-.685;a.sx*=1.27;a.sz*=1.27;}
    if(a.kind==='taper'){a.sy*=.62;a.y*=.66;}
  }
  for(const arm of [armL,armR])for(const a of arm)if(a.color===c.plate)a.color=brass;
  put(head,'armor',brass,0,.626,-.095,1.112,.448,1.04);
  put(head,'drum',c.trim,0,.535,.038,1.231,.081,1.24);
}

const sculpts={footman:sunGuard,archer:skylark,spearman:pikeguard,knight:dawnrider,
  priest:solace,mage:tempest,ballista:sunlance,gryphon:skycrest,paladin:aldric,engineer};
export function alliance(id,p,c){
  sculpts[id]?.(p,c);
}

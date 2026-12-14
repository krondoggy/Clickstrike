import { part as put } from './model-parts.js';

const sides=[-1,1], {sin,cos,PI}=Math;
const wax='#fff2d2', crimson='#ae1733', garnet='#58152c', ink='#241929', bronze='#875128';

// An ivory cross has the same silhouette on a shield, the horse cloth and the bell.
function cross(a,color,x,y,z,size,angle=0){
  put(a,'leaf',color,x,y,z,.41*size,size,.041,0,angle);
  put(a,'leaf',color,x,y+.08*size,z,.34*size,.73*size,.049,0,angle,PI/2);
}

function greatHelm(p,{plate,trim,glow},rider){
  const h=p.head,enamel=rider?plate:crimson;
  h.length=0;
  put(h,'drum',enamel,0,.25,0,1.09,1.01,1.12);
  put(h,'drum',trim,0,.35,0,1.14,.29,1.16);
  put(h,'drum',ink,0,.35,0,1.17,.18,1.19);
  put(h,'drum',trim,0,-.23,0,1.13,.08,1.17);
  put(h,'sash',trim,0,.25,.566,.155,1.02,.101);
  for(const d of sides){
    put(h,'leaf',glow,d*.195,.35,.558,.128,.228,.045,0,d*.18,-d*1.43);
    put(h,'box',trim,d*.417,.344,.408,.061,.284,.073,0,d*.723,-d*.41);
    put(h,'box',bronze,d*.506,.01,.19,.08,.212,.049,0,d*.95);
  }
  // Keep the articulated plume joint. The guard wears a low tapering cap,
  // while the mounted knight carries the arched gilded crest.
  const top=p.plume;
  top.length=0;
  put(top,'taper',enamel,0,-.04,0,1.1,.36,1.13);
  put(top,'drum',trim,0,.127,0,.826,.052,.884);
  if(rider){
    put(top,'torus',trim,0,-.28,-.55,1.64,1.63,.72);
    for(let i=-2;i<=2;i++)put(top,'pyramid',trim,.86*sin(i*.54),-.28+.86*cos(i*.54),-.55,.13,.46,.14,0,0,-i*.54);
  }else put(top,'box',trim,0,.16,.027,.162,.092,.856);
}

function pilgrim(p,{trim,plate,glow,fabric},id){
  const h=p.head,queen=id==='iselle',nun=id==='abbess';
  // Rebuild the hood/veil around the original eyes and face.
  const hair=queen?'#e2d5db':nun?'#968385':'#f8eddf';
  for(const m of h)if(m.color==='#af4d28'||m.color==='#331d26')m.color=m.kind==='box'?bronze:hair;
  const face=h.filter(m=>m.color!==trim&&m.color!==glow&&m.color!==fabric);
  h.length=0;
  h.push(...face);
  const veil=queen?hair:nun?wax:crimson;
  put(h,'sphere',veil,0,.35,-.135,1.33,1.17,1.17);
  for(const d of sides){
    put(h,'sash',veil,d*.495,.217,.021,.321,queen?1.76:1.28,.629,-.19,0,d*.175);
    put(h,'leaf',hair,d*.19,.582,.413,.44,.642,.172,.14,0,d*.99);
    put(h,'leaf',queen?trim:veil,d*.268,.616,.344,.434,.769,.244,-.13,0,d*1.107);
  }
  if(queen){
    put(h,'drum',garnet,0,.47,-.616,1.84,.091,1.84,PI/2);
    put(h,'torus',trim,0,.47,-.609,1.89,1.89,1.05);
    for(let i=-3;i<=3;i++){
      const a=.465*i;
      put(h,'pyramid',trim,.956*sin(a),.47+.956*cos(a),-.61,.247,i%2?.42:.584,.26,0,0,-a);
    }
    put(h,'leaf',trim,0,.756,.481,.72,.79,.092);
    put(h,'leaf',crimson,0,.756,.536,.376,.468,.081);
    for(const d of sides)put(h,'cone',wax,d*.485,.129,-.594,.51,1.84,.64,-2.27,0,-d*.357);
  }else if(nun){
    put(h,'torus',trim,0,.384,-.392,1.864,1.864,1.14);
    for(let i=-2;i<=2;i++){
      const x=.893*sin(i*.563),y=.433+.856*cos(i*.563);
      put(h,'facet',wax,x,y+.065,-.392,.143,.357,.145);
      put(h,'leaf',glow,x,y+.325,-.392,.242,.285,.146);
    }
  }else{
    put(h,'cone',crimson,0,.638,-.513,1.06,1.64,1.099,-1.139);
    // The bolt case sits high on the back, opposite the bow arm.
    for(const m of p.body){
      if(m.color==='#71351e'){
        m.color=ink;m.sx=.422;m.sy=1.37;m.sz=.436;m.x=.551;m.y=.851;m.rz=-.409;
      }else if(m.color==='#d9c7a2'){
        m.color=wax;m.sx=.123;m.sy=.659;m.y+=.37;m.x+=.304;
      }
    }
    put(p.body,'facet',trim,.763,1.317,-.53,.471,.165,.471,.13,0,-.409);
    // Preserve both articulated strings and the bolt's release point.
    for(const part of p.handL)if(part.kind==='box'){
      part.sx=.236;part.sz=.196;
      if(part.color!==trim)part.color='#58404a';
    }
    put(p.handL,'box',bronze,0,0,-.323,.227,.199,1.496);
    put(p.handL,'rock',trim,0,0,.352,.368,.507,.289);
    put(p.handL,'leaf',crimson,0,0,.493,.315,.329,.078);
    for(const d of sides)put(p.handL,'fang',plate,0,d*.605,.075,.56,.604,.144,0,PI/2,d<0?PI:0);
  }
}

function monk(p,{glow,cloth,skin,plate}){
  // A single bare shoulder, a long diagonal stole and a rope of dark beads.
  const b=p.body;
  const tunic=b[0];
  tunic.color=plate;
  b.splice(4);
  put(b,'sash',wax,.015,.642,.386,.539,1.156,.166,-.08,0,-.72);
  put(b,'armor',cloth,0,.169,0,.983,.19,.99);
  for(let j=-3;j<=3;j++)put(b,'rock','#633227',j*.146,.682+j*j*.035,.503-j*j*.012,.189,.194,.196);
  for(const d of sides){
    const s=d<0?'L':'R',arm=p['arm'+s],hand=p['hand'+s],elbow=p['elbow'+s];
    arm[1].color=arm[2].color=d>0?wax:skin;
    if(d>0)put(arm,'sash',wax,.154,.016,.218,.489,.531,.132,0,.671);
    elbow[0].color=hand[0].color=crimson;
    elbow[1].color=hand[1].color=garnet;
    hand[0].sx=hand[0].sy=hand[0].sz=.519;
    put(hand,'box',wax,0,.055,.291,.364,.064,.046,0,0,d*.37);
  }
  put(p.head,'leaf',glow,0,.583,.396,.367,.307,.086,-.77);
}

function paladin(p,{plate,trim,glow}){
  const h=p.head,left=p.handL;
  h.length=0;
  put(h,'sphere','#b87252',0,.23,.036,1.009,1.026,.981);
  put(h,'sphere','#4b2827',0,.457,-.119,1.18,.775,1.045);
  put(h,'armor','#442029',0,-.018,.189,1.008,.507,.796);
  for(const d of sides){
    put(h,'cone','#6e3d2d',d*.271,.655,-.181,.476,1.06,.46,-1.917,0,-d*.212);
    put(h,'box',ink,d*.209,.39,.499,.328,.088,.128,0,d*.22,d*.224);
    put(h,'leaf',wax,d*.181,.264,.546,.199,.213,.05,0,0,d*1.34);
    put(h,'rock',bronze,d*.141,.07,.581,.379,.167,.211,0,0,-d*.31);
    put(h,'cone','#5d3229',d*.151,-.097,.4,.584,.835,.454,2.916,0,d*.267);
  }
  put(h,'rock','#de9671',0,.175,.545,.187,.226,.177);
  left.splice(1);
  put(left,'drum',trim,0,.065,.188,1.139,.24,1.139,PI/2);
  put(left,'drum',garnet,0,.065,.317,.936,.075,.936,PI/2);
  cross(left,wax,0,.065,.374,.778);
  for(const d of sides){
    const arm=p[d<0?'armL':'armR'];
    put(arm,'armor',plate,d*.08,.198,0,.85,.476,.908,0,0,-d*.371);
    put(arm,'shield',crimson,d*.267,.183,.401,.432,.496,.084,0,d*.434);
  }
  for(const part of p.handR)if(part.color==='#a8bed0')part.color=plate;
  put(p.handR,'torus',glow,0,1.055,0,1.479,1.479,.81,0,PI/2);
  cross(p.handR,crimson,.403,1.06,0,.618,PI/2);
}

function crusader(p,c){
  greatHelm(p,c,true);
  for(const item of p.beast)if(item.color==='#a06b34'){
    item.color=crimson;
    item.sy*=1.42;
    item.sx*=1.19;
  }
  for(const d of sides){
    put(p.horse,'mantle',crimson,d*.633,1.362,-.146,1.86,.594,.093,0,d*PI/2);
    cross(p.horse,wax,d*.711,1.006,-.689,.472,d*PI/2);
  }
  const r=p.handR;
  r.splice(1);
  put(r,'facet',bronze,0,.671,0,.136,2.55,.136);
  put(r,'leaf',wax,0,1.999,0,.567,.946,.122,0,PI/2);
  put(r,'sail',crimson,0,1.44,0,.919,.74,.079,0,PI/2);
  put(r,'sail',c.trim,0,1.43,0,.638,.623,.087,0,PI/2);
}

function belfry(p,{trim,glow}){
  const b=p.body,bell=p.weapon;
  bell[0].color=bronze;
  put(bell,'drum',trim,0,1.3,0,1.213,.139,1.213);
  put(bell,'drum',trim,0,.48,0,1.412,.089,1.412);
  put(bell,'drum',ink,0,.027,0,1.39,.105,1.39);
  bell[2].y=-.119;
  cross(bell,trim,0,.903,.635,.757);
  for(const d of sides){
    put(b,'box',garnet,d*.418,2.67,0,1.193,.299,.81,0,0,-d*.684);
    put(b,'box',trim,d*.418,2.67,.429,1.165,.105,.081,0,0,-d*.684);
    put(b,'pyramid',trim,d*.813,2.92,0,.223,.651,.269);
    put(b,'sash',crimson,d*.899,1.975,.018,.975,1.35,.108,0,d*PI/2);
    cross(b,wax,d*.972,1.899,.018,.763,d*PI/2);
    cross(bell,glow,d*.62,.854,0,.602,d*PI/2);
  }
  put(b,'rock',glow,0,3.027,.466,.301,.411,.149);
  put(b,'sash',crimson,0,.438,1.546,.91,.925,.095);
  cross(b,wax,0,.394,1.624,.621);
}

function seraph(p,{trim,glow,cloth}){
  const b=p.body,h=p.head;
  b.length=h.length=0;
  put(b,'taper',crimson,0,-.409,0,1.273,1.928,.953);
  put(b,'armor',trim,0,.129,0,1.192,.225,1.038);
  put(b,'sash',cloth,0,-.53,.51,.623,1.708,.092);
  cross(b,wax,0,-.307,.569,.533);
  put(h,'sphere',crimson,0,.632,-.864,1.212,1.245,1.119);
  put(h,'shield',ink,0,.639,-.498,1.013,.989,.332);
  put(h,'shield',trim,0,.61,-.307,.769,.883,.149);
  put(h,'leaf',glow,0,.553,-.212,.321,1.078,.108);
  put(h,'torus',glow,0,.932,-1.056,1.873,1.873,.881);
  for(const d of sides){
    put(b,'taper',wax,d*.846,.038,.22,.453,1.35,.471,-.643,0,d*.87);
    put(b,'rock',trim,d*1.387,-.249,.556,.341,.396,.41);
    put(h,'leaf',crimson,d*.418,.814,-.389,.619,1.198,.283,0,0,d*.583);
    const wing=p[d<0?'wingL':'wingR'],fan=p[d<0?'fanL':'fanR'];
    for(const m of [...wing,...fan])if(m.color==='#9b5730')m.color=wax;
    for(let j=0;j<3;j++)put(b,'pinion',j===0?trim:wax,d*.46,.064-j*.16,-.21,1.986-.13*j,1.236,.171,0,d*.471,d===1?-.502-j*.157:PI+.502+j*.157);
  }
}

function inquisitor(p,{trim,plate}){
  const h=p.head;
  h.length=0;
  put(h,'sphere',garnet,0,.332,-.112,1.398,1.32,1.306);
  put(h,'cone',garnet,0,.698,-.361,1.158,1.371,1.07,-.814);
  put(h,'sphere',ink,0,.201,.289,1.127,1.128,.697);
  for(const d of sides){
    put(h,'leaf','#ff9022',d*.25,.235,.641,.331,.329,.112,0,d*.311,-d*1.159);
    put(h,'leaf',trim,d*.285,.534,.436,.343,.839,.319,-.235,0,d*.871);
    put(h,'sash',crimson,d*.544,.247,.218,.296,1.091,.617,-.217,0,d*.196);
  }
  put(h,'cone',trim,0,.004,.696,.547,1.03,.491,2.379);
  put(h,'leaf',bronze,0,.252,.731,.226,.567,.144,-.241);
  for(const m of p.body.concat(p.cape,p.armL,p.armR))if(m.color===plate)m.color=ink;
  for(const m of p.handR)if(m.y>1.3){m.sx*=1.162;m.sz*=1.162;}
  put(p.handL,'box',ink,0,.237,.184,.645,.771,.167,-.293,.137);
  cross(p.handL,trim,.011,.219,.305,.56);
}

export function oath(id,p,c,spec){
  // Wrap a wide team stripe around each upper arm. The standard narrow
  // shoulder trim is obscured by the tower shield and the Paladin's armour.
  if(p.armL&&id!=='monk'){
    for(const d of sides){
      const band=p[d<0?'armL':'armR'].find(m=>m.color===c.cloth);
      band.sx*=1.159;
      band.sz*=1.216;
      band.y=id==='templar'?-.081:.072;
      band.sy=.256;
    }
  }
  if(id==='vigil'){
    greatHelm(p,c,false);
    const left=p.handL;
    left.splice(1);
    for(const [color,z,size] of [[ink,.217,1.1],[c.trim,.299,1],[wax,.373,.878]]){
      put(left,'arch',color,0,0,z,1.113*size,1.621*size,.13);
    }
    cross(left,crimson,0,.031,.451,1.112);
  }else if(id==='quarrel'||id==='abbess'||id==='iselle'){
    pilgrim(p,c,id);
    if(id==='abbess'){
      // Replace the shared priest's oversized gem with a slender votive flame.
      p.handR.splice(5);
      put(p.handR,'taper',c.trim,0,1.399,0,.451,.375,.451,PI);
      put(p.handR,'leaf',c.glow,0,1.827,0,.665,.738,.294);
    }else if(id==='iselle'){
      for(const m of p.beast.concat(p.tail))if(m.color===c.glow)m.color='#e7d9d1';
      for(const d of sides)put(p.beast,'leaf',c.trim,d*.338,1.183,.597,.551,1.205,.115,-.775,0,-d*.622);
    }
  }else if(id==='monk')monk(p,c);
  else if(id==='templar')paladin(p,c);
  else if(id==='crusader')crusader(p,c);
  else if(id==='belfry')belfry(p,c);
  else if(id==='seraph')seraph(p,c);
  else if(id==='censor')inquisitor(p,c);
}

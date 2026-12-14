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
  put(h,'drum',trim,0,.35,0,1.14,.348,1.16);
  put(h,'drum',ink,0,.35,0,1.17,.229,1.19);
  put(h,'drum',trim,0,-.23,0,1.13,.08,1.17);
  put(h,'sash',trim,0,.25,.566,.155,1.02,.101);
  for(const d of sides){
    put(h,'leaf',glow,d*.223,.35,.563,.161,.314,.077,0,d*.18,-d*1.43);
    put(h,'box',trim,d*.417,.344,.408,.061,.284,.073,0,d*.723,-d*.41);
    put(h,'shield',rider?garnet:trim,d*.528,.071,.087,.436,.52,.085,0,d*PI/2);
  }
  // Keep the articulated plume joint. The guard wears a low tapering cap,
  // while the mounted knight carries the arched gilded crest.
  const top=p.plume;
  top.length=0;
  put(top,'taper',enamel,0,-.04,0,1.1,.36,1.13);
  put(top,'drum',trim,0,.127,0,.826,.052,.884);
  if(rider){
    // A swept horsehair crest reads across the lane, even in profile.
    put(top,'arch',trim,0,.144,-.065,.833,.429,.205,0,PI/2);
    for(let i=0;i<4;i++)put(top,'rock',i===3?garnet:crimson,0,.467-i*i*.041,-.046-i*.286,.443,.873,.592,-.224-i*.52);
  }else{
    put(top,'box',trim,0,.16,.027,.162,.092,.856);
    put(top,'box',trim,0,.16,.115,.778,.092,.162);
  }
}

function pilgrim(p,{trim,plate,glow,fabric},id){
  const h=p.head,queen=id==='iselle',nun=id==='abbess';
  // Rebuild the hood/veil around the original eyes and face.
  const hair=queen?'#e2d5db':nun?'#968385':'#f8eddf';
  for(const m of h)if(m.color==='#af4d28'||m.color==='#331d26')m.color=m.kind==='box'?bronze:hair;
  const face=h.filter(m=>m.color!==trim&&m.color!==glow&&m.color!==fabric);
  for(const m of face){
    if(m.kind==='box'&&m.color===bronze){
      m.color=queen?'#663738':'#532839';
      m.rz*=nun?.22:.743;
      m.y+=.012;
    }
    if(m.kind==='sphere'&&m.z>.43){m.sx*=1.131;m.sy*=1.159;}
  }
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
    put(h,'drum',crimson,0,.47,-.616,1.84,.091,1.84,PI/2);
    put(h,'torus',trim,0,.47,-.609,1.89,1.89,1.05);
    for(let i=-3;i<=3;i++){
      const a=.465*i;
      put(h,'pyramid',trim,.956*sin(a),.47+.956*cos(a),-.61,.276,i%2?.42:.584,.26,0,0,-a);
    }
    put(h,'leaf',trim,0,.756,.481,.72,.79,.092);
    put(h,'leaf',crimson,0,.756,.536,.376,.468,.081);
    for(const d of sides)put(h,'rock',hair,d*.485,.129,-.654,.728,1.786,.841,-2.27,0,-d*.357);
  }else if(nun){
    put(h,'torus',trim,0,.384,-.392,1.864,1.864,1.14);
    put(h,'brow',trim,0,.761,.304,1.045,.308,.152,-.145);
    for(let i=-2;i<=2;i++){
      const x=.893*sin(i*.563),y=.433+.856*cos(i*.563);
      put(h,'facet',wax,x,y+.065,-.392,.143,.357,.145);
      put(h,'rock',glow,x,y+.325,-.392,.158,.319,.178);
    }
  }else{
    put(h,'taper',crimson,0,.58,-.433,1.128,.781,.874,-1.13);
    put(h,'cone',garnet,0,.599,-.929,.75,.913,.642,-1.924);
    // The bolt case sits high on the back, opposite the bow arm.
    for(const m of p.body){
      if(m.color==='#71351e'){
        m.color=ink;m.sx=.422;m.sy=1.37;m.sz=.436;m.x=.551;m.y=.851;m.rz=-.409;
      }else if(m.color==='#d9c7a2'){
        m.color=m.x>.54?crimson:wax;m.sx=.098;m.sy=.667;
        m.y+=.364;m.x+=.355;m.rz*=1.51;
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
    for(const d of sides){
      put(p.handL,'fang',plate,0,d*.605,.075,.56,.604,.144,0,PI/2,d<0?PI:0);
      put(p.handL,'box',plate,d*.311,.013,.29,.693,.157,.171,0,d*.257);
    }
  }
}

function monk(p,{glow,cloth,skin,plate}){
  // A single bare shoulder, a long diagonal stole and a rope of dark beads.
  const b=p.body;
  b[0].color=plate;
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
    hand[0].sx=.494;hand[0].sy=.478;hand[0].sz=.563;
    put(hand,'box',wax,0,.055,.291,.364,.064,.046,0,0,d*.37);
    put(hand,'rock',skin,-d*.211,.049,.218,.178,.187,.267);
    put(arm,'sash',crimson,d*.194,-.069,-.253,.298,.891,.09,1.167,0,-d*.199);
  }
  put(p.head,'torus',glow,0,.549,.389,.301,.287,.233,-.816);
  put(p.head,'box',wax,0,.55,.384,.063,.456,.041,-.796);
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
    put(h,'leaf',wax,d*.196,.27,.54,.238,.251,.05,0,0,d*1.34);
    put(h,'box',ink,d*.183,.269,.574,.089,.103,.054);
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
  put(p.handR,'rock',trim,0,1.055,0,1.012,1.191,1.053);
  put(p.handR,'leaf',glow,0,1.655,0,.383,.421,.183);
  cross(p.handR,crimson,.403,1.06,0,.618,PI/2);
}

function crusader(p,c){
  greatHelm(p,c,true);
  for(const item of p.beast)if(item.color==='#a06b34'){
    item.color=garnet;
    item.sy*=1.11;
    item.sx*=1.36;
  }
  for(const d of sides){
    put(p.horse,'mantle',crimson,d*.633,1.422,-.07,2.035,.691,.093,0,d*PI/2);
    cross(p.horse,wax,d*.711,1.029,-.747,.502,d*PI/2);
    put(p.beast,'shield',c.plate,d*.353,.488,.261,.755,.846,.111,-.313,d*PI/2);
    put(p.beast,'leaf',crimson,d*.404,.503,.261,.474,.516,.086,-.313,d*PI/2);
  }
  const r=p.handR;
  r.splice(1);
  // Carry the standard outside the rider's shoulder so it never hides the visor.
  put(r,'facet',bronze,.209,.725,0,.147,2.721,.147,0,0,-.281);
  put(r,'rock',wax,.594,2.061,0,.24,1.045,.516,0,0,-.281);
  put(r,'sail',crimson,.463,1.552,0,1.181,1.063,.079,0,PI/2);
  put(r,'sail',c.trim,.462,1.561,0,.792,.698,.095,0,PI/2);
}

function belfry(p,{trim,glow}){
  const b=p.body,bell=p.weapon;
  bell[0].color=bronze;
  put(bell,'drum',trim,0,1.3,0,1.213,.139,1.213);
  put(bell,'drum',trim,0,.48,0,1.412,.089,1.412);
  put(bell,'drum',ink,0,.027,0,1.39,.105,1.39);
  bell[2].y=-.119;
  cross(bell,trim,0,.903,.635,.757);
  put(b,'box',bronze,0,2.489,0,.389,.558,.404);
  for(const d of sides){
    put(b,'box',garnet,d*.418,2.67,0,1.193,.299,.81,0,0,-d*.684);
    put(b,'box',trim,d*.418,2.67,.429,1.165,.105,.081,0,0,-d*.684);
    put(b,'pyramid',trim,d*.813,2.924,0,.361,.841,.362);
    put(b,'sash',crimson,d*.899,1.975,.018,.975,1.35,.108,0,d*PI/2);
    cross(b,wax,d*.972,1.899,.018,.763,d*PI/2);
    cross(bell,glow,d*.62,.854,0,.602,d*PI/2);
    for(const side of ['F','B']){
      const wheel=p['wheel'+(d>0?'R':'L')+side];
      wheel[0].color=garnet;
      wheel[1].color=bronze;
    }
  }
  put(b,'rock',glow,0,3.027,.466,.301,.411,.149);
  put(b,'sash',crimson,0,.438,1.546,.91,.925,.095);
  cross(b,wax,0,.394,1.624,.621);
}

function seraph(p,{trim,glow,cloth}){
  const b=p.body,h=p.head;
  b.length=h.length=0;
  // Keep the original wing span and enlarge the figure within it. Broad
  // trailing feathers give the four-wing silhouette depth when seen edge-on.
  // The back panel rides the tail joint. Trail it behind the robe throughout
  // the beat, clear of the embroidered tabard at the front.
  const mantle=p.tail[0];
  mantle.rx=.431;mantle.z=.196;mantle.sy=1.775;mantle.sx=1.467;
  put(b,'taper',crimson,0,-.574,-.1,1.611,2.64,1.214,.155);
  put(b,'armor',trim,0,.15,0,1.43,.267,1.258);
  put(b,'sash',cloth,0,-.694,.54,.891,2.063,.112,.099);
  cross(b,wax,0,-.397,.649,.819);
  put(h,'sphere',crimson,0,.84,-.864,1.633,1.696,1.429);
  put(h,'shield',ink,0,.918,-.388,1.306,1.219,.478);
  put(h,'shield',trim,0,.84,-.123,1.037,1.203,.195);
  put(h,'leaf',glow,0,.732,.012,.446,1.278,.191);
  put(h,'torus',glow,0,1.165,-1.185,2.349,2.377,1.25);
  for(const d of sides){
    put(b,'taper',wax,d*.933,.038,.389,.532,1.47,.511,-.951,0,d*.809);
    put(b,'rock',trim,d*1.432,-.231,.846,.367,.449,.513);
    put(h,'leaf',crimson,d*.533,1.077,-.221,.887,1.527,.378,0,0,d*.583);
    put(h,'leaf',ink,d*.253,.915,-.002,.187,.36,.053,0,0,-d*1.24);
    const wing=p[d<0?'wingL':'wingR'],fan=p[d<0?'fanL':'fanR'];
    for(const m of [...wing,...fan])if(m.kind==='pinion'){
      if(m.color==='#9b5730')m.color=wax;
      m.sy*=1.24;
      m.rx+=.367;
      m.y+=.53*m.z;
    }
    for(let j=0;j<4;j++)put(b,'pinion',j===0?trim:wax,d*.424,-.15-j*.179,-.399,2.197-.18*j,1.912,.239,.159,d*.75,d===1?-.491-j*.174:PI+.491+j*.174);
  }
}

function inquisitor(p,{trim,plate}){
  const h=p.head;
  h.length=0;
  put(h,'sphere',garnet,0,.332,-.112,1.398,1.32,1.306);
  put(h,'cone',garnet,0,.698,-.361,1.158,1.371,1.07,-.814);
  put(h,'sphere',ink,0,.201,.289,1.127,1.128,.697);
  for(const d of sides){
    put(h,'leaf','#ff9022',d*.25,.281,.706,.314,.357,.125,0,d*.311,-d*1.159);
    put(h,'leaf',trim,d*.285,.534,.436,.343,.839,.319,-.235,0,d*.871);
    put(h,'sash',crimson,d*.544,.247,.218,.296,1.091,.617,-.217,0,d*.196);
  }
  put(h,'cone',trim,0,-.083,.781,.563,1.105,.577,2.387);
  put(h,'leaf',bronze,0,.089,.871,.328,.545,.171,-.731);
  for(const m of p.body.concat(p.cape,p.armL,p.armR))if(m.color===plate)m.color=ink;
  for(const m of p.handR)if(m.y>1.3){
    m.sx*=1.162;m.sz*=1.162;
    if(m.color===plate)m.color=bronze;
  }
  put(p.handL,'box',ink,0,.237,.184,.645,.771,.167,-.293,.137);
  put(p.handL,'box',wax,0,.239,.091,.593,.69,.106,-.293,.137);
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
    for(const m of p.handR)if(m.kind==='blade'){
      m.sy*=.899;
      m.sx*=1.281;
    }
  }else if(id==='quarrel'||id==='abbess'||id==='iselle'){
    pilgrim(p,c,id);
    if(id==='abbess'){
      // Replace the shared priest's oversized gem with a slender votive flame.
      p.handR.splice(5);
      put(p.handR,'taper',c.trim,0,1.399,0,.451,.375,.451,PI);
      put(p.handR,'leaf',c.glow,0,1.827,0,.665,.738,.294);
    }else if(id==='iselle'){
      for(const m of p.beast.concat(p.tail))if(m.color===c.glow)m.color='#e7d9d1';
      for(const m of p.horse)if(m.kind==='sphere')m.color='#281b30';
      for(const d of sides){
        put(p.beast,'leaf',c.trim,d*.33,1.022,.604,.596,1.084,.142,-.775,0,-d*.622);
        put(p.horse,'leaf',c.trim,d*.518,1.108,.923,1.067,.965,.132,0,d*.892,-d*.229);
        put(p.horse,'leaf',crimson,d*.587,1.108,.99,.579,.659,.109,0,d*.892,-d*.229);
      }
      for(const m of p.handR)if(m.kind==='blade')m.sx*=1.242;
    }
  }else if(id==='monk')monk(p,c);
  else if(id==='templar')paladin(p,c);
  else if(id==='crusader')crusader(p,c);
  else if(id==='belfry')belfry(p,c);
  else if(id==='seraph')seraph(p,c);
  else if(id==='censor')inquisitor(p,c);
}

import {part as put} from './model-parts.js';

// Stormkin share blue skin, pale winter fur and hammered copper. Recut the
// common outfits in joint space so the big shapes survive the compact bake.
const sides=[-1,1], dark='#191e32', snow='#f3eddc', slate='#425778', ice='#80ccfa';
const half=Math.PI/2, silver='#a8bed0', bronze='#e49a52', night='#162848';

function face(h,c,brow,eyes=snow){
  const broad=['crag','ram','tor','stormseer'].includes(c.model);
  const size=broad?1.11:1;
  h.length=0;
  put(h,'sphere',c.skin,0,.23,0,.97*size,1.01,.99);
  put(h,'facet',c.skin,0,.06,.125,.816*size,.466,.73);
  put(h,'rock','#85add4',0,.164,.518,broad?.285:.181,broad?.26:.211,broad?.226:.142);
  if(!broad)put(h,'box','#38314b',0,.019,.468,.212,.059,.055);
  for(const d of sides){
    put(h,'rock',c.skin,d*.444*size,.197,.043,.192,.332,.204);
    put(h,'rock',dark,d*.204*size,.262,.457,.373,.239,.147,0,d*.29,d*.18);
    put(h,'box',eyes,d*.204*size,.25,.512,.251,.096,.048,0,d*.27,d*.145);
    if(eyes===snow)put(h,'box',night,d*.165,.246,.546,.092,.095,.03);
    put(h,'rock',brow,d*.223*size,.376,.47,.464,.157,.157,0,d*.23,d*.295);
  }
}

function beard(h,color,band,length=1){
  const shade=color===snow?'#a6b6ce':'#0c1726';
  put(h,'rock',shade,0,-.147,.293,1.184,.871,.581);
  put(h,'cone',color,0,-.344*length,.442,.536,.825*length,.429,2.915);
  for(const d of sides){
    put(h,'rock',color,d*.215,.028,.539,.603,.201,.273,0,0,-d*.368);
    put(h,'cone',color,d*.249,-.361*length,.447,.388,.849*length,.363,2.89,0,d*.08);
    put(h,'facet',band,d*.249,-.352*length,.451,.289,.098,.286,-.248,0,d*.08);
  }
}

function shoulders(p,c,spec){
  // Winter pelts on exposed shoulders, split bronze pauldrons for the guard.
  for(const d of sides){
    const arm=d<0?p.armL:p.armR;
    const guard=c.model==='crag'||c.model==='ram',king=c.model==='tor';
    const w=king?.896:guard?.774:spec.caster?.638:.674;
    arm.length=1;
    put(arm,'armor',king?'#ffcc57':c.trim,0,-.025,0,w,.315,w*1.05,0,0,-d*.225);
    put(arm,'armor',c.cloth,0,.086,0,w*1.036,.329,w*1.124,0,0,-d*.225);
    if(guard){
      put(arm,'facet',slate,0,.212,0,w,.245,w,0,0,-d*.225);
      put(arm,'box',bronze,0,.306,0,.194,.151,.727,0,0,-d*.225);
    }else{
      put(arm,'rock',snow,-d*.046,.208,.023,w*1.115,.434,w*1.247,0,0,-d*.27);
      for(let j=-1;j<=1;j++)put(arm,'cone',j===0?snow:'#d3d4ce',d*w*.382,.194,.044+.19*j,
        .259,j?.471:.602,.233,-.538*j,0,-d*(king?1.759:1.19));
    }
  }
}

function ram(p,c){
  const {beast:h,horse:b}=p;
  // Short, broad snout, fleece, and horns that curl forward under the ears.
  h.length=p.tail.length=0;
  b[0].sy=1.42;
  b[0].sx=1.49;
  put(p.tail,'rock',snow,0,-.12,-.232,.535,.627,.523);
  put(h,'sphere',snow,0,.316,.226,1.42,1.65,1.22,.297);
  put(h,'armor','#e2cfb6',0,.472,.747,.87,.867,1.086,.76);
  put(h,'armor',dark,0,.29,1.216,.51,.254,.321,.36);
  put(h,'cone',snow,0,-.113,.949,.578,.937,.458,3.01);
  for(const d of sides){
    put(h,'rock',dark,d*.317,.59,1.019,.241,.199,.203);
    put(h,'box',c.glow,d*.328,.592,1.091,.13,.077,.074,0,d*.558,d*.32);
    put(h,'rock',snow,d*.27,.723,.953,.597,.29,.261,0,d*.436,d*.3);
    put(h,'cone','#e3dac1',d*.159,-.049,.87,.412,.828,.462,3.18,0,d*.238);
    for(let j=0;j<9;j++){
      const a=j*.693,r=.565-.026*j,w=.497-.034*j;
      put(h,'facet',j%3===0?'#efb169':j%2?c.trim:'#925634',d*(.466+.057*j),.559+r*Math.cos(a),.609-r*Math.sin(a),
        w,r*.914,w,half-a-.124,0,d*.17);
    }
    for(let j=0;j<3;j++)put(b,'cone',snow,d*(.494-j*.135),.952,.809+j*.081,.51,1.1,.52,2.84,0,d*.21);
  }
  face(p.head,c,dark);
  beard(p.head,night,c.trim,.852);
  put(p.head,'armor',c.plate,0,.532,-.07,1.13,.571,1.06);
  put(p.head,'facet',c.trim,0,.503,-.02,1.23,.131,1.13);
  p.plume.length=0;
  put(p.plume,'sash',c.cloth,0,-.137,-.691,.419,1.23,.136,.981);
  put(p.plume,'rock',c.glow,0,-.194,.49,.285,.333,.183);
}

function roc(p,c){
  const {head:h,tail:t}=p;
  // A hooked gold beak and swept, white head lead into a midnight wing.
  t.length=0;
  for(let j=-2;j<=2;j++)put(t,'pinion',j%2?ice:'#264881',0,.024*j,0,2.04-.18*Math.abs(j),1.57,.099,half,0,-half+.221*j);
  // Shape the beak down from the brow and give the claws curled dark tips.
  h.splice(1,3);
  put(h,'taper',dark,0,.022,.976,.542,.627,.295,1.774);
  put(h,'taper','#ffc446',0,.123,.989,.582,.722,.428,1.885);
  put(h,'cone','#da7c21',0,-.096,1.255,.303,.537,.288,3.305);
  for(const claw of p.body.filter(piece=>piece.color==='#ec9625')){
    claw.sy=.536;claw.sx=claw.sz=.166;
    put(p.body,'cone',slate,claw.x,-.892,.68,.152,.353,.134,3.38);
  }
  for(const d of sides){
    const s=d===1?'R':'L',fan=p['fan'+s],wing=p['wing'+s];
    put(h,'brow',dark,d*.318,.426,.726,.576,.231,.126,0,d*.56,d*.225);
    put(h,'rock',c.glow,d*.403,.325,.756,.195,.123,.146,0,d*.52,d*.22);
    for(let j=0;j<3;j++)put(h,'cone',snow,d*.368,.311-j*.202,.044,.473,1.341,.49,-1.03-j*.375,0,-d*.28);
    wing[0].color='#36527d';
    for(const part of wing)if(part.kind==='pinion'&&part.color!==c.cloth)part.color='#20335c';
    fan.length=0;
    for(let j=0;j<6;j++){
      const a=-.206*j,length=1.979-j*.108;
      put(fan,'pinion',j%2?ice:c.glow,-.125,.052-j*.019,.412-j*.121,length,1.41,.132,half,0,a);
      put(fan,'pinion',j%2?'#335592':'#172853',-.148,.057-j*.019,.412-j*.121,length*(j%2?.907:.769),1.57,.162,half,0,a);
    }
  }
}

function coil(p,c){
  const w=p.weapon;
  // Three copper windings and paired lightning conductors on the carriage.
  w.length=0;
  put(w,'facet',c.plate,0,.24,.12,1.26,2.47,1.26,half);
  put(w,'facet',dark,0,.24,1.37,.956,.066,.956,half);
  put(w,'torus',c.glow,0,.24,1.406,.827,.827,.687);
  for(let j=0;j<3;j++){
    put(w,'armor',c.trim,0,.24,1.26-.79*j,1.474,.308,1.474,half);
    put(w,'cylinder',c.glow,0,.24,1.054-.79*j,1.353,.134,1.353,half);
  }
  for(const d of sides){
    put(p.body,'box',bronze,d*.689,.601,1.125,.172,.674,.215,.574);
    put(p.body,'box',c.plate,d*.935,.813,0,.302,.212,2.348);
    put(p.body,'facet',c.plate,d*.866,1.254,-.799,.401,1.416,.431,-.222,0,-d*.216);
    put(p.body,'facet',c.trim,d*.994,1.863,-.935,.498,.285,.525,-.222,0,-d*.216);
    put(p.body,'rock',c.glow,d*1.049,2.16,-1.01,.415,.714,.427);
    put(p.body,'box',c.trim,d*.525,1.58,-.874,.957,.203,.209,-.147,0,d*.435);
  }
  // Leave the bolt of the shared crest raised above the team enamel.
  put(p.body,'shield',c.trim,0,.458,1.399,.937,.925,.204);
  put(p.body,'shield',c.cloth,0,.458,1.511,.82,.799,.027);
  p.ammo[0].z=.991;
  p.ammo[0].sx=p.ammo[0].sy=.442;
}

export function storm(id,p,c,spec){
  const {trim,cloth,glow,plate}=c,{head:h,body:b,handR:r,handL:l}=p;
  if(p.armL&&id!=='golem')shoulders(p,c,spec);
  if(id==='ram')return ram(p,c);
  if(id==='roc')return roc(p,c);
  if(id==='coil')return coil(p,c);
  if(id==='golem'){
    h.length=0;
    // Replace the exposed shards left by the original shoulder rig.
    for(let i=b.length-1;i>=0;i--)if(b[i].color===glow&&b[i].kind==='rock'&&b[i].y>1)b.splice(i,1);
    put(h,'facet',dark,0,.114,.05,.994,.841,1.069);
    put(h,'armor',slate,0,.461,.076,1.194,.538,1.105);
    put(h,'leaf',trim,0,.47,.635,.316,.454,.127);
    for(const d of sides)put(h,'box',glow,d*.211,.166,.593,.303,.119,.119,0,d*.23,d*.216);
    put(h,'shield',slate,0,-.087,.56,.605,.325,.173);
    // Broken stone shelves around the buried core. Keep the team armbands.
    for(const d of sides){
      const hand=d<0?l:r;
      hand.length=0;
      put(hand,'armor',trim,0,0,-.08,.915,.906,.258,half);
      for(let j=-1;j<=1;j++)put(hand,'rock',j?ice:glow,j*.244,.024,.293,.458,1.032-.118*Math.abs(j),.805,.18);
      put(hand,'rock','#5780ae',-d*.402,.044,.234,.323,.521,.566,-.406,0,d*.344);
      put(b,'facet',dark,d*.833,1.181,-.01,1.185,.645,1.28,0,0,-d*.317);
      put(b,'facet',cloth,d*1.264,1.208,-.014,.644,.801,1.059,0,0,-d*.317);
      put(b,'box',trim,d*.886,1.532,-.034,.281,.241,1.116,0,0,-d*.317);
      put(b,'armor',slate,d*1.21,1.534,-.027,.833,.437,1.154,0,0,-d*.24);
      put(b,'rock',ice,d*.668,1.29,.554,.132,.53,.173,0,0,-d*.411);
      const boot=d<0?p.bootL:p.bootR;
      boot.length=0;
      put(boot,'armor',slate,0,.032,.015,.648,.393,.865);
      put(boot,'facet',dark,0,-.061,0,.635,.159,.865);
    }
    return;
  }
  if(id==='crag'){
    face(h,c,snow,glow);
    beard(h,snow,trim);
    put(h,'facet',plate,0,.569,-.028,1.234,.405,1.15);
    p.plume.length=0;
    for(let j=-1;j<=1;j++)put(p.plume,'box',j?slate:trim,j*.359,-.06,-.044,.317,j?.404:.566,.952,0,0,-j*.384);
    put(p.plume,'facet',trim,0,-.228,.036,1.428,.143,1.213);
    put(p.plume,'shield',bronze,0,-.011,.465,.343,.455,.12);
    put(p.plume,'rock',glow,0,.013,.53,.183,.237,.083);
    // A rectangular basalt wall with a battlement rim.
    for(const piece of l)if(piece.kind==='shield'){
      piece.kind='box';piece.sx*=1.17;piece.sy*=1.36;
    }
    for(const d of sides)for(const end of sides)put(l,'box',bronze,d*.526,end*.553,.369,.166,.35,.148,0,0,d*end*.733);
    for(const piece of l)if(piece.kind!=='armor')piece.y-=.113;
  }
  if(id==='harpoon'){
    const hair='#d5521e';
    face(h,c,dark);
    for(let j=0;j<5;j++)put(h,'cone',j%2?hair:'#f17832',0,.794-j*.095,-.1-j*.117,.594,1.174,.59,-.761-j*.239);
    for(const d of sides){
      put(h,'band',trim,d*.449,.103,.093,.271,.342,.29);
      for(let j=0;j<4;j++)put(h,'rock',j===2?trim:hair,d*.393,.334-j*.269,-.268-j*.087,.338,.49,.411);
    }
    p.dart[1].sx=.378;
    for(const d of sides)put(p.dart,'fang',ice,d*.104,1.855,0,.366,.633,.169,0,d<0?Math.PI:0,d*.606);
    put(p.dart,'rock',glow,0,1.736,.099,.127,.407,.105);
  }
  if(id==='stormseer'){
    face(h,c,snow,glow);
    beard(h,snow,trim,1.233);
    put(h,'sphere',snow,0,.684,-.083,1.248,.613,1.267);
    put(h,'taper','#ffc55f',0,.706,.518,.352,.419,.261,1.798);
    put(h,'cone','#de8532',0,.616,.698,.209,.251,.174,2.91);
    for(const d of sides){
      put(h,'rock',dark,d*.321,.724,.383,.233,.142,.194,0,d*.327,d*.371);
      put(h,'rock',glow,d*.321,.729,.451,.146,.084,.116,0,d*.327,d*.371);
      for(let j=0;j<4;j++)put(h,'pinion',j===1?trim:j===3?slate:snow,d*.307,.737-j*.136,-.033,1.253,.979,.152,0,half,-.303-j*.224);
      put(r,'pinion',trim,0,1.733,0,.722,1.169,.128,0,d<0?Math.PI:0,.326);
    }
  }
  if(id==='rune'){
    face(h,c,dark,glow);
    // Bald, painted head framed by a broken arc of levitating runestones.
    for(const piece of b)if(piece.color===c.fabric)piece.color='#694293';
    for(let i=b.length-1;i>=0;i--)if(b[i].kind==='rock'&&b[i].color===glow&&b[i].sy===.56)b.splice(i,1);
    for(let j=-3;j<=3;j++){
      const a=.489*j;
      put(h,'rock',j%2?ice:glow,1.109*Math.sin(a),.217+1.021*Math.cos(a),-.296+.112*Math.abs(j),
        .305,j%2?.449:.59,.301,0,0,-a);
      if(j%2===0)put(h,'bolt','#366290',1.109*Math.sin(a),.217+1.021*Math.cos(a),-.163+.112*Math.abs(j),
        .179,.301,.041,0,0,-a);
    }
    for(const d of sides){
      put(h,'band',trim,d*.47,.059,.026,.274,.346,.288);
      put(h,'bolt',snow,d*.244,.104,.462,.16,.244,.038,0,d*.335);
    }
    put(h,'leaf',snow,0,.471,.454,.234,.306,.049,-.523);
  }
  if(id==='tor'){
    face(h,c,night,glow);
    const gold='#ffcc57';
    beard(h,night,gold,1.145);
    put(h,'armor',dark,0,.295,-.357,1.246,1.277,.954);
    put(h,'facet',gold,0,.54,-.056,1.311,.199,1.204);
    put(h,'armor',night,0,.789,-.468,.787,.586,.805,-.597);
    put(h,'rock',glow,0,.661,.584,.167,.296,.11);
    for(let j=-1;j<=1;j++)put(h,'rock',gold,j*.272,.674,.439,.336,j?.547:.941,.307,0,0,-j*.417);
    for(const d of sides){
      put(h,'taper',gold,d*.678,.564,.173,.413,.651,.423,0,0,-d*1.17);
      put(h,'cone',gold,d*.942,.877,.168,.347,.767,.377,.134,0,d*.291);
      put(h,'cone',dark,d*.429,.041,-.637,.593,1.646,.604,-2.389,0,d*.273);
      put(h,'rock',dark,d*.381,-.276,.413,.373,1.173,.351);
      put(h,'facet',gold,d*.381,-.481,.415,.316,.113,.301);
    }
    l.length=1;
    put(l,'armor',gold,0,-.033,0,.598,.578,.615);
    put(l,'rock',glow,0,-.04,.341,.272,.358,.112);
    for(const piece of r){
      if(piece.color===trim)piece.color=gold;
      if(piece.kind==='box'&&piece.color===plate)piece.kind='armor';
    }
    for(const d of sides)put(r,'bolt',glow,d*.387,1.065,0,.439,.528,.063,0,d*half);
  }
  if(id==='rain'){
    face(h,c,dark);
    for(const piece of b)if(piece.color===c.fabric)piece.color='#1d9182';
    put(h,'sphere',dark,0,.421,-.224,1.226,.967,1.07);
    put(h,'armor',trim,0,.493,-.009,1.153,.115,1.067);
    put(h,'rock',glow,0,.564,.532,.276,.341,.168);
    for(const d of sides){
      put(h,'rock',ice,d*.658,.637,0,.416,1.139,.469,0,0,-d*1.249);
      put(h,'cone',glow,d*1.092,.911,0,.309,.687,.365,0,0,-d*.386);
      put(h,'rock',night,d*.386,.033,-.286,.679,1.79,.649,.378);
      for(let j=0;j<4;j++)put(h,'rock',j===2?bronze:j%2?slate:night,d*(.393+j*.019),.061-j*.197,.266-j*.029,.214,.349,.287);
      put(h,'band',trim,d*.469,.106,.311,.233,.297,.255);
    }
    l.length=1;
    put(l,'rock',glow,-.14,.349,.122,.332,.391,.333);
    put(l,'cone',ice,-.14,.499,.122,.307,.409,.328);
    put(r,'torus',silver,0,1.767,0,1.116,1.314,.973);
  }
}

import {part as put} from './model-parts.js';

// Stormkin share blue skin, pale winter fur and hammered copper. Recut the
// common outfits in joint space so the big shapes survive the compact bake.
const sides=[-1,1], dark='#191e32', snow='#f3eddc', slate='#425778', ice='#80ccfa';
const half=Math.PI/2;

function face(h,c,brow,eyes=snow){
  h.length=0;
  put(h,'sphere',c.skin,0,.23,0,.97,1.01,.99);
  put(h,'armor',c.skin,0,.05,.135,.72,.51,.69);
  put(h,'rock',c.skin,0,.156,.494,.175,.21,.157);
  put(h,'box','#38314b',0,.019,.47,.203,.046,.046);
  for(const d of sides){
    put(h,'rock',c.skin,d*.444,.197,.043,.192,.332,.204);
    put(h,'rock',dark,d*.193,.259,.451,.361,.195,.11,0,d*.29,d*.17);
    put(h,'box',eyes,d*.182,.257,.493,.197,.087,.053,0,d*.29,d*.17);
    if(eyes===snow)put(h,'box',dark,d*.167,.246,.521,.082,.098,.033);
    put(h,'box',brow,d*.205,.358,.459,.354,.101,.097,0,d*.29,d*.24);
  }
}

function beard(h,color,band){
  put(h,'rock',color,0,-.141,.317,1.03,.917,.654);
  for(const d of sides){
    put(h,'rock',color,d*.208,.047,.532,.536,.159,.245,0,0,-d*.36);
    put(h,'cone',color,d*.183,-.363,.516,.414,.91,.439,2.91,0,d*.14);
    put(h,'facet',band,d*.187,-.331,.529,.319,.143,.315,-.22,0,d*.14);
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
  put(h,'armor',dark,0,.313,1.206,.574,.294,.348,.36);
  put(h,'cone',snow,0,-.113,.949,.578,.937,.458,3.01);
  for(const d of sides){
    put(h,'rock',dark,d*.334,.598,.992,.206,.184,.178);
    put(h,'box',c.trim,d*.304,.761,.949,.484,.139,.147,0,d*.56,d*.24);
    for(let j=0;j<10;j++){
      const a=j*.59,r=.625-.031*j,w=.433-.021*j;
      put(h,'box',j%3===0?'#fbc07f':c.trim,d*(.495+.043*j),.528+r*Math.cos(a),.728-r*Math.sin(a),
        w,w,r*.78,a);
    }
    for(let j=0;j<3;j++)put(b,'cone',snow,d*(.494-j*.135),.952,.809+j*.081,.51,1.1,.52,2.84,0,d*.21);
  }
  face(p.head,c,dark);
  beard(p.head,dark,c.trim);
  put(p.head,'armor',c.plate,0,.532,-.07,1.13,.571,1.06);
  put(p.head,'armor',c.trim,0,.438,-.02,1.23,.138,1.13);
  p.plume.length=0;
  put(p.plume,'sash',c.cloth,0,-.259,-.719,.44,1.36,.136,.886);
  put(p.plume,'rock',c.glow,0,-.194,.49,.285,.333,.183);
}

function roc(p,c){
  const {head:h,tail:t}=p;
  // A hooked gold beak and swept, white head lead into a midnight wing.
  t.length=0;
  for(let j=-2;j<=2;j++)put(t,'pinion',j%2?ice:'#264881',0,.024*j,0,2.04-.18*Math.abs(j),1.57,.099,half,0,-half+.221*j);
  put(h,'fang','#ffb731',0,-.082,1.337,.526,.678,.509,0,half);
  for(const d of sides){
    const s=d===1?'R':'L',fan=p['fan'+s],wing=p['wing'+s];
    put(h,'brow',dark,d*.318,.426,.726,.505,.231,.126,0,d*.56,d*.225);
    for(let j=0;j<3;j++)put(h,'cone',snow,d*.368,.311-j*.202,.044,.473,1.341,.49,-1.03-j*.375,0,-d*.28);
    wing[0].color='#36527d';
    for(const part of wing)if(part.kind==='pinion'&&part.color!==c.cloth)part.color='#20335c';
    fan.length=0;
    for(let j=0;j<6;j++){
      const a=-.181*j,length=1.99-j*.136;
      put(fan,'pinion',j%2?ice:c.glow,-.125,.052-j*.019,.412-j*.121,length,1.41,.132,half,0,a);
      put(fan,'pinion',j%2?'#335592':'#172853',-.148,.057-j*.019,.412-j*.121,length*.836,1.57,.162,half,0,a);
    }
  }
}

function coil(p,c){
  const w=p.weapon;
  // Three copper windings and paired lightning conductors on the carriage.
  w.length=0;
  put(w,'facet',c.plate,0,.24,.12,1.26,2.47,1.26,half);
  put(w,'facet',dark,0,.24,1.37,.956,.066,.956,half);
  put(w,'band',c.glow,0,.24,1.406,.827,.827,.687);
  for(let j=0;j<3;j++){
    put(w,'cylinder',c.trim,0,.24,1.26-.79*j,1.474,.247,1.474,half);
    put(w,'cylinder',c.glow,0,.24,1.054-.79*j,1.353,.134,1.353,half);
  }
  for(const d of sides){
    put(p.body,'facet',c.plate,d*.866,1.254,-.799,.401,1.416,.431,-.222,0,-d*.216);
    put(p.body,'facet',c.trim,d*.994,1.863,-.935,.498,.285,.525,-.222,0,-d*.216);
    put(p.body,'rock',c.glow,d*1.049,2.16,-1.01,.45,.62,.452);
  }
  p.ammo[0].z=1.08;
}

export function storm(id,p,c,spec){
  const {trim,cloth,glow,plate}=c,{head:h,body:b,handR:r,handL:l}=p;
  if(id==='ram')return ram(p,c);
  if(id==='roc')return roc(p,c);
  if(id==='coil')return coil(p,c);
  if(id==='golem'){
    h.length=0;
    put(h,'facet',dark,0,.114,.05,.994,.841,1.069);
    put(h,'armor',slate,0,.439,.111,1.206,.447,1.129);
    for(const d of sides)put(h,'box',glow,d*.19,.167,.592,.311,.121,.119,0,d*.23,d*.199);
    put(h,'shield',slate,0,-.087,.56,.605,.325,.173);
    // Broken stone shelves around the buried core. Keep the team armbands.
    for(const d of sides){
      const hand=d<0?l:r;
      hand.length=0;
      put(hand,'armor',trim,0,0,-.08,.915,.906,.258,half);
      for(let j=-1;j<=1;j++)put(hand,'rock',j?ice:glow,j*.244,.024,.293,.458,1.032-.118*Math.abs(j),.805,.18);
      put(b,'facet',dark,d*.833,1.181,-.01,1.185,.645,1.28,0,0,-d*.317);
      put(b,'facet',cloth,d*1.264,1.208,-.014,.644,.801,1.059,0,0,-d*.317);
      put(b,'box',trim,d*.883,1.516,-.053,.37,.189,1.018,0,0,-d*.317);
    }
    return;
  }
  if(id==='crag'){
    face(h,c,snow,glow);
    beard(h,snow,trim);
    put(h,'facet',plate,0,.569,-.028,1.234,.405,1.15);
    p.plume.length=0;
    for(let j=-1;j<=1;j++)put(p.plume,'box',j?slate:trim,j*.429,-.087,-.03,.332,j?.433:.625,.869,0,0,-j*.15);
    put(p.plume,'box',trim,0,-.254,.061,1.218,.125,.979);
    // A rectangular basalt wall with a battlement rim.
    for(const piece of l)if(piece.kind==='shield'){
      piece.kind='box';piece.sx*=1.17;piece.sy*=1.36;
    }
    for(const d of sides)put(l,'box',trim,d*.565,.654,.37,.163,.413,.139);
  }
  if(id==='harpoon'){
    const hair='#d5521e';
    face(h,c,dark);
    for(let j=0;j<5;j++)put(h,'cone',j%2?hair:'#f17832',0,.769-j*.097,-.117-j*.117,.5,1.227,.561,-.619-j*.241);
    for(const d of sides){
      put(h,'band',trim,d*.449,.103,.093,.271,.342,.29);
      for(let j=0;j<4;j++)put(h,'rock',j===2?trim:hair,d*.388,.334-j*.279,-.253-j*.054,.278,.49,.374);
    }
    p.dart[1].sx=.447;
    for(const d of sides)put(p.dart,'fang',ice,d*.151,1.839,0,.346,.623,.161,0,d<0?Math.PI:0,d*.225);
  }
  if(id==='stormseer'){
    face(h,c,snow,glow);
    beard(h,snow,trim);
    put(h,'sphere',snow,0,.684,-.083,1.248,.613,1.267);
    put(h,'fang','#ffc55f',0,.765,.567,.513,.459,.461,0,half);
    for(const d of sides){
      put(h,'rock',dark,d*.339,.767,.341,.202,.186,.182);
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
      const a=.516*j;
      put(h,'rock',Math.abs(j)%2?ice:glow,1.14*Math.sin(a),.217+1.041*Math.cos(a),-.239,.247,.579,.281,0,0,-a);
    }
    for(const d of sides){
      put(h,'band',trim,d*.47,.059,.026,.274,.346,.288);
      put(h,'bolt',snow,d*.244,.104,.462,.16,.244,.038,0,d*.335);
    }
    put(h,'leaf',snow,0,.471,.456,.254,.331,.049);
  }
  if(id==='tor'){
    face(h,c,dark);
    const gold='#ffcc57';
    beard(h,dark,gold);
    put(h,'armor',dark,0,.295,-.357,1.246,1.277,.954);
    put(h,'facet',gold,0,.51,-.012,1.296,.205,1.114);
    for(let j=-1;j<=1;j++)put(h,'rock',gold,j*.272,.674,.439,.336,j?.547:.941,.307,0,0,-j*.417);
    for(const d of sides){
      put(h,'taper',gold,d*.678,.564,.173,.413,.651,.423,0,0,-d*1.17);
      put(h,'cone',gold,d*.942,.877,.168,.347,.767,.377,.134,0,d*.191);
      put(h,'cone',dark,d*.429,.041,-.637,.593,1.646,.604,-2.389,0,d*.273);
      put(h,'rock',dark,d*.381,-.276,.413,.373,1.173,.351);
      put(h,'facet',gold,d*.381,-.481,.415,.316,.113,.301);
      const arm=d<0?p.armL:p.armR;
      put(arm,'armor',gold,0,.129,0,.934,.36,.986,0,0,-d*.235);
      put(arm,'armor',cloth,0,.224,0,.961,.247,1.014,0,0,-d*.235);
    }
    l.length=1;
    put(l,'armor',gold,0,-.033,0,.598,.578,.615);
    put(l,'rock',glow,0,-.04,.341,.272,.358,.112);
    for(const piece of r)if(piece.color===trim)piece.color=gold;
    put(r,'bolt',glow,.44,1.065,0,.44,.649,.068,0,half);
  }
  if(id==='rain'){
    face(h,c,dark);
    for(const piece of b)if(piece.color===c.fabric)piece.color='#228f89';
    put(h,'sphere',dark,0,.421,-.224,1.226,.967,1.07);
    put(h,'armor',trim,0,.493,-.009,1.153,.115,1.067);
    put(h,'rock',glow,0,.564,.532,.276,.341,.168);
    for(const d of sides){
      put(h,'rock',ice,d*.658,.637,0,.416,1.139,.469,0,0,-d*1.249);
      put(h,'cone',glow,d*1.092,.911,0,.309,.687,.365,0,0,-d*.386);
      put(h,'rock',dark,d*.386,.033,-.286,.679,1.79,.649,.378);
      put(h,'band',trim,d*.469,.106,.311,.233,.297,.255);
    }
    l.length=1;
    put(l,'rock',glow,0,.461,.112,.43,.482,.462);
    put(l,'cone',ice,0,.684,.112,.391,.564,.389);
    put(r,'torus','#a8bed0',0,1.767,0,1.116,1.314,.973);
  }
}

import { part as put } from './model-parts.js';

const sides=[-1,1], {PI}=Math;
const soot='#1e151f', iron='#423946', steel='#778598', brass='#d69a48';
const bone='#ffe3b1', crimson='#b02115', ember='#ff5511', snow='#f5ebd5';

// Dark bindings separate the warm hides, team cloth and hot metal. Leave
// the raised clan mark on the cape and make room for individual necklines.
function harness(id,p,{cloth,plate}){
  const heavy=id==='tauren'||id==='ironmaw';
  const tabard=id==='blademaster'||heavy;
  if(p.cape)p.cape[0].color=id==='raider'?crimson:'#4a2525';
  for(let i=p.body.length-1;i>=0;i--){
    const a=p.body[i];
    if(a.kind==='armor'&&(a.color==='#1b1924'||a.color==='#a53027')||
       a.kind==='rock'&&a.z>.5&&a.y>.8){
      p.body.splice(i,1);
    }else if(a.kind==='box'&&a.y===.733){
      a.color=id==='blademaster'?brass:'#78291b';
      a.sy=.193;
    }else if(a.kind==='armor'&&a.color===plate)a.color=iron;
  }
  if(tabard){
    put(p.body,'sash',soot,0,-.031,.468,.714,.685,.145,-.197);
    put(p.body,'sash',cloth,0,-.031,.529,.549,.598,.085,-.197);
    put(p.body,'brow',brass,0,-.177,.607,.439,.226,.053,-.197);
  }
  for(const d of sides){
    const shin=d>0?p.shinR:p.shinL;
    for(const a of shin){
      if(a.kind==='shield'){
        a.color=heavy?steel:'#83422a';
        a.z+=.04;
        a.sx*=heavy?1.31:1.14;
      }
    }
    if(!heavy)continue;
    const boot=d>0?p.bootR:p.bootL;
    for(const a of boot)a.sx*=1.126;
    boot[1].color=id==='tauren'?'#a35835':steel;
  }
}

// Keep the colored shoulder binding visible from above. The outer layer
// follows the portrait, from Dartling's bare arms to Korr's lacquered plates.
function shoulders(id,p,{cloth,skin}){
  for(const d of sides){
    const arm=d>0?p.armR:p.armL;
    const heavy=id==='ironmaw'||id==='tauren';
    const w=heavy?.89:id==='blademaster'?.77:.6;
    arm.length=1;
    put(arm,'armor',skin,0,0,0,w,.52,w*1.08);
    put(arm,'taper',cloth,0,-.139,0,w*1.139,.263,w*1.29,0,0,-d*.21);
    if(id==='headhunter'||id==='grunt'&&d>0){
      put(arm,'cylinder',soot,0,-.24,0,w*.94,.09,w*1.06,0,0,-d*.21);
    }else if(id==='blademaster'){
      for(let j=0;j<3;j++){
        const y=.01+j*.16,size=.987-j*.092;
        put(arm,'facet',brass,0,y,0,size,.16,size*1.16,0,0,-d*.37);
        put(arm,'facet',crimson,0,y+.061,0,size*.977,.151,size*1.13,0,0,-d*.37);
      }
    }else if(id==='shaman'||id==='tauren'||id==='drummer'){
      const dark=id==='shaman'?'#b57546':id==='tauren'?'#592525':'#76132a';
      const light=id==='shaman'?bone:id==='tauren'?'#ce6827':'#ed4822';
      put(arm,'armor',dark,0,.135,0,w*1.2,.47,w*1.27);
      for(let j=-1;j<=1;j++)
        put(arm,'cone',j?dark:light,d*w*.45,.07,j*w*.38,w*.45,w*1.04,w*.53,j*.39,0,-d*1.95);
      if(id==='drummer'){
        put(arm,'rock',bone,d*.193,.297,.109,.532,.576,.564);
        for(const i of sides)put(arm,'rock',soot,d*.235+i*.089,.31,.337,.153,.158,.148);
      }
      if(id==='tauren')put(arm,'armor','#bd5021',0,.301,0,.958,.313,1.13,0,0,-d*.268);
    }else{
      const spikes=id==='ironmaw',fang=id==='grunt';
      put(arm,'armor',steel,0,.09,0,w*1.25,.37,w*1.36,0,0,-d*.34);
      put(arm,'armor',spikes?crimson:iron,0,.18,0,w*1.26,.38,w*1.37,0,0,-d*.34);
      for(const side of sides)put(arm,spikes||fang?'pyramid':'rock',spikes?steel:fang?bone:brass,
        d*w*.31,.35,side*w*.24,.294,spikes?.848:fang?.532:.22,.28,side*.33,0,-d*.64);
    }
  }
}

// Make the scowl and protruding jaw readable on the compact meshes too.
function face(id,h,{skin,glow}){
  const bull=id==='tauren', masked=id==='ironmaw', scout=id==='headhunter';
  const w=bull?1.29:masked?1.19:scout?.94:1.05;
  h.length=0;
  put(h,'sphere',skin,0,.255,.013,w,1.02,1);
  if(!masked){
    put(h,'armor',skin,0,-.095,.331,w*.821,.37,.664);
    put(h,'facet',soot,0,.028,.416,w*.736,.134,.547);
    put(h,'rock',bull?'#c57542':skin,0,.145,.46,w*.743,.31,.427);
  }
  if(scout)put(h,'cone','#c48465',0,.144,.681,.213,.612,.243,2.429);
  else put(h,'rock',bull?soot:'#523728',0,.168,bull?.686:.632,bull?.63:.253,bull?.277:.134,.208);
  for(const d of sides){
    if(!bull&&id!=='shaman'&&id!=='raider'){
      put(h,'cone',skin,d*w*.562,.369,-.06,.303,.755,.347,-.613,0,-d*1.12);
      if(d<0)put(h,'band',brass,d*w*.563,.232,.056,.21,.24,.244);
    }
    if(!bull&&!masked){
      put(h,'cone',bone,d*w*.259,.109,.655,.186,id==='grunt'?.605:.438,.193,.314,0,-d*.221);
      put(h,'pyramid',bone,d*.086,.067,.676,.069,.137,.052,PI);
    }
    const x=d*w*.219;
    put(h,'rock',soot,x,.322,.461,.482,.322,.217,0,d*.25,d*.267);
    put(h,'box',masked||id==='shaman'?ember:glow,x,.324,.554,bull?.34:.255,.074,.041,0,d*.25,d*.288);
    put(h,'rock',bull?'#ac572a':skin,x,.479,.434,.563,.23,.298,0,d*.25,d*.376);
    if(['grunt','headhunter','drummer'].includes(id)){
      const paint=id==='drummer'?snow:crimson;
      put(h,'box',paint,d*w*.337,.183,.472,.076,.271,.07,0,d*.38,-d*.4);
      put(h,'box',paint,d*w*.361,.473,.43,.073,.202,.089,-.24,d*.47,d*.4);
    }
  }
}

function ashfang({head:h,body:b}){
  put(h,'armor',soot,0,.557,-.152,.828,.34,.85);
  for(let i=0;i<6;i++)
    put(h,'pyramid',i%2?'#762323':ember,0,.919-i*.044,.164-i*.166,.56,1.094-i*.056,.566,-.496-i*.193);
  // Long ends of the red scarf leave a forked silhouette behind the head.
  put(b,'armor',crimson,0,.952,.067,1.245,.37,1.264);
  for(const d of sides){
    put(b,'sash',d>0?crimson:'#831b1c',d*.243,.936,-.85,.487,1.113,.119,1.42+d*.31,d*.323,.02);
    put(b,'sash',d>0?crimson:'#811a15',d*.233,.816,.558,.713,.397,.163,0,d*.316,d*.423);
  }
}

function dartling({head:h,dart,body:b}){
  for(const d of sides)for(let i=0;i<4;i++){
    put(h,'cone',i%2?'#3578a4':'#163858',d*(.161+.048*i),.872-i*.067,.106-i*.188,
      .365,1.483-i*.119,.62,-.617-i*.306,0,-d*(.26+i*.096));
  }
  put(h,'pyramid','#38c6b7',0,1.037,.107,.382,1.15,.486,-.376);
  put(b,'armor',crimson,0,.956,.011,1.257,.235,1.098);
  const tip=dart.find(a=>a.kind==='rock');
  tip.color='#abf630';
  tip.sx=.457;
  tip.sz=.319;
  for(const d of sides)put(dart,'fang','#659b2b',d*.116,1.74,0,.244,.44,.15,0,0,d*.53);
}

function wolfrider({head:h,beast,horse,tail},{glow}){
  // Deep pointed hood and a contrasting pale ruff around the wolf.
  put(h,'sphere',crimson,0,.323,-.155,1.43,1.415,1.11);
  put(h,'cone','#791a20',0,.581,-.579,1.071,1.153,1.02,-1.933);
  for(const d of sides){
    put(h,'taper',crimson,d*.512,.234,.207,.471,1.085,.646,0,d*.37,d*.212);
    put(h,'box','#d43920',d*.262,.695,.383,.677,.155,.231,-.24,0,-d*.417);
    put(h,'sash','#741d25',d*.552,.148,.455,.285,.853,.174,0,d*.64,d*.115);
    for(let j=0;j<3;j++)put(beast,'cone',j===1?snow:'#aaa6a5',
      d*(.423+.033*j),.251-j*.129,.34-j*.141,.421,.742,.564,-2.312,0,-d*.643);
    put(beast,'cone','#555065',d*.322,.719,.377,.341,1.069,.394,-.41,0,-d*.419);
    put(beast,'brow','#ddd3bd',d*.273,.482,.876,.441,.224,.158,0,d*.52,d*.246);
    put(beast,'rock',soot,d*.31,.351,.91,.336,.184,.174,0,d*.513,d*.312);
    put(beast,'box',glow,d*.327,.359,.971,.25,.063,.052,0,d*.513,d*.312);
    put(beast,'cone',bone,d*.233,-.095,1.203,.165,.527,.183,2.88);
    put(beast,'sash','#7a241d',d*.411,.412,.366,.379,.476,.117,.12,d*1.44,-.62);
  }
  for(const a of [...horse,...beast])if(a.color==='#5b4c65')a.color='#454759';
  put(beast,'armor',soot,0,.035,1.136,.554,.161,.541,-.19);
  put(tail,'cone','#d6c8ae',0,-.568,-1.01,.35,.947,.438,-2.044);
}

function firecaller({head:h,handL:palm},{glow}){
  put(h,'sphere','#987350',0,.579,-.222,1.365,1.106,1.19);
  put(h,'armor','#dfc594',0,.896,.211,1.212,.652,1.036);
  put(h,'armor',snow,0,.813,.581,.644,.373,.743);
  put(h,'rock',soot,0,.874,.91,.437,.251,.211);
  for(const d of sides){
    put(h,'cone','#c9ad85',d*.406,1.177,-.086,.396,.682,.361,-.294,0,-d*.473);
    put(h,'rock',soot,d*.34,.922,.539,.378,.234,.281,0,d*.472,d*.368);
    put(h,'rock',glow,d*.381,.926,.629,.115,.129,.11,0,d*.472,d*.361);
    put(h,'fang',bone,d*.378,.441,.513,.289,.557,.192,0,0,d*.15);
    put(h,'cone',snow,d*.277,.575,.769,.14,.316,.139,2.92,0,d*.18);
    for(let j=0;j<3;j++)put(h,'cone',j===1?snow:bone,d*.575,.576-j*.203,-.347+j*.236,
      .417,1,.529,-2.53,0,-d*.357);
  }
  put(palm,'rock','#ba2609',0,.413,.171,.635,.786,.574);
  for(let j=-1;j<=1;j++)put(palm,'cone',j?ember:glow,j*.187,.617,.293,.329,j?.698:1.094,.399,-.518+j*.12,0,j*-.341);
  put(palm,'rock',glow,0,.423,.465,.33,.461,.263);
}

function ironjaw({head:h,body:b},{trim,cloth}){
  put(h,'armor',iron,0,-.121,.39,1.22,.397,.837);
  put(h,'armor',steel,0,-.048,.39,1.274,.259,.881);
  put(h,'brow',soot,0,-.004,.839,.928,.296,.089);
  put(h,'brow',ember,0,-.006,.89,.477,.116,.037);
  for(const d of sides){
    put(b,'box',soot,d*.372,.689,.438,.29,.937,.19,0,d*.27,-d*.425);
    put(b,'box',cloth,d*.376,.689,.517,.175,.942,.044,0,d*.27,-d*.425);
    put(h,'box',iron,d*.558,.147,.193,.165,.542,.359,.25);
    put(h,'rock',trim,d*.64,.22,.194,.132,.147,.168);
    put(h,'pyramid',steel,d*.368,.196,.713,.215,.596,.226,.327,0,-d*.249);
    put(h,'rock',trim,d*.255,-.04,.88,.137,.144,.123);
  }
}

function quakehorn({head:h,body:b,handR:r},{glow}){
  put(h,'armor','#b55c2a',0,.101,.611,.767,.411,.516);
  put(h,'armor','#392329',0,.157,.796,.651,.263,.323);
  put(h,'torus',brass,0,-.054,.958,.423,.413,.373);
  put(b,'sphere','#572721',0,1.174,-.352,1.853,1.415,1.302);
  put(h,'brow','#bf7139',0,.585,.411,.774,.35,.132);
  for(const d of sides){
    // Broad upswept horns wrapped in red leather.
    put(h,'taper','#c19265',d*.848,.615,-.024,.568,.962,.525,0,0,-d*1.538);
    put(h,'cylinder',crimson,d*.747,.612,-.024,.559,.172,.543,0,0,-d*1.538);
    put(h,'taper','#e0ba86',d*1.311,.731,-.024,.471,.479,.442,0,0,-d*.831);
    put(h,'cone',bone,d*1.448,1.08,-.06,.336,.739,.353,-.198,0,d*.19);
    for(let j=0;j<3;j++)put(h,'cone',j===1?'#883f1c':'#482121',
      d*(.532-j*.101),.071-j*.142,.138+j*.099,.329,.858,.331,-2.95,0,-d*.31);
    put(h,'box',glow,d*.324,.34,.566,.224,.061,.09,0,d*.134,d*.264);
  }
  for(let i=-1;i<=1;i++)put(h,'rock',i?'#562921':'#9e4b26',i*.246,.695,-.021,.505,.798,.797,-.64,0,-i*.365);
  for(const a of r)if(a.kind==='armor'){
    a.sx*=1.26;
    a.sz*=1.18;
    a.color=a.z?'#ae8156':'#625363';
  }
  for(const d of sides)put(r,'brow',crimson,d*.442,1.067,0,.597,.574,.081,0,d*PI/2);
  put(r,'facet',soot,0,1.061,.558,.613,.053,.616,PI/2);
  put(r,'bolt',ember,0,1.061,.59,.63,.473,.061);
}

function korr({head:h,handR:r}){
  put(h,'sphere','#d9c6a5',0,.453,-.184,1.195,.911,1.032);
  put(h,'cylinder',crimson,0,.648,-.033,1.227,.217,1.135,.019);
  put(h,'cylinder','#842826',0,.915,-.201,.492,.314,.516,-.789);
  put(h,'sphere',snow,0,1.117,-.462,.713,.633,.81,-.834);
  for(let j=-2;j<=2;j++){
    put(h,'cone',j%2?bone:snow,j*.091,1.001-j*j*.027,-.814,.434,1.084,.519,-2.172-j*.139,0,-j*.129);
    put(h,'cone',j%2?bone:snow,j*.133,-.395,.496,.313,1.055-j*j*.055,.379,2.759,0,j*.083);
  }
  for(const d of sides){
    put(h,'sash',d>0?crimson:'#e33b23',d*.214,.487,-.987,.378,1.249,.121,1.395+d*.126,d*.34);
    put(h,'cone',snow,d*.411,.053,.237,.321,.917,.371,2.818,0,d*.184);
    put(h,'torus',brass,d*.268,.135,.692,.193,.164,.163,0,0,d*.24);
  }
  for(const a of r)if(a.kind==='blade'){
    const spine=a.color!=='#a8bed0';
    a.sx*=spine?1.711:1.255;
    a.color=spine?'#ca2f13':'#ffc653';
    a.sz=spine?3.47:2.445;
    a.x=spine?.024:0;
  }
}

function drummer({head:h,body:b,handL,handR}){
  for(let i=0;i<5;i++)put(h,'cone',i%2?crimson:'#ca1933',0,.784-i*.064,.014-i*.173,.543,1.391,.594,-1.031-i*.225);
  for(const d of sides){
    for(let j=0;j<4;j++)put(h,'rock',j===2?brass:crimson,d*.509,.326-j*.208,.047+j*.086,.292,.392,.322);
    put(h,'box',snow,d*.145,-.067,.618,.096,.246,.052);
  }
  for(const part of b){
    if(part.kind==='cylinder'&&part.color==='#893716')part.color='#a41526';
    if(part.color===brass&&part.kind==='box'){
      part.color=bone;
      part.sx=.078;
      part.rz*=1.83;
    }
  }
  put(b,'cylinder',brass,0,.631,.965,1.411,.105,1.412,.23);
  put(b,'cylinder','#842223',0,.787,1.002,.928,.018,.928,.23);
  for(let i=-1;i<=1;i++)put(b,'fang',bone,i*.213,.791,1,.262,i?.499:.741,.042,-1.341,0,-.31);
  put(b,'cylinder',soot,0,-.144,.795,1.399,.132,1.398,.23);
  for(const hand of [handL,handR]){
    const mallet=hand.find(a=>a.kind==='sphere');
    mallet.sx=mallet.sy=mallet.sz=.388;
    put(hand,'cylinder',crimson,0,.614,.524,.426,.099,.423,.8);
  }
}

function cinderpot({body:b,weapon,ammo},{glow}){
  for(const a of ammo){
    if(a.kind==='rock')a.color=ember;
    if(a.kind==='cone'){
      a.color=a.x?ember:glow;
      a.rx-=.089;
      a.rz=a.x*.647;
      a.sx*=1.198;
    }
  }
  put(weapon,'box',iron,0,.166,-.071,.43,.457,.398,.183);
  put(weapon,'box',brass,0,.173,-.125,.445,.481,.117,.183);
  // Keep the slung firepot on its launch joint.
  put(ammo,'facet',iron,0,.112,0,1.347,.266,1.466);
  put(ammo,'facet',brass,0,.252,0,1.371,.104,1.479);
  put(ammo,'rock',glow,0,.548,.228,.872,1.081,.813);
  for(const d of sides){
    put(b,'box',soot,d*.75,1.096,-.256,.265,1.827,.263,-.396);
    put(b,'box','#9f5835',d*.751,1.053,.214,.245,1.791,.247,-.844);
    put(b,'box',iron,d*.757,1.589,-.378,.364,.207,.547,-.42);
    put(b,'mantle',crimson,d*.908,1.928,-.59,.751,1.001,.131,.469,d*PI/2);
    put(b,'facet',brass,d*.917,1.746,-.564,.277,.127,.277,0,0,PI/2);
    put(b,'pyramid',steel,d*.746,2.125,-.689,.34,.545,.356,-.365);
    put(b,'pyramid',bone,d*.69,.785,1.271,.397,1.167,.312,.87,0,-d*.208);
    put(ammo,'pyramid',soot,d*.585,.444,0,.341,.667,.405,0,0,-d*.18);
    put(ammo,'pyramid',iron,0,.467,d*.583,.405,.748,.276,d*.29);
  }
}

function venomwing(p,{cloth}){
  const hide='#51612a',acid='#c7f434',sail='#c63821';
  for(const limb of [p.body,p.head,p.tail])for(const a of limb){
    if(a.color==='#358e46')a.color=hide;
    if(a.color==='#ffdc31')a.color=acid;
    if(a.color==='#fd7724')a.color=a.kind==='cone'?bone:'#bd8138';
  }
  put(p.tail,'cone',acid,0,-.129,-2.353,.353,.998,.422,-1.952);
  for(const d of sides){
    put(p.head,'web',sail,d*.353,.408,.137,.895,1.118,.126,0,d*1.082,d*.163);
    put(p.head,'cone',hide,d*.555,.587,-.151,.287,1.341,.312,-1.098,0,-d*.522);
    put(p.head,'cone',acid,d*.334,-.147,1.179,.166,.583,.153,2.803);
    put(p.head,'brow',hide,d*.415,.487,.714,.603,.417,.223,0,d*.758,d*.377);
    put(p.head,'rock',acid,d*.434,.329,.763,.31,.129,.213,0,d*.757,d*.296);
    const wing=d>0?p.wingR:p.wingL,fan=d>0?p.fanR:p.fanL;
    // The left wing joint mirrors X for its entire subtree. Each membrane
    // bends with its own wrist, leaving a sawtooth edge against the sky.
    wing.length=fan.length=0;
    put(wing,'web','#7c221b',0,0,0,1.524,1.821,.127,1.309);
    put(wing,'web',sail,.053,.129,.174,1.408,1.463,.083,1.309);
    put(wing,'box',hide,.689,.092,.386,1.609,.23,.297,0,-.062);
    // The team wrap crosses the leading edge and both faces of the wing.
    put(wing,'box',cloth,.728,.067,.318,.664,.357,.554,-.219,-.062);
    for(const face of sides)put(wing,'sash',cloth,.714,face*.146-.051,-.111,.729,1.156,.106,1.309);
    put(fan,'sail',sail,0,0,0,1.946,2.072,.129,1.309);
    put(fan,'cone',bone,0,.195,.385,.305,.838,.311,.485);
    put(fan,'pinion',hide,-.057,.157,.317,2.103,1.06,.187,1.309,0,.083);
    for(let i=1;i<=3;i++){
      put(fan,'pinion',i===3?hide:'#74251b',0,.147,.275,1.949-i*.169,.435,.117,1.309,0,-i*.336);
      put(wing,'pinion',hide,.119,.202,.407,1.732-i*.074,.473,.114,1.309,0,-i*.403);
    }
  }
}

const portraits={grunt:ashfang,headhunter:dartling,raider:wolfrider,shaman:firecaller,
  ironmaw:ironjaw,tauren:quakehorn,blademaster:korr,drummer,demolisher:cinderpot,wyvern:venomwing};

export function horde(id,p,c){
  if(p.armR){
    harness(id,p,c);
    shoulders(id,p,c);
    face(id,p.head,c);
  }
  portraits[id](p,c);
}

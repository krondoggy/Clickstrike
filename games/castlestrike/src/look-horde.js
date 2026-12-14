import { part as put } from './model-parts.js';

const sides=[-1,1], {PI}=Math;
const soot='#241b22', iron='#4a4653', steel='#778598', brass='#d69a48';
const bone='#ffe6b8', crimson='#a92520', ember='#f45215', snow='#f5ebd5';

// Keep the colored shoulder binding visible from above. The outer layer
// follows the portrait, from Dartling's bare arms to Korr's lacquered plates.
function shoulders(id,p,{cloth,skin}){
  for(const d of sides){
    const arm=d>0?p.armR:p.armL;
    const heavy=id==='ironmaw'||id==='tauren';
    const w=heavy?.89:id==='blademaster'?.77:.6;
    arm.length=1;
    put(arm,'armor',skin,0,0,0,w,.52,w*1.08);
    put(arm,'taper',cloth,0,-.13,0,w*1.08,.24,w*1.23,0,0,-d*.21);
    if(id==='headhunter'||id==='grunt'&&d>0){
      put(arm,'cylinder',soot,0,-.24,0,w*.94,.09,w*1.06,0,0,-d*.21);
    }else if(id==='blademaster'){
      for(let j=0;j<3;j++){
        const y=.01+j*.16,size=.987-j*.092;
        put(arm,'facet',brass,0,y,0,size,.16,size*1.16,0,0,-d*.37);
        put(arm,'facet',crimson,0,y+.061,0,size*.977,.151,size*1.13,0,0,-d*.37);
      }
    }else if(id==='shaman'||id==='tauren'||id==='drummer'){
      const dark=id==='shaman'?'#ad8666':id==='tauren'?'#361927':'#86172a';
      const light=id==='shaman'?bone:id==='tauren'?'#b75f34':'#ed4822';
      put(arm,'armor',dark,0,.135,0,w*1.2,.47,w*1.27);
      for(let j=-1;j<=1;j++)
        put(arm,'cone',j?dark:light,d*w*.45,.07,j*w*.38,w*.45,w*1.04,w*.53,j*.39,0,-d*1.95);
      if(id==='drummer'){
        put(arm,'rock',bone,d*.193,.297,.109,.532,.576,.564);
        for(const i of sides)put(arm,'rock',soot,d*.235+i*.089,.31,.337,.153,.158,.148);
      }
      if(id==='tauren')put(arm,'armor','#9f4a28',0,.301,0,.875,.281,1.046,0,0,-d*.268);
    }else{
      const spikes=id==='ironmaw';
      put(arm,'armor',steel,0,.09,0,w*1.25,.37,w*1.36,0,0,-d*.34);
      put(arm,'armor',spikes?crimson:iron,0,.18,0,w*1.26,.38,w*1.37,0,0,-d*.34);
      for(const side of sides)put(arm,spikes?'pyramid':'rock',spikes?steel:brass,
        d*w*.31,.35,side*w*.24,.23,spikes?.74:.22,.23,side*.33,0,-d*.64);
    }
  }
}

// Make the scowl and protruding jaw readable on the compact meshes too.
function face(id,h,{skin,glow}){
  const bull=id==='tauren', masked=id==='ironmaw', scout=id==='headhunter';
  const w=bull?1.29:masked?1.19:scout?.94:1.05;
  h.length=0;
  put(h,'sphere',skin,0,.255,.013,w,1.02,1);
  put(h,'armor',skin,0,-.06,.306,w*.78,.42,.63);
  put(h,'armor',soot,0,.05,.426,w*.68,.12,.46);
  put(h,'rock',bull?'#ba7445':skin,0,.141,.45,w*.7,.375,.39);
  if(scout)put(h,'cone','#c48465',0,.144,.681,.24,.54,.21,2.21);
  else put(h,'rock',bull?soot:'#514026',0,.175,bull?.658:.59,bull?.57:.22,bull?.265:.126,.172);
  for(const d of sides){
    put(h,'cone',skin,d*w*.55,.366,-.045,.28,.67,.34,-.54,0,-d*1.12);
    if(!bull){
      put(h,'torus',brass,d*w*.554,.238,.054,.19,.232,.19);
      put(h,'cone',bone,d*w*.275,.093,.608,.15,id==='grunt'||masked?.56:.401,.16,.29,0,-d*.17);
    }
    const x=d*w*.211;
    put(h,'rock',soot,x,.314,.435,.437,.239,.154,0,d*.25,d*.245);
    put(h,'box',masked?ember:bull?glow:'#ffdf47',x,.314,.506,.261,.094,.059,0,d*.25,d*.245);
    put(h,'rock',skin,x,.421,.429,.532,.234,.238,0,d*.25,d*.32);
    if(['grunt','headhunter','drummer'].includes(id)){
      const paint=id==='drummer'?snow:crimson;
      put(h,'box',paint,d*w*.337,.183,.472,.076,.271,.07,0,d*.38,-d*.4);
      put(h,'box',paint,d*w*.361,.473,.43,.073,.202,.089,-.24,d*.47,d*.4);
    }
  }
}

function ashfang({head:h,body:b}){
  put(h,'armor',soot,0,.557,-.152,.974,.34,.85);
  for(let i=0;i<6;i++)
    put(h,'pyramid',i%2?soot:ember,0,.854-i*.038,.132-i*.153,.501,.99-i*.056,.527,-.452-i*.188);
  // Long ends of the red scarf leave a forked silhouette behind the head.
  put(b,'armor',crimson,0,.952,.067,1.245,.37,1.264);
  for(const d of sides){
    put(b,'fang',d>0?crimson:'#831b1c',d*.289,.99,-.946,.57,1.43,.082,1.34,d*.27,.02);
    put(b,'sash',d>0?crimson:'#811a15',d*.233,.816,.558,.713,.397,.163,0,d*.316,d*.423);
  }
}

function dartling({head:h,dart}){
  for(const d of sides)for(let i=0;i<4;i++){
    put(h,'cone',i%2?'#245e88':'#164367',d*(.18+.051*i),.869-i*.076,.08-i*.205,
      .296,1.34-i*.119,.492,-.43-i*.338,0,-d*(.27+i*.084));
  }
  put(h,'pyramid','#38a5b6',0,1.048,.106,.283,1.081,.417,-.28);
  const tip=dart.find(a=>a.kind==='rock');
  tip.color='#abf630';
  tip.sx=.457;
  tip.sz=.319;
  for(const d of sides)put(dart,'fang','#659b2b',d*.116,1.74,0,.244,.44,.15,0,0,d*.53);
}

function wolfrider({head:h,beast,horse,tail}){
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
    put(beast,'brow','#ddd3bd',d*.273,.481,.88,.441,.224,.158,0,d*.52,d*.246);
  }
  for(const a of [...horse,...beast])if(a.color==='#5b4c65')a.color='#474454';
  put(tail,'cone','#d6c8ae',0,-.568,-1.01,.35,.947,.438,-2.044);
}

function firecaller({head:h,handL:palm},{glow}){
  put(h,'sphere','#987350',0,.579,-.222,1.365,1.106,1.19);
  put(h,'armor','#dfc594',0,.896,.211,1.212,.652,1.036);
  put(h,'armor',snow,0,.813,.581,.644,.373,.743);
  put(h,'rock',soot,0,.874,.91,.437,.251,.211);
  for(const d of sides){
    put(h,'cone','#c9ad85',d*.406,1.177,-.086,.396,.682,.361,-.294,0,-d*.473);
    put(h,'rock',soot,d*.343,.922,.562,.352,.232,.281,0,d*.472,d*.361);
    put(h,'rock',ember,d*.368,.919,.668,.106,.121,.116,0,d*.472,d*.361);
    put(h,'fang',bone,d*.378,.441,.513,.289,.557,.192,0,0,d*.15);
    put(h,'cone',snow,d*.277,.575,.769,.14,.316,.139,2.92,0,d*.18);
    for(let j=0;j<3;j++)put(h,'cone',j===1?snow:bone,d*.575,.576-j*.203,-.347+j*.236,
      .417,1,.529,-2.53,0,-d*.357);
  }
  put(palm,'rock',ember,0,.378,.171,.521,.78,.547);
  for(let j=-1;j<=1;j++)put(palm,'cone',j?ember:glow,j*.159,.598,.277,.318,j?.716:1.034,.311,-.23,0,j*.21);
}

function ironjaw({head:h,body:b},{trim,cloth}){
  put(h,'armor',iron,0,-.121,.39,1.22,.397,.837);
  put(h,'armor',steel,0,-.048,.39,1.274,.259,.881);
  put(h,'brow',soot,0,-.004,.839,.928,.296,.089);
  for(const d of sides){
    put(b,'box',soot,d*.372,.689,.438,.29,.937,.19,0,d*.27,-d*.425);
    put(b,'box',cloth,d*.376,.689,.517,.175,.942,.044,0,d*.27,-d*.425);
    put(h,'box',iron,d*.558,.147,.193,.165,.542,.359,.25);
    put(h,'rock',trim,d*.64,.22,.194,.132,.147,.168);
    put(h,'pyramid',steel,d*.381,.178,.706,.213,.518,.217,.418,0,-d*.224);
    put(h,'rock',trim,d*.255,-.04,.88,.137,.144,.123);
  }
}

function quakehorn({head:h,body:b,handR:r}){
  put(h,'torus',brass,0,-.035,.744,.435,.43,.374);
  put(b,'sphere','#572721',0,1.174,-.352,1.853,1.415,1.302);
  put(h,'brow','#af673c',0,.588,.413,.817,.372,.144);
  for(const d of sides){
    // Broad upswept horns wrapped in red leather.
    put(h,'taper','#c19265',d*.848,.615,-.024,.568,.962,.525,0,0,-d*1.538);
    put(h,'cylinder',crimson,d*.747,.612,-.024,.559,.172,.543,0,0,-d*1.538);
    put(h,'taper','#e0ba86',d*1.311,.731,-.024,.471,.479,.442,0,0,-d*.831);
    put(h,'cone',bone,d*1.448,1.08,-.06,.336,.739,.353,-.198,0,d*.19);
    for(let j=0;j<3;j++)put(h,'cone',j===1?'#532b21':'#3b2024',
      d*(.493-j*.105),.146-j*.157,.283+j*.075,.394,1.018,.423,-2.93,0,-d*.34);
  }
  for(let i=-1;i<=1;i++)put(h,'rock',i?'#562921':'#9e4b26',i*.246,.695,-.021,.505,.798,.797,-.64,0,-i*.365);
  for(const a of r)if(a.kind==='armor'){
    a.sx*=1.26;
    a.sz*=1.18;
    a.color=a.z?'#ae8156':'#625363';
  }
  for(const d of sides)put(r,'brow',crimson,d*.442,1.067,0,.597,.574,.081,0,d*PI/2);
}

function korr({head:h,handR:r}){
  put(h,'sphere',snow,0,.453,-.184,1.195,.911,1.032);
  put(h,'cylinder',crimson,0,.579,-.033,1.227,.213,1.135,.044);
  put(h,'cylinder','#842826',0,.914,-.237,.459,.285,.489,-.789);
  put(h,'sphere',snow,0,1.132,-.488,.643,.612,.71,-.834);
  for(let j=-2;j<=2;j++){
    put(h,'cone',j%2?bone:snow,j*.094,.977-j*j*.027,-.835,.379,1.099,.461,-2.102-j*.139,0,-j*.142);
    put(h,'cone',j%2?snow:bone,j*.125,-.263,.538,.33,1.117-j*j*.086,.391,2.865,0,j*.142);
  }
  for(const d of sides)put(h,'sash',d>0?crimson:'#d53122',d*.22,.543,-1.045,.285,1.446,.093,1.443,d*.287);
  for(const a of r)if(a.kind==='blade'){
    const spine=a.color!=='#a8bed0';
    a.sx*=spine?1.711:1.255;
    a.color=spine?'#ca2f13':'#ffc653';
    a.sz=spine?3.47:2.445;
    a.x=spine?.024:0;
  }
}

function drummer({head:h,body:b,handL,handR}){
  for(let i=0;i<5;i++)put(h,'cone',i%2?crimson:'#ba2138',0,.832-i*.086,.047-i*.189,.397,1.203,.523,-.858-i*.264);
  for(const d of sides){
    for(let j=0;j<4;j++)put(h,'rock',j===2?brass:crimson,d*.465,.331-j*.21,-.124+j*.114,.267,.394,.297);
    put(h,'box',snow,d*.145,-.067,.618,.096,.246,.052);
  }
  for(const part of b){
    if(part.kind==='cylinder'&&part.color==='#893716')part.color=crimson;
    if(part.color===brass&&part.kind==='box'){
      part.color=bone;
      part.rz*=1.45;
    }
  }
  put(b,'cylinder',brass,0,.631,.965,1.411,.105,1.412,.23);
  put(b,'cylinder','#b97b43',0,.787,1.002,.804,.018,.804,.23);
  put(b,'cylinder','#f2d69d',0,.798,1.005,.651,.019,.651,.23);
  put(b,'cylinder',soot,0,-.144,.795,1.399,.132,1.398,.23);
  for(const hand of [handL,handR]){
    const mallet=hand.find(a=>a.kind==='sphere');
    mallet.sx=mallet.sy=mallet.sz=.388;
    put(hand,'cylinder',crimson,0,.614,.524,.426,.099,.423,.8);
  }
}

function cinderpot({body:b,ammo},{glow}){
  for(const a of ammo)if(a.kind==='rock')a.color=ember;
  // Keep the slung firepot on its launch joint.
  put(ammo,'facet',iron,0,.112,0,1.347,.266,1.466);
  put(ammo,'facet',brass,0,.252,0,1.371,.104,1.479);
  put(ammo,'rock',glow,0,.548,.228,.872,1.081,.813);
  for(const d of sides){
    put(b,'box',soot,d*.75,1.096,-.256,.265,1.827,.263,-.396);
    put(b,'box','#9f5835',d*.751,1.053,.214,.245,1.791,.247,-.844);
    put(b,'box',iron,d*.757,1.589,-.378,.364,.207,.547,-.42);
    put(b,'mantle',crimson,d*.776,1.945,-.541,.764,.898,.125,.279,d*PI/2);
    put(b,'pyramid',steel,d*.746,2.125,-.689,.34,.545,.356,-.365);
    put(b,'pyramid',bone,d*.69,.785,1.271,.397,1.167,.312,.87,0,-d*.208);
    put(ammo,'pyramid',iron,d*.592,.408,0,.241,.568,.347,0,0,-d*.216);
  }
}

function venomwing(p){
  const hide='#51612a',acid='#c7f434',sail='#c63821';
  for(const limb of [p.body,p.head,p.tail])for(const a of limb){
    if(a.color==='#358e46')a.color=hide;
    if(a.color==='#ffdc31')a.color=acid;
    if(a.color==='#fd7724')a.color=a.kind==='cone'?bone:'#bd8138';
  }
  put(p.tail,'cone',acid,0,-.129,-2.353,.353,.998,.422,-1.952);
  for(const d of sides){
    put(p.head,'web',sail,d*.38,.44,.211,.941,.951,.119,0,d*.954,d*.122);
    put(p.head,'cone',hide,d*.555,.587,-.151,.287,1.341,.312,-1.098,0,-d*.522);
    put(p.head,'cone',acid,d*.319,-.179,1.156,.158,.543,.134,2.803);
    const wing=d>0?p.wingR:p.wingL,fan=d>0?p.fanR:p.fanL;
    // The left wing joint mirrors X for its entire subtree. Each membrane
    // bends with its own wrist, leaving a sawtooth edge against the sky.
    wing.length=fan.length=0;
    put(wing,'web','#7c221b',0,0,0,1.524,1.821,.127,1.309);
    put(wing,'web',sail,.053,.129,.174,1.408,1.463,.083,1.309);
    put(wing,'box',hide,.689,.092,.386,1.609,.23,.297,0,-.062);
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
    shoulders(id,p,c);
    face(id,p.head,c);
  }
  portraits[id](p,c);
}

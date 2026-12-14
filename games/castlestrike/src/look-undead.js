import { part as put } from './model-parts.js';

const sides=[-1,1], ivory='#ebd8ae', ink='#191327', rust='#a45831';
const {PI}=Math;

// Keep the original team ribbons. Only the souls, eyes and enchanted
// surfaces change hue, in both the miniature and the battlefield material.
const souls={
  ghoul:'#ff9627',cryptfiend:'#adff3b',necromancer:'#86ff73',abomination:'#dcf739',
  graveengine:'#52ffa8',frostwyrm:'#48cdff',deathknight:'#cb72ff',
};
export function undead(id,p,c){
  if(souls[id]){
    for(const pieces of Object.values(p))for(const a of pieces)if(a.color===c.glow)a.color=souls[id];
    c.glow=souls[id];
  }
  designs[id](p,c);
}

// Gnawers are crouched, bald and all teeth. Their spines break the
// outline along the back instead of using a warrior's upright crest.
function ghoul(p,{skin,glow,cloth}){
  const {head,body}=p;
  for(const a of head){
    if(a.color==='#ffdf47')a.color=glow;
    if(a.kind==='armor'&&a.color!==skin){a.sy=.29;a.y=.012;}
  }
  head.splice(1,6); // scalp and swept fringe
  for(let i=head.length-1;i>=0;i--)if(head[i].kind==='pyramid')head.splice(i,1);
  for(let i=0;i<4;i++)put(body,'cone',ivory,0,.95-.17*i,-.48,.26,.81-.106*i,.28,-1);
  for(const d of sides){
    const s=d<0?'L':'R',arm=p['arm'+s];
    arm.splice(1,1);
    for(const a of arm)if(a.kind==='cone')a.color=ivory;
    put(arm,'armor',cloth,0,.09,0,.685,.334,.746,0,0,-d*.25);
    put(arm,'mantle','#602870',d*.24,.18,-.18,.52,.59,.157,.37,-d*.77,d*.36);
    const hand=p['hand'+s];
    hand.length=1;
    for(let j=-1;j<=1;j++){
      put(hand,'taper',ivory,j*.138,-.018,.23,.108,.34,.116,1.716,0,-j*.061);
      put(hand,'cone','#d7a687',j*.159,-.17,.456,.108,.41,.124,2.616,0,-j*.091);
    }
    put(head,'cone',ivory,d*.234,.019,.656,.11,.25,.14,PI);
  }
}

// A rust-rimmed kettle helm over mail and a round, bone-striped buckler.
function skeleton({head,handL,body},{plate,cloth,glow}){
  for(const a of head)if(a.kind==='armor'&&a.y>=.4)a.color=plate;
  put(head,'taper',rust,0,.414,-.062,1.53,.177,1.42,-.11);
  put(head,'taper','#514054',0,.471,-.062,1.47,.19,1.34,-.11);
  put(head,'taper','#6d574e',0,.641,-.082,1.036,.351,1.01);
  put(head,'box',rust,0,.723,-.068,.123,.225,.759);
  put(body,'box',ivory,0,.614,.436,.128,.559,.083);
  handL.length=1;
  put(handL,'drum',rust,0,.07,.21,1.33,.229,1.33,PI/2);
  put(handL,'drum',plate,0,.07,.332,1.161,.079,1.161,PI/2);
  put(handL,'sash',cloth,0,.09,.381,.65,.87,.048);
  put(handL,'brow',ivory,0,.016,.418,.95,.61,.061,0,0,PI);
  put(handL,'rock',glow,0,.067,.472,.253,.26,.172);
  for(const d of sides){
    put(head,'mantle','#574553',d*.47,.392,-.093,.91,.546,.132,0,d*PI/2,d*.2);
    for(const y of [-.29,.425])put(handL,'rock',ivory,d*.476,y,.35,.09,.09,.078);
  }
}

function cryptfiend(p,{glow,cloth}){
  const {head,body}=p;
  const shell='#502260';
  body[0].color=shell;
  head[0].color='#2d193f';
  for(const a of head.slice()){
    if(a.kind==='sphere'&&a.y>.2){
      a.color=glow;
      if(Math.abs(a.x)<.2){a.sx=.222;a.sy=.269;a.sz=.24;}
      put(head,'rock',ink,a.x,a.y,a.z-.064,a.sx*1.32,a.sy*1.39,a.sz*1.254);
    }
    if(a.kind==='cone'){a.sy=1.032;a.sx=.338;a.rx=2.59;}
  }
  for(const d of sides){
    for(let i=0;i<3;i++)put(body,'fang',i===1?cloth:ivory,
      d*(.525-i*.038),.652,-.373-i*.369,.573,.686,.109,-.27,d*1.18,-d*.77);
    for(let i=0;i<4;i++){
      const leg=p['leg'+(d<0?'L':'R')+i];
      leg[1].color=shell;
      const spine=leg.find(a=>a.kind==='cone');
      spine.sy=i===0?.918:.59;spine.color=i===0?ivory:shell;
    }
    put(head,'cone','#862491',d*.457,.36,.272,.258,.832,.254,-.99,0,-d*.786);
  }
}

function necromancer(p,{glow,fabric}){
  const {head,body,handR}=p;
  const moss='#62753c';
  for(const a of head){
    if(a.kind==='cone'&&a.color===fabric){a.sy=1.43;a.y=.775;a.z=-.41;a.rx=-.85;}
    if(a.kind==='box'&&a.y>.5){a.color=moss;a.sy=.182;a.sz=.373;a.z=.405;}
  }
  put(head,'armor',ink,0,.321,.377,.888,.593,.488);
  for(const d of sides){
    put(head,'leaf',glow,.165*d,.317,.628,.184,.256,.067,0,0,-d*1.164);
    put(head,'fang',moss,d*.452,.125,.302,.423,1.117,.211,0,d*.71,-d*.143);
    put(body,'mantle',moss,d*.559,.775,-.099,.779,1.194,.16,.047,d*1.05,d*.221);
    put(body,'fang',ivory,d*.232,.777,.501,.358,.591,.146,0,0,-d*.33);
    put(handR,'cone',glow,d*.085,2.126,0,.29,.796,.333,-.33,0,-d*.148);
  }
  for(const a of handR)if(a.kind==='cylinder')a.color=a.sy>1?'#3e2b3a':'#a27951';
}

// The two hovering units share a pose, but the Siren streams out
// horizontally while the Reaper has a long, pointed cowl and robes.
function shroud(p,{cloth},edge){
  const {body,cape}=p;
  for(let i=body.length-1;i>=0;i--)if(body[i].y<0)body.splice(i,1);
  put(body,'taper',ink,0,-.256,0,1.061,.876,.936);
  put(body,'sash',cloth,0,-.281,.5,.5,1.104,.093);
  cape.length=2;
  for(const d of sides){
    const arm=p[d<0?'armL':'armR'];
    arm.length=1;
    put(arm,'armor',cloth,0,.084,0,.729,.451,.561,-.48,0,-d*.32);
    for(let i=0;i<3;i++)put(arm,'fang',i===1?cloth:edge,d*(.073+.12*i),.016,.228-i*.165,.469,.711,.21,.03,d*.366,d*.582);
    for(let j=0;j<2;j++)put(body,'fang',j?edge:ink,d*(.37+j*.13),-.478,.357-.581*j,
      .621,1.536-j*.275,.207,.423+j*.792,d*.46,d*.23);
  }
}

function banshee(p,c){
  const {head,body}=p;
  shroud(p,c,'#4bb9c4');
  head.length=0;
  put(head,'sphere','#acd9e8',0,.23,.056,.921,1.076,.91);
  put(head,'armor',ink,0,-.008,.457,.238,.271,.113,-.147);
  put(head,'sphere','#e5faff',0,.501,-.195,1.1,.857,1.013);
  for(const d of sides){
    put(head,'leaf',ink,d*.194,.301,.455,.391,.307,.098,0,d*.416,-d*1.184);
    put(head,'leaf',c.glow,d*.171,.285,.506,.205,.214,.083,0,d*.416,-d*1.184);
    put(head,'leaf','#ecfeff',d*.284,.604,.353,.563,.741,.267,.23,0,-d*1.089);
    for(let i=0;i<4;i++)put(head,'cone',i%2?'#95e8f2':'#f1fff9',d*(.361+.053*i),
      .743-.211*i,-.681,.537,1.781+.14*i,.558,-1.231-.103*i,0,-d*.221);
    put(head,'cone','#edfaff',d*.435,.361,.004,.33,1.126,.363,-1.937,0,-d*.39);
    put(body,'cone',c.glow,d*.514,-.519,-.547,.216,1.664,.34,-2.033,0,-d*.206);
  }
}

function reaper(p,c){
  const {head,handR}=p;
  shroud(p,c,'#692592');
  head.length=0;
  put(head,'sphere','#692592',0,.317,-.124,1.28,1.214,1.132);
  put(head,'cone',c.fabric,0,.824,-.445,1.088,1.438,.961,-.734);
  put(head,'armor',ink,0,.238,.221,.951,1.23,.787);
  put(head,'fang','#9274a6',0,.015,.591,.621,1.021,.162,.038);
  put(head,'leaf',ink,0,.076,.695,.19,.272,.055);
  for(const d of sides){
    put(head,'fang','#9274a6',d*.302,-.104,.507,.265,1.229,.151,0,d*.419,-d*.089);
    put(head,'fang',c.fabric,d*.495,.16,.27,.574,1.461,.452,.08,d*.235,-d*.247);
    put(head,'leaf',c.glow,d*.202,.292,.624,.238,.299,.089,0,d*.347,-d*1.142);
    put(head,'leaf','#7c37b0',d*.228,.633,.453,.613,.879,.323,-.099,d*.25,d*.839);
  }
  handR.length=1;
  put(handR,'cylinder','#574165',0,.37,0,.152,2.512,.157);
  for(let j=0;j<5;j++){
    const angle=.246*j,y=.26+1.35*Math.cos(angle),z=1.35*Math.sin(angle);
    put(handR,'box','#b394ca',0,y,z,.159,.344-.054*j,.413,angle);
    put(handR,'box',c.glow,0,y-.145+j*.025,z-.056,.164,.065,.387,angle);
  }
  put(handR,'rock',c.glow,0,1.591,-.114,.316,.413,.317);
}

function abomination(p,c){
  const {head,body,armR}=p;
  head.splice(1,6);
  for(const a of head){
    if(a.kind==='armor'&&a.color!==c.skin){a.sy=.263;a.y=.031;}
    if(a.color==='#ffdf47')a.color=c.glow;
    if(a.kind==='cone'&&a.color===c.skin){a.sy=.418;a.y=.156;}
  }
  const gut=body.find(a=>a.kind==='sphere');
  gut.sx=1.854;gut.sy=1.474;gut.color='#ba946f';
  for(const a of body)if(a.kind==='box'&&a.z>.7){
    a.z+=.035;
    if(a.sx>.2){a.sx=.262;a.sy=.069;a.sz=.127;}
  }
  put(p.armL,'armor',c.cloth,0,.024,0,.941,.417,1.005,0,0,.245);
  put(p.armL,'sash',c.cloth,-.412,-.091,-.053,.697,.746,.123,0,-1.473,-.271);
  armR.length=1;
  put(armR,'armor',rust,0,.119,0,1.147,.719,1.279,0,0,-.321);
  put(armR,'armor','#47384d',0,.233,0,1.141,.664,1.225,0,0,-.321);
  put(armR,'sash',c.cloth,.495,-.136,.161,.623,.791,.125,0,1.237,.183);
  for(const d of sides){
    const arm=d<0?p.armL:armR;
    put(arm,'rock',rust,d*.565,.01,d*.091,.144,.182,.278);
    put(arm,'fang',ivory,d*.574,-.144,d*.091,.337,.412,.087,0,d*1.52,d*.19);
  }
  for(let j=-1;j<=1;j++)put(armR,'cone',ivory,.25,.516,j*.321,.327,.704,.313,j*.57,0,-.726);
  for(const [x,y,z,r] of [[-.97,1.15,-.252,.487],[-.773,1.247,.132,.331],[-.648,.514,.714,.299],[-.482,.711,.728,.168],[.236,.543,-.418,.466]]){
    put(body,'rock','#688135',x,y,z,r,r,r);
    put(body,'rock',c.glow,x-.069,y+.064,z+.059,r*.728,r*.716,r*.769);
  }
}

function graveengine(p,c){
  const {body,weapon}=p;
  // An open bone cage with a turning spirit suspended in the middle.
  for(let i=body.length-1;i>=0;i--)if(body[i].kind==='cone')body.splice(i,1);
  body[0].color='#523441';
  weapon.length=0;
  put(weapon,'rock',c.glow,0,.864,0,1.278,1.475,1.238);
  put(weapon,'torus','#a88051',0,.864,0,1.521,1.76,1.41,0,0,.41);
  put(weapon,'cone',c.glow,0,1.527,-.061,.684,1.162,.801,-.468);
  for(const d of sides){
    put(weapon,'cone','#d0ffde',d*.261,1.312,.111,.236,.956,.345,.16,0,-d*.575);
    for(let j=-1;j<=1;j++){
      const x=d*(.883-.083*Math.abs(j));
      put(body,'taper',ivory,x,1.269,j*.718,.294,1.1,.366,.092*j,0,-d*.236);
      put(body,'taper',ivory,x-.056*d,2.081,j*.694,.255,.779,.324,-.27*j,0,d*.471);
      put(body,'cone',ivory,x-.317*d,2.629,j*.514,.238,.675,.292,-.295*j,0,d*.552);
    }
    put(body,'rock',c.glow,d*.21,1.043,1.604,.183,.184,.158);
    put(body,'sash',c.cloth,d*.947,1.169,-.683,.842,1.359,.089,.19,d*1.533,-d*.149);
  }
}

function frostwyrm(p,c){
  const {head,tail}=p;
  // Strip the feather layers off the borrowed flying rig. Split wing
  // membranes into ragged ice fins along three long, pale spars.
  for(const d of sides){
    const s=d<0?'L':'R',wing=p['wing'+s],fan=p['fan'+s];
    wing.length=2;fan.length=1;
    wing[0].color='#37557a';
    wing[0].sy=1.79;
    wing[1].color=ivory;
    fan[0].color='#3b82ac';
    fan[0].sy=2.074;
    put(fan,'pinion',ivory,0,.059,.341,1.92,.675,.183,PI/2,0,.098);
    put(fan,'cone',ivory,0,.187,.368,.334,.975,.279,.624);
    for(let j=0;j<3;j++){
      put(wing,'fang',j===1?c.glow:'#78dcfa',.335+j*.414,-.014,-.602,.699,1.587,.143,1.622,0,.228);
      put(fan,'pinion',j===1?c.glow:'#cae8ec',.03,.043,.284,1.899-j*.124,.483,.116,PI/2,0,-.343-j*.397);
    }
  }
  tail[0].color='#23415b';
  for(const a of p.body)if(a.kind==='cone'&&a.y>0){a.sy*=1.51;a.sx*=1.19;}
  for(const a of tail)if(a.kind==='cone'&&a.rx> -1){a.color=ivory;a.sy*=1.39;}
  for(const a of head){
    if(a.color==='#3975bd')a.color=ivory;
    if(a.kind==='cone'&&a.sy>1){a.sy*=1.36;a.sx*=1.29;}
    if(a.kind==='box'){a.rx=.381;a.y=-.247;}
  }
  for(const d of sides){
    put(head,'rock',ink,d*.377,.318,.742,.36,.357,.327);
    put(head,'leaf',c.glow,d*.424,.324,.86,.358,.314,.152,0,d*.639,-d*.694);
    put(head,'brow',ivory,d*.381,.491,.658,.631,.251,.239,0,d*.784,d*.315);
    put(head,'fang','#537b9d',d*.395,.092,.365,.691,.927,.145,-.534,d*1.382,-d*.265);
    put(head,'cone',c.glow,d*.276,-.211,.978,.158,.687,.207,2.852);
    put(tail,'cone',c.glow,d*.22,.021,-1.94,.275,.979,.211,-1.535,0,-d*.532);
  }
}

function deathknight(p,c){
  const {head,beast,handR,cape}=p;
  const royal='#763894',gilt='#d79a54';
  for(let i=head.length-1;i>=0;i--){
    const a=head[i];
    if(a.kind==='leaf'||a.kind==='rock')head.splice(i,1);
  }
  put(head,'sphere',royal,0,.283,-.156,1.197,1.263,1.131);
  put(head,'drum',gilt,0,.602,-.024,1.342,.179,1.18);
  for(let j=0;j<8;j++){
    const angle=j*PI/4,x=Math.sin(angle),z=Math.cos(angle);
    put(head,'pyramid',j===0?c.glow:gilt,x*.631,.867,z*.549,.327,
      j%2?.519:.895,.314,z*.21,angle,-x*.218);
  }
  beast[1].color=beast[2].color=ivory;
  for(const d of sides){
    put(head,'fang',royal,d*.462,.044,.151,.561,1.161,.414,0,d*.252,-d*.329);
    put(beast,'cone',ivory,d*.192,.464,1.189,.14,.476,.137,2.979);
    put(cape,'fang',royal,d*.619,-.738,-.064,.533,1.846,.176,.255,0,d*.199);
    put(handR,'fang',gilt,0,.315,d*.424,.32,.69,.152,0,PI/2,d*.72+PI);
  }
  for(const a of handR)if(a.kind==='blade'){
    a.sx*=1.47;
    if(a.color===c.glow){a.sy*=1.14;a.x=.021;a.sz=3.12;}
  }
}

const designs={ghoul,skeleton,cryptfiend,necromancer,banshee,reaper,abomination,graveengine,frostwyrm,deathknight};

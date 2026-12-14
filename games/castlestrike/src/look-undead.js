import { part as put } from './model-parts.js';

const sides=[-1,1], ivory='#ebd8ae', ink='#191327', rust='#a45831', steel='#57637a';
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
    if(a.kind==='sphere'&&a.z>.4){
      a.kind='leaf';a.rz=-Math.sign(a.x)*1.158;
      const light=a.color==='#ffdf47';
      a.color=light?glow:ink;
      a.sx=light?.178:.309;a.sy=light?.216:.334;
    }
    if(a.kind==='armor'&&a.color!==skin){a.sy=.312;a.y=-.008;}
    if(a.kind==='cone'&&a.color===skin){a.sy=.868;a.y=.297;a.rx=-.978;}
  }
  head.splice(1,6); // scalp and swept fringe
  for(let i=head.length-1;i>=0;i--)if(head[i].kind==='pyramid')head.splice(i,1);
  for(let i=0;i<4;i++)put(body,'cone',ivory,0,.95-.17*i,-.48,.26,.81-.106*i,.28,-1);
  for(const d of sides){
    const s=d<0?'L':'R',arm=p['arm'+s];
    arm.splice(1,1);
    for(const a of arm)if(a.kind==='cone')a.color=ivory;
    put(arm,'armor',cloth,0,.09,0,.685,.334,.746,0,0,-d*.25);
    put(arm,'fang','#593459',d*.226,.024,-.203,.712,.827,.157,.58,-d*.77,d*.36);
    const hand=p['hand'+s];
    hand.length=1;
    for(let j=-1;j<=1;j++){
      put(hand,'facet',ivory,j*.126,-.018,.23,.122,.396,.128,1.716,0,-j*.093);
      put(hand,'cone','#bd8879',j*.155,-.186,.473,.128,j?.411:.561,.137,2.658,0,-j*.123);
    }
    put(head,'cone',ivory,d*.224,.024,.656,.101,.295,.129,PI);
    put(head,'fang','#64515c',d*.364,.129,.362,.227,.413,.173,0,d*.714,d*.108);
  }
}

// A rust-rimmed kettle helm over mail and a round, bone-striped buckler.
function skeleton({head,handL,body},{plate,cloth,glow}){
  // Replace the two overlapping caps from the standard skull and field kit.
  for(let i=head.length-1;i>=0;i--){
    const a=head[i];
    if(a.kind==='armor'&&a.y>=.4)head.splice(i,1);
    else if(a.kind==='box'&&a.y>.4)a.color=rust;
  }
  put(head,'taper',rust,0,.441,-.062,1.602,.157,1.48,-.088);
  put(head,'taper',steel,0,.509,-.062,1.48,.161,1.393,-.088);
  put(head,'armor','#39465e',0,.632,-.082,1.098,.526,1.069);
  put(head,'armor',rust,0,.677,-.082,.131,.502,1.095);
  put(body,'box',ivory,0,.614,.436,.128,.559,.083);
  handL.length=1;
  put(handL,'drum',rust,0,.07,.21,1.33,.229,1.33,PI/2);
  put(handL,'drum',plate,0,.07,.332,1.161,.079,1.161,PI/2);
  put(handL,'sash',cloth,0,.09,.381,.65,.87,.048);
  put(handL,'brow',ivory,0,.019,.418,.951,.579,.061,0,0,PI);
  put(handL,'leaf',ink,0,.071,.463,.554,.943,.079);
  put(handL,'leaf',glow,0,.087,.519,.291,.617,.076);
  for(const d of sides){
    put(head,'mantle','#574553',d*.47,.392,-.093,.91,.546,.132,0,d*PI/2,d*.2);
    for(const y of [-.29,.425])put(handL,'rock',ivory,d*.476,y,.35,.09,.09,.078);
  }
}

function cryptfiend(p,{glow,cloth}){
  const {head,body}=p;
  const shell='#663477';
  body[0].color=shell;
  body[0].sy=1.72;
  body[0].y=.303;
  // Keep an arch of team color around a ridged chitin plate.
  for(let i=body.length-1;i>=0;i--){
    const a=body[i];
    if(a.kind==='rock')body.splice(i,1);
    else if(a.color===cloth){
      a.kind='sphere';a.sx=1.823;a.sy=.796;a.y=.674;
    }
  }
  put(body,'rock',ink,0,.874,-.597,1.364,.751,1.578);
  put(body,'leaf',glow,0,1.137,-.62,.567,.774,.213,PI/2);
  head[0].color='#2d193f';
  for(const a of head.slice()){
    if(a.kind==='sphere'&&a.y>.2){
      a.color=glow;
      if(Math.abs(a.x)<.2){a.sx=.222;a.sy=.269;a.sz=.24;}
      put(head,'rock',ink,a.x,a.y,a.z-.064,a.sx*1.32,a.sy*1.39,a.sz*1.254);
    }
    if(a.kind==='cone'){a.sy=.988;a.sx=.312;a.rx=2.703;a.rz=Math.sign(a.x)*.106;}
  }
  for(const d of sides){
    for(let i=0;i<3;i++)put(body,'fang',i===1?cloth:ivory,
      d*(.534-i*.038),.836,-.317-i*.349,.49,.776,.141,-.48,d*1.18,-d*.77);
    for(let i=0;i<4;i++){
      const leg=p['leg'+(d<0?'L':'R')+i];
      leg[0].color=steel;
      leg[1].color=shell;
      p['tip'+(d<0?'L':'R')+i][0].color='#3d2b50';
      const spine=leg.find(a=>a.kind==='cone');
      spine.sy=i===0?.918:.59;spine.color=i===0?ivory:shell;
    }
    put(head,'cone','#862491',d*.457,.36,.272,.258,.832,.254,-.99,0,-d*.786);
  }
}

function necromancer(p,{glow,fabric}){
  const {head,body,handR}=p;
  const moss='#49765c';
  for(const a of head){
    if(a.kind==='cone'&&a.color===fabric){a.sy=1.51;a.y=.722;a.z=-.53;a.rx=-1.031;}
    if(a.kind==='box'&&a.y>.5){a.color=moss;a.sy=.158;a.sz=.346;a.z=.405;}
  }
  put(head,'armor',ink,0,.321,.377,.888,.593,.488);
  for(const d of sides){
    put(head,'leaf',glow,.165*d,.317,.628,.184,.256,.067,0,0,-d*1.164);
    put(head,'fang',moss,d*.452,.125,.302,.423,1.117,.211,0,d*.71,-d*.143);
    put(body,'mantle',moss,d*.448,.745,-.283,.761,1.224,.191,.231,d*.73,d*.263);
    put(body,'fang',ivory,d*.352,.799,.493,.351,.487,.124,0,d*.451,-d*.34);
    put(handR,'cone',glow,d*.096,2.116,0,.307,d>0?.973:.617,.349,-.561,0,-d*.235);
    put(head,'leaf','#a3ac7e',d*.222,.605,.589,.154,.565,.039,.204,0,d*1.203);
  }
  for(const a of handR)if(a.kind==='cylinder')a.color=a.sy>1?'#3e2b3a':'#a27951';
}

// The two hovering units share a pose, but the Siren streams out
// horizontally while the Reaper has a long, pointed cowl and robes.
function shroud(p,{cloth},edge){
  const {body,cape}=p;
  for(let i=body.length-1;i>=0;i--)if(body[i].y<0)body.splice(i,1);
  put(body,'taper',ink,0,-.256,0,1.061,.876,.936);
  put(body,'sash',cloth,0,-.312,.494,.499,1.171,.114,.036);
  cape.length=2;
  cape[0].color=ink;
  cape[0].sy=1.087;
  cape[1].color=edge;
  cape[1].sy=.934;
  for(const d of sides){
    const arm=p[d<0?'armL':'armR'];
    arm.length=1;
    put(arm,'armor',cloth,0,.084,0,.729,.451,.561,-.48,0,-d*.32);
    for(let i=0;i<3;i++)put(arm,'fang',i===1?cloth:edge,d*(.073+.12*i),.016,.228-i*.165,.469,.711,.21,.03,d*.366,d*.582);
    for(let j=0;j<2;j++)put(body,'cone',j?edge:ink,d*(.303+j*.078),-.519,.144-.523*j,
      .516,1.584-j*.231,.561,-2.813+j*.341,0,-d*.188);
  }
}

function banshee(p,c){
  const {head,body}=p;
  shroud(p,c,'#4bb9c4');
  head.length=0;
  put(head,'sphere','#acd9e8',0,.23,.056,.921,1.076,.91);
  put(head,'leaf',ink,0,-.023,.449,.49,.321,.132,-.182);
  put(head,'sphere','#d1f6ff',0,.501,-.195,1.1,.857,1.013);
  for(const d of sides){
    put(head,'leaf',ink,d*.194,.301,.455,.391,.307,.098,0,d*.416,-d*1.184);
    put(head,'leaf',c.glow,d*.171,.285,.506,.205,.214,.083,0,d*.416,-d*1.184);
    put(head,'fang','#32768e',d*.265,.135,.429,.143,.404,.087,0,d*.437,-d*.364);
    put(head,'leaf','#ecfeff',d*.284,.561,.353,.633,.742,.267,.23,0,-d*.971);
    // Two sweeps of hair, parting at the brow and curling back over the cape.
    for(let i=0;i<3;i++){
      const color=['#ebfeff','#96dfe5','#4cabbf'][i];
      put(head,'taper',color,d*(.394+.048*i),.527-.186*i,-.237,.52,1.136,.434,-1.22-i*.239,0,-d*.249);
      put(head,'cone',color,d*(.576+.116*i),.682-.338*i,-1.074,.368,1.289,.477,-1.111-i*.441,0,-d*.136);
    }
    put(body,'cone',c.glow,d*.389,-.546,-.627,.238,1.684,.282,-2.411,0,-d*.199);
  }
}

function reaper(p,c){
  const {head,handR}=p;
  shroud(p,c,'#692592');
  head.length=0;
  put(head,'sphere','#692592',0,.317,-.124,1.28,1.214,1.132);
  put(head,'cone',c.fabric,0,.851,-.351,1.186,1.614,1.12,-.454);
  put(head,'armor',ink,0,.238,.221,.951,1.23,.787);
  put(head,'fang','#d0afcf',0,-.03,.655,.596,.893,.259,-.221);
  put(head,'leaf',ink,0,.076,.798,.163,.226,.056);
  for(const d of sides){
    put(head,'fang','#a88fae',d*.245,.055,.605,.376,.95,.194,0,d*.419,-d*.204);
    put(head,'fang',c.fabric,d*.467,.178,.329,.621,1.478,.451,.228,d*.235,-d*.276);
    put(head,'leaf',ink,d*.201,.295,.719,.377,.411,.096,0,d*.347,-d*1.142);
    put(head,'leaf',c.glow,d*.201,.295,.767,.209,.291,.085,0,d*.347,-d*1.142);
    put(head,'leaf','#7c37b0',d*.228,.65,.481,.779,.985,.358,-.143,d*.25,d*.822);
  }
  handR.length=1;
  put(handR,'cylinder','#574165',0,.37,0,.152,2.512,.157);
  for(let j=0;j<5;j++){
    const angle=.246*j,y=.26+1.35*Math.cos(angle),z=1.35*Math.sin(angle);
    put(handR,'box','#b394ca',0,y,z,.159,.344-.054*j,.413,angle);
    put(handR,'box',c.glow,0,y-.145+j*.025,z-.056,.164,.065,.387,angle);
  }
  put(handR,'cone',c.glow,0,.681,1.29,.166,.558,.168,2.784);
  put(handR,'rock',c.glow,0,1.591,-.114,.316,.413,.317);
}

function abomination(p,c){
  const {head,body,armR}=p;
  head.splice(1,6);
  for(const a of head){
    if(a.kind==='armor'&&a.color!==c.skin){a.sy=.244;a.y=.031;a.sx=.96;}
    if(a.kind==='sphere'&&a.z>.4){
      a.kind='rock';
      if(a.x>0){a.color=ink;a.sx=.269;a.sy=.193;}
      else if(a.color==='#ffdf47'){a.color=c.glow;a.sx=.213;a.sy=.184;}
    }
    if(a.kind==='cone'&&a.color===c.skin){a.sy=.418;a.y=.156;}
  }
  put(head,'sash','#713447',.237,.316,.517,.187,.652,.085,-.117,.221,-.574);
  for(let j=-1;j<=1;j++)put(head,'box',ivory,.239+j*.057,.311+j*.105,.573-j*.014,.204,.042,.082,0,.192,.245);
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
  // The boils on the shoulder ride its swing, separate from the belly.
  for(const [part,x,y,z,r] of [[p.armL,-.08,.243,-.183,.56],[p.armL,.132,.241,.107,.369],
    [body,-.648,.514,.714,.299],[body,-.482,.711,.728,.168],[body,.236,.543,-.418,.466]]){
    put(part,'rock','#688135',x,y,z,r,r,r);
    put(part,'rock',c.glow,x-.067,y+.084,z+.063,r*.692,r*.684,r*.728);
  }
}

function graveengine(p,c){
  const {body,weapon}=p;
  // An open bone cage with a turning spirit suspended in the middle.
  for(let i=body.length-1;i>=0;i--){
    const part=body[i];
    if(part.kind==='cone')body.splice(i,1);
    else if(part.kind==='leaf'&&part.z>1.4)part.y-=.284;
  }
  body[0].color='#37293b';
  put(body,'armor',ink,0,.694,1.361,.612,.489,.476);
  for(let i=-1;i<=1;i++)put(body,'fang',ivory,i*.159,.755,1.551,.269,.336,.137);
  weapon.length=0;
  put(weapon,'rock',c.glow,0,.864,0,1.278,1.475,1.238);
  put(weapon,'band','#a88051',0,.864,0,1.521,1.76,1.41,0,0,.41);
  put(weapon,'cone',c.glow,0,1.527,-.061,.684,1.162,.801,-.468);
  for(const d of sides){
    put(weapon,'cone','#d0ffde',d*.261,1.312,.111,.236,.956,.345,.16,0,-d*.575);
    for(let j=-1;j<=1;j++){
      const x=d*(.883-.083*Math.abs(j));
      put(body,'taper',ivory,x,1.269,j*.718,.315,1.132,.382,.092*j,0,-d*.236);
      put(body,'taper',ivory,x-.059*d,2.102,j*.694,.275,.801,.344,-.27*j,0,d*.471);
      put(body,'cone',ivory,x-.35*d,2.535,j*.511,.256,.721,.296,-.295*j,0,d*.74);
    }
    put(body,'rock',c.glow,d*.21,1.043,1.604,.181,.153,.157,0,0,d*.339);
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
    // A deep band through the spar reads from both sides of the wingbeat.
    wing[1].color=c.cloth;
    wing[1].sy=.366;
    wing[1].sz=.457;
    put(wing,'sash',c.cloth,.797,.098,-.033,.782,1.575,.233,PI/2);
    put(wing,'fang',ivory,.875,.24,.073,.483,1.023,.125,PI/2);
    fan[0].color='#3b82ac';
    fan[0].sy=2.074;
    put(fan,'pinion',ivory,0,.059,.341,1.92,.675,.183,PI/2,0,.098);
    put(fan,'cone',ivory,0,.187,.368,.379,.863,.35,.624);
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
    if(a.kind==='box'){a.rx=.38;a.y=-.207;a.z=1.016;a.color=ivory;}
  }
  for(const d of sides){
    put(head,'rock',ink,d*.377,.318,.742,.36,.357,.327);
    put(head,'leaf',c.glow,d*.424,.324,.86,.358,.314,.152,0,d*.639,-d*.694);
    put(head,'brow',ivory,d*.381,.491,.658,.631,.251,.239,0,d*.784,d*.315);
    put(head,'fang','#537b9d',d*.395,.092,.365,.691,.927,.145,-.534,d*1.382,-d*.265);
    put(head,'cone',c.glow,d*.276,-.139,.978,.139,.531,.173,2.852);
    put(tail,'cone',c.glow,d*.22,.021,-1.94,.275,.979,.211,-1.535,0,-d*.532);
  }
}

function deathknight(p,c){
  const {head,beast,handR,cape}=p;
  const royal='#692a8d',gilt='#c79158';
  for(let i=head.length-1;i>=0;i--){
    const a=head[i];
    if(a.kind==='leaf'||a.kind==='rock'||a.kind==='armor'&&a.y>.4)head.splice(i,1);
  }
  put(head,'sphere',royal,0,.283,-.156,1.197,1.263,1.131);
  put(head,'drum',steel,0,.554,-.024,1.349,.249,1.189);
  put(head,'drum',gilt,0,.567,-.024,1.378,.098,1.229);
  for(let j=0;j<8;j++){
    const angle=j*PI/4,x=Math.sin(angle),z=Math.cos(angle);
    put(head,'pyramid',j%2?steel:gilt,x*.649,.793,z*.556,.359,
      j%2?.597:.866,.351,z*.452,0,-x*.456);
  }
  put(head,'leaf',c.glow,0,.644,.62,.394,.619,.129,-.067);
  beast[1].color=beast[2].color=ivory;
  beast[3].color='#958589';
  for(const a of beast)if(a.kind==='sphere'&&a.color===c.glow){a.sx=.213;a.sy=.146;a.z=.937;}
  for(const d of sides){
    put(head,'fang',royal,d*.462,.044,.151,.561,1.161,.414,0,d*.252,-d*.329);
    put(beast,'rock',ink,d*.116,.712,1.399,.125,.109,.095);
    put(beast,'cone',ivory,d*.192,.464,1.189,.14,.476,.137,2.979);
    put(head,'brow',steel,d*.202,.449,.463,.499,.235,.182,0,d*.262,d*.274);
    put(cape,'fang',royal,d*.619,-.738,-.064,.533,1.846,.176,.255,0,d*.199);
    put(handR,'fang',gilt,0,.315,d*.424,.32,.69,.152,0,PI/2,d*.72+PI);
  }
  for(const a of handR)if(a.kind==='blade'){
    a.sx*=1.47;
    if(a.color===c.glow){a.sy*=1.14;a.x=.021;a.sz=3.12;}
  }
}

const designs={ghoul,skeleton,cryptfiend,necromancer,banshee,reaper,abomination,graveengine,frostwyrm,deathknight};

import { part as put } from './model-parts.js';

// Keep the animated skeletons. Build silhouettes from the woodland portraits
// on their existing joints so the same shapes survive compact rendering.
const sides=[-1,1],side=d=>d<0?'L':'R',dark='#241729',ivory='#fff0cb';
const bark='#72402c',moss='#729034',pine='#154a34',lime='#adc735',rust='#c5481e';
const {PI,cos,sin}=Math;

function beasts(p,{cloth,trim},bear){
  const {horse:b,beast:h,tail}=p;
  b.length=h.length=tail.length=0;
  const fur=bear?'#a55528':'#194754',ruff=bear?'#52271e':'#102136';
  const muzzle=bear?'#df985b':'#4c9996';
  put(b,'sphere',fur,0,1.03,-.17,bear?1.55:1.09,bear?1.48:1.04,2.5);
  put(b,'armor',cloth,0,1.13,-.46,bear?1.62:1.15,bear?1.35:1.03,.93);
  put(b,'sphere',ruff,0,bear?1.31:1.09,.47,bear?1.9:1.28,bear?1.8:1.18,1.54);
  if(bear){
    put(tail,'rock',fur,0,0,-.33,.5,.54,.5);
    put(b,'armor',bark,0,1.94,.45,1.78,.43,1.35);
    put(b,'rock',moss,0,2.09,.43,1.43,.4,1.27);
  }else{
    // The low, long cat carries its tuft in a high curl.
    put(tail,'taper',fur,0,.024,-.484,.28,1.068,.28,-1.521);
    put(tail,'taper',fur,0,.264,-1.187,.231,.773,.237,-.849);
    put(tail,'taper',fur,0,.759,-1.419,.207,.637,.222,.181);
    put(tail,'leaf',muzzle,0,1.145,-1.208,.743,.85,.24,.727,1.389);
  }
  const y=bear?.266:.014;
  put(h,'sphere',fur,0,y,.57,bear?1.6:1.34,bear?1.42:1.16,1.275);
  put(h,'armor',dark,0,y-.214,1.019,.754,.467,.602);
  put(h,'armor',muzzle,0,y-.018,1.066,.86,.362,.646);
  put(h,'rock',dark,0,y+.039,1.38,.466,.278,.235);
  if(bear)put(h,'armor',trim,0,y-.038,1.258,.842,.17,.138);
  for(const d of sides){
    const s=side(d);
    put(h,'rock',ruff,d*.339,y+.369,1.028,bear?.774:.645,.196,.311,0,d*.308,d*.338);
    put(b,'sash',cloth,d*(bear?.813:.58),1.05,-.45,.79,.78,.08,0,d*PI/2);
    put(b,'leaf',trim,d*(bear?.863:.631),1.02,-.45,.58,.52,.04,0,d*PI/2);
    for(const f of ['F','B']){
      const thigh=p['hoof'+s+f][0],shin=p['hock'+s+f][0],paw=p['foot'+s+f][0];
      thigh.color=fur;
      shin.color=paw.color=ruff;
      thigh.sx=bear?.64:.444;thigh.sz=bear?.73:.518;
      shin.sx=bear?.481:.297;shin.sz=bear?.55:.351;
      paw.sx=bear?.62:.422;paw.sz=bear?.751:.585;
      // Wide pads read as paws even when the legs are moving together.
      paw.z=.049;
      if(f==='F')put(p['foot'+s+f],'rock',bear?'#b77540':'#2c6971',0,.043,paw.sz*.45,paw.sx*.894,.205,.218);
    }
    put(h,'rock',dark,d*.351,y+.19,1.077,.492,.339,.226,0,d*.464,d*.25);
    put(h,'leaf','#ffb51b',d*.35,y+.19,1.178,.313,.276,.084,0,d*.471,-d*1.199);
    put(h,'rock',dark,d*.341,y+.194,1.221,.069,.147,.057,0,d*.451);
    put(h,'cone',ivory,d*.256,y-(bear?.263:.327),1.286,.18,bear?.36:.635,.176,3.012);
    if(bear){
      put(h,'sphere',fur,d*.575,.841,.38,.617,.592,.426);
      put(h,'rock',ruff,d*.583,.867,.535,.374,.414,.191);
      put(h,'torus',trim,d*.424,.158,1.018,.299,.3,.55,0,d*.56);
      for(let j=0;j<3;j++){
        put(b,'shield',j===1?moss:bark,d*(.807-.087*j),1.526+j*.069,.838-j*.491,.82,1.127,.228,-1.235,d*1.129,-d*.881);
        put(b,'rock',trim,d*(.901-.07*j),1.642+j*.069,.922-j*.494,.179,.161,.178);
      }
      put(b,'leaf',trim,d*.528,2.025,.763,.765,1.092,.207,1.14,d*.356,d*.517);
      put(h,'fang',ruff,d*.594,.105,.743,.625,.856,.276,.25,d*.598,-d*.373);
    }else{
      put(h,'cone',ruff,d*.44,.481,.469,.477,.859,.439,-.471,0,-d*.48);
      put(h,'cone',muzzle,d*.469,.533,.592,.224,.484,.214,-.478,0,-d*.465);
      for(let j=0;j<3;j++)put(h,'fang',j===1?muzzle:fur,d*.524,.188-j*.159,.68-j*.083,.435,.596,.172,.64,d*.89,-d*.23);
      for(let j=0;j<2;j++)put(b,'fang',muzzle,d*.44,1.365,.686-j*.393,.405,.584,.155,.235,d*.81,d*.26);
    }
  }
}

function oak(p,c){
  const {head:h,body:b}=p;
  h.length=b.length=0;
  c.glow='#ffac33';
  put(b,'taper',bark,0,.453,0,1.44,1.53,1.19,PI);
  put(b,'armor',c.cloth,0,.26,0,1.46,.293,1.22);
  put(h,'armor','#804226',0,.22,.026,1.285,1.404,1.09);
  put(h,'rock','#b57847',0,.055,.632,.264,.342,.271);
  put(h,'rock',dark,0,-.111,.663,.441,.106,.124);
  put(h,'rock',rust,0,.89,-.07,1.62,.905,1.337);
  put(h,'rock','#fb9522',-.124,1.132,.073,1.182,.548,1.054);
  put(h,'fang','#8e502c',0,-.444,.512,.747,.872,.305);
  put(b,'leaf',c.glow,0,.215,.64,.512,.372,.145);
  for(const d of sides){
    put(h,'rock',dark,d*.23,.199,.492,.582,.364,.28,0,d*.28,d*.24);
    put(h,'rock',c.glow,d*.236,.172,.591,.372,.166,.135,0,d*.26,d*.24);
    put(h,'rock','#a5683d',d*.302,.364,.497,.746,.29,.371,0,d*.23,d*.357);
    put(h,'fang','#b4723e',d*.331,-.188,.512,.603,.841,.34,0,d*.471,-d*.382);
    put(h,'cone',bark,d*.76,.878,0,.281,1.21,.31,-.31,0,-d*.84);
    put(h,'rock','#ea781d',d*.691,.96+d*.059,-.093,.971,.715,1.117);
    put(h,'leaf','#ffb72b',d*.87,1.095+d*.051,.184,.652,.793,.189,0,0,-d*1.278);
    put(h,'cone',bark,d*.747,.954,.379,.247,1.158,.231,-.168,0,-d*.511);
    const arm=p['arm'+side(d)],hand=p['hand'+side(d)];
    arm.length=0;
    put(arm,'armor',bark,0,-.114,0,.964,1.013,.965);
    put(arm,'rock',moss,0,.22,0,1.18,.69,1.19);
    put(arm,'leaf',lime,d*.184,.379,.34,.587,.756,.183,-.516,0,-d*.896);
    put(arm,'leaf','#355830',d*.359,.188,.219,.611,.877,.215,.597,0,-d*.629);
    put(arm,'leaf',c.trim,0,-.024,.484,.427,.478,.125);
    put(arm,'armor',c.cloth,0,-.306,0,.994,.212,.988);
    for(const part of hand)part.color=part.z>.27?'#aa6738':bark;
    for(const part of p['boot'+side(d)])part.color=bark;
    for(const part of p['shin'+side(d)])part.color=part.sy>.2?bark:moss;
    for(const part of p['elbow'+side(d)])part.color=bark;
    put(b,'fang','#af6d36',d*.509,.477,.424,.561,1.098,.268,0,d*.336,d*.29);
    put(b,'leaf',lime,d*.417,.752,.523,.527,.572,.112,0,0,d*.73);
  }
}

function owl(p,c){
  const {body:b,head:h,tail}=p;
  // A short fanned tail and round, barred wings replace the gryphon's spines.
  b.length=tail.length=h.length=0;
  const frost='#f6f1df',silver='#747788',gold='#d7913c';
  put(b,'sphere','#e2dbc8',0,-.05,0,1.49,1.485,2.158);
  put(b,'armor',c.cloth,0,.323,-.23,1.424,.659,1.159);
  put(h,'sphere',frost,0,.218,.209,1.996,1.847,1.592);
  put(h,'cone',dark,0,.019,1.199,.421,.567,.421,2.826);
  for(let j=-2;j<=2;j++)put(tail,'leaf',j%2?silver:frost,j*.287,.029-.023*Math.abs(j),-.497,1.036,1.555,.116,-PI/2,0,j*.244);
  for(const d of sides){
    put(h,'armor',silver,d*.381,.229,.806,1.018,.211,1.092,PI/2);
    put(h,'sphere',frost,d*.381,.223,.896,.922,.936,.355);
    put(h,'sphere',dark,d*.352,.255,1.021,.626,.586,.287);
    put(h,'rock','#a8ea4b',d*.352,.261,1.136,.363,.404,.123);
    put(h,'rock',dark,d*.352,.262,1.196,.137,.274,.057);
    put(h,'rock',ivory,d*.42,.512,1.004,1.136,.39,.412,0,d*.147,d*.386);
    put(h,'leaf',gold,d*.407,.853,.688,.487,.692,.171,-.547,0,-d*.89);
    put(b,'cone',gold,d*.302,-.657,.527,.238,.534,.284,2.492);
    const wing=p['wing'+side(d)],fan=p['fan'+side(d)];
    wing.length=fan.length=0;
    // Broad cream feathers over slate tips, with a single amber band.
    // The outboard fan folds on the last inch of the inboard feathers.
    for(let j=0;j<5;j++){
      const primary=1.867-.072*(j-2)**2;
      put(wing,'pinion',j===0?c.cloth:frost,0,.051-j*.044,.338-j*.227,1.71,1.87,.145,PI/2,0,-.048*j);
      put(fan,'pinion',j%2?silver:'#d6cdc0',-.123,.065-j*.059,.317-j*.161,primary,2.298,.143,PI/2,0,-.244*j);
      put(fan,'pinion',j===1||j===3?gold:frost,-.115,.161-j*.038,.346-j*.153,primary*.746,1.935,.149,PI/2,0,-.224*j);
    }
    put(wing,'pinion',gold,.039,.123,.203,1.61,1.663,.098,PI/2);
    put(wing,'pinion',ivory,.051,.169,.147,1.092,1.134,.117,PI/2);
    put(wing,'pinion',silver,0,.103,-.187,1.311,1.271,.131,PI/2,0,-.139);
  }
}

function hurler(p,c){
  c.glow='#ff8714';
  p.ammo.length=0;
  put(p.ammo,'sphere',c.glow,0,.342,0,1.385,1.501,1.385);
  put(p.weapon,'armor',bark,0,.435,-1.486,1.536,.387,1.57);
  for(let i=0;i<6;i++){
    const a=i*PI/3;
    put(p.ammo,'leaf',i%2?rust:'#92341b',.602*sin(a),.334,.602*cos(a),1.076,1.327,.185,-.157*cos(a),a,.157*sin(a));
    put(p.weapon,'cone',c.trim,.715*sin(a),.819,.715*cos(a)-1.481,.222,.936,.233,-.309*cos(a),0,.309*sin(a));
  }
  for(const d of sides)put(p.body,'taper',bark,d*.397,.839,-.632,.279,1.666,.31,.912);
  for(const part of p.body){
    if(part.kind==='leaf'&&Math.abs(part.x)>.8&&part.y>.8){
      part.color=part.color===c.trim?lime:moss;
      part.sy=.902-.242*part.z;
      part.rx=-.618+.531*part.z;
    }
    if(part.color==='#894329')part.color='#5e2a1a';
  }
  for(const d of sides)for(const axle of ['F','B']){
    const wheel=p['wheel'+side(d)+axle];
    for(const part of wheel){
      if(part.kind==='box')part.color='#926138';
      if(part.color==='#392b39')part.color='#512f24';
    }
  }
}

// A common face leaves the silhouette free for headdresses and hair.
function face(h,skin,brow,eyes,tilt=.214){
  h.length=0;
  put(h,'sphere',skin,0,.211,.088,1.049,1.025,.978);
  put(h,'rock',skin,0,.108,.561,.163,.169,.153);
  put(h,'rock','#722733',0,-.027,.518,.233,.067,.063);
  for(const d of sides){
    put(h,'rock',dark,d*.219,.205,.531,.31,.218,.148,0,d*.247,d*tilt);
    put(h,'rock',eyes,d*.212,.194,.591,.263,.171,.083,0,d*.252,d*tilt);
    put(h,'box',dark,d*.195,.209,.626,.079,.104,.037);
    put(h,'rock',brow,d*.214,.321,.55,.423,.104,.114,0,d*.281,d*tilt);
  }
}

function mantle(p,c,color,tip){
  for(const d of sides){
    const arm=p['arm'+side(d)];
    arm.length=1;
    put(arm,'armor',c.cloth,0,0,0,.678,.47,.656,0,0,-d*.29);
    for(let j=-1;j<=1;j++)put(arm,'leaf',j===0?tip:color,d*.161,.201-.064*Math.abs(j),j*.192,.672,.983,.138,0,d*.249,-d*(1.08-.32*j));
  }
}

function dryad(p,c){
  const h=p.head;
  face(h,'#df8959',pine,lime,.144);
  mantle(p,c,moss,lime);
  put(h,'sphere',moss,0,.454,-.173,1.195,.863,1.123);
  for(const d of sides){
    put(h,'cone',c.skin,d*.579,.251,.041,.274,.961,.279,-.453,0,-d*1.186);
    put(h,'leaf',lime,d*.274,.596,.372,1.121,.801,.237,0,d*.424,-d*1.187);
    put(h,'fang',moss,d*.474,.096,.321,.482,1.152,.286,0,d*.47,-d*.275);
    put(h,'cone','#a86734',d*.543,.701,-.041,.183,.963,.182,-.36,0,-d*.614);
    for(let i=0;i<3;i++)put(h,'leaf',i===1?lime:pine,d*(.28+.121*i),.038,-.517+.122*i,.751,1.764-.222*i,.246,.631,0,d*.292);
    put(h,'leaf','#c8de51',d*.334,.616,-.238,.849,1.357,.242,.976,0,-d*.683);
    put(p.body,'leaf',moss,d*.378,-.09,.273,.871,1.039,.109,-.358,d*.67,d*.56);
  }
  // The flared thorn points away from the jaw in the resting hand.
  Object.assign(p.dart[1],{color:'#ffcf56',sx:.336,sy:.877});
  put(p.dart,'leaf',lime,.149,1.562,.011,.522,.738,.167,0,.143,-.741);
}

function druid(p,c){
  const h=p.head;
  face(h,c.skin,ivory,lime,.351);
  mantle(p,c,pine,moss);
  for(const a of [p.body,p.cape])for(const part of a)if(part.color===c.fabric)part.color=pine;
  // Hood and curled crook, with a hanging lime-green seed.
  put(h,'sphere',pine,0,.385,-.154,1.496,1.469,1.211);
  put(h,'taper',pine,0,.724,-.391,1.172,1.113,1.134,-1.026);
  put(h,'cone','#387747',0,.779,-.971,.782,1.186,.742,-2.196);
  put(h,'leaf',lime,0,.804,.398,.618,.524,.16,-.328);
  for(const d of sides){
    put(h,'taper',pine,d*.525,.177,.198,.442,1.182,.751,0,0,d*.196);
    put(h,'box',c.trim,d*.305,.598,.473,.751,.106,.256,.319,0,-d*.404);
    put(h,'cone','#d7bf9d',d*.221,-.297,.481,.623,1.246,.461,-.182,0,PI+d*.132);
    put(h,'rock',ivory,d*.201,.037,.641,.621,.221,.336,0,0,-d*.372);
  }
  put(h,'cone',ivory,0,-.477,.634,.594,1.406,.447,-.247,0,PI);
  put(h,'cylinder',c.trim,0,-.768,.74,.283,.155,.31,-.271);
  p.handR.length=5;
  put(p.handR,'torus',bark,0,1.746,0,.921,1.024,1.192);
  put(p.handR,'leaf',c.glow,0,1.775,0,.795,.648,.199);
  put(p.handR,'leaf',lime,.449,2.006,0,.704,.817,.213,0,0,-.707);
}

function sylva(p,c){
  const h=p.head;
  c.glow='#ffb228';
  face(h,'#ed9562','#70261c',c.glow,.217);
  mantle(p,c,c.trim,'#ffd862');
  put(h,'sphere',rust,0,.357,-.235,1.19,1.042,.97);
  put(h,'torus',c.glow,0,.555,-.573,1.727,1.727,1.225,-.288);
  put(h,'leaf',c.trim,0,.646,.498,.686,.642,.204);
  for(const d of sides){
    put(h,'cone',c.skin,d*.591,.237,.013,.21,.757,.233,-.287,0,-d*1.15);
    put(h,'leaf','#e16631',d*.277,.581,.341,.81,.791,.35,0,d*.451,-d*1.123);
    put(h,'taper','#9b3621',d*.347,-.013,-.454,.782,1.496,.778,.562,0,PI+d*.28);
    put(h,'fang','#e26229',d*.473,.005,.282,.507,.995,.212,0,d*.288,-d*.216);
    put(h,'fang',rust,d*.596,-.228,-.516,.819,1.567,.428,.723,0,-d*.445);
    put(h,'taper',c.trim,d*.854,.709,-.07,.191,1.267,.189,0,0,-d*1.216);
    put(h,'cone','#ffd556',d*1.438,1.103,-.084,.194,.784,.183,0,0,-d*.447);
    put(h,'cone',c.trim,d*.906,1.097,-.068,.137,.839,.127,0,0,d*.479);
    put(h,'leaf',rust,d*1.179,.714,.011,.57,.618,.137,0,0,d*.49);
    put(p.body,'sash',rust,d*.419,-.264,.216,.422,1.288,.147,-.093,d*.58,d*.284);
  }
  // A solar bloom in place of the healer's crook.
  p.handR.length=5;
  for(let j=0;j<7;j++){
    const a=j*PI*2/7;
    put(p.handR,'leaf',j%2?rust:c.trim,.373*sin(a),1.721+.373*cos(a),0,.622,.65,.174,0,0,-a);
  }
  put(p.handR,'rock',c.glow,0,1.721,0,.666,.672,.61);
  p.handL.length=1;
  put(p.handL,'rock',c.glow,0,.305,.047,.415,.449,.431);
}

function moth(p,c){
  const h=p.head,b=p.body,plum='#492043',lilac='#d797fc',rose='#a947ac';
  face(h,'#d9a0ea',plum,'#ffb627',.297);
  mantle(p,c,plum,rose);
  put(h,'sphere',plum,0,.379,-.163,1.218,1.111,1.064);
  for(let i=b.length-1;i>=0;i--){
    // Remove the old diamond-shaped wings, including their luminous tips.
    if((b[i].kind==='rock'&&b[i].sx===.87)||b[i].kind==='cone')b.splice(i,1);
  }
  for(const d of sides){
    const hand=p['hand'+side(d)];
    hand.length=1;
    put(hand,'leaf',c.trim,0,.024,.126,.545,.594,.216,.866);
    put(hand,'rock',c.glow,0,.211,.224,.248,.326,.239);
    put(h,'leaf',lilac,d*.483,.127,.163,.896,1.31,.329,.63,0,-d*.339);
    put(h,'cone','#ce8adb',d*.568,.254,.117,.229,1.024,.176,-.127,0,-d*1.194);
    put(h,'leaf',rose,d*.49,.721,.214,.464,.963,.158,0,0,-d*1.088);
    put(h,'box',c.trim,d*.432,.688,.303,.049,.929,.036,0,0,-d*1.088);
    // Sweep the upper pair back so the eye markings show in profile. The
    // pale hindwings trail lower, clear of the hands during casting.
    put(b,'leaf',plum,d*.972,.889,-.785,1.991,2.002,.178,-.105,d*.477,-d*.744);
    put(b,'leaf',rose,d*.972,.889,-.785,1.649,1.746,.219,-.105,d*.477,-d*.744);
    put(b,'rock',c.trim,d*1.187,1.097,-.924,.709,.736,.371,-.105,d*.477);
    put(b,'rock',plum,d*1.187,1.097,-.924,.431,.515,.446,-.105,d*.477);
    put(b,'leaf',lilac,d*.921,.004,-.615,1.636,1.828,.183,.194,d*.314,-d*2.25);
    put(b,'leaf',rose,d*.935,-.019,-.624,1.191,1.221,.239,.194,d*.314,-d*2.25);
  }
}

function spore(p,c){
  const {head:h,body:b}=p;
  // A squat, leafy stalk replaces the rib cage of the shared crouching rig.
  b.length=0;
  put(b,'taper',pine,0,.426,0,1.161,1.327,1.001);
  put(b,'armor',c.cloth,0,.421,0,1.169,.411,1.023);
  put(b,'armor',moss,0,.866,0,1.313,.472,1.168);
  face(h,'#f7c580',bark,'#ffdf5b',.331);
  put(h,'armor','#ffb03f',0,.555,-.134,2.356,.392,2.211,-.176);
  put(h,'sphere','#c12817',0,.712,-.122,2.454,1.029,2.367,-.176);
  put(h,'sphere','#f3431d',0,.876,-.224,2.064,1.042,1.934,-.15);
  put(h,'rock',ivory,.043,1.376,-.298,.593,.174,.481);
  for(let j=0;j<6;j++){
    const a=j*PI/3;
    put(h,'rock',ivory,.821*sin(a),1.113+.109*cos(a),.824*cos(a)-.177,.391,.22,.394,.54*cos(a),0,-.54*sin(a));
  }
  for(const d of sides){
    put(h,'box',rust,d*.307,.072,.497,.175,.063,.074,0,d*.547,d*.39);
    put(h,'leaf',moss,d*.519,.071,-.043,.831,1.009,.281,0,d*.579,d*.179);
    put(b,'leaf',lime,d*.363,.672,.49,.723,.83,.19,0,d*.408,d*1.033);
    put(b,'rock',rust,d*.119,.693,.579,.257,.276,.227);
    const arm=p['arm'+side(d)];
    arm.length=1;
    put(arm,'armor',c.cloth,0,.02,0,.646,.479,.699);
    p['elbow'+side(d)][0].color=c.cloth;
    p['hand'+side(d)][0].color='#dea462';
  }
}

export function grove(id,p,c,spec){
  if(spec.type==='beast')beasts(p,c,id==='briarhide');
  if(id==='oak')oak(p,c);
  if(id==='owl')owl(p,c);
  if(id==='briarshot')hurler(p,c);
  if(id==='dryad')dryad(p,c);
  if(id==='druid')druid(p,c);
  if(id==='sylva')sylva(p,c);
  if(id==='moth')moth(p,c);
  if(id==='spore')spore(p,c);
}

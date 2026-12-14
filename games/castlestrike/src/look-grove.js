import { part as put } from './model-parts.js';

// Keep the animated skeletons. Build silhouettes from the woodland portraits
// on their existing joints so the same shapes survive compact rendering.
const sides=[-1,1],side=d=>d<0?'L':'R',dark='#241729',ivory='#fff0cb';
const bark='#72402c',moss='#729034',pine='#154a34',lime='#adc735',rust='#c5481e';
const {PI,cos,sin}=Math;

function beasts(p,{cloth,trim},bear){
  const {horse:b,beast:h,tail}=p;
  b.length=h.length=tail.length=0;
  const fur=bear?'#884224':'#113c48',ruff=bear?'#55271b':'#0e2032';
  const muzzle=bear?'#d58b4c':'#428184';
  put(b,'sphere',fur,0,1.03,-.17,bear?1.55:1.09,bear?1.48:1.04,2.5);
  put(b,'armor',cloth,0,1.13,-.46,bear?1.62:1.15,bear?1.35:1.03,.93);
  put(b,'sphere',ruff,0,bear?1.31:1.04,.47,bear?1.9:1.18,bear?1.8:1.08,1.54);
  if(bear){
    put(tail,'rock',fur,0,0,-.33,.5,.54,.5);
    put(b,'armor',bark,0,1.94,.45,1.78,.43,1.35);
    put(b,'rock',moss,0,2.09,.43,1.43,.4,1.27);
  }else{
    // The low, long cat carries its tuft in a high curl.
    put(tail,'taper',fur,0,.15,-.61,.25,1.32,.26,-1.32);
    put(tail,'taper',fur,0,.59,-1.21,.17,.76,.19,-.26);
    put(tail,'leaf',muzzle,0,.99,-1.15,.65,.66,.23,.39,1.4);
  }
  const y=bear?.28:-.04;
  put(h,'sphere',fur,0,y,.57,bear?1.48:1.22,bear?1.34:1.07,1.25);
  put(h,'armor',dark,0,y-.16,1.02,.72,.42,.52);
  put(h,'armor',muzzle,0,y+.008,1.05,.78,.36,.57);
  put(h,'rock',dark,0,y+.067,1.334,.41,.26,.23);
  if(bear)put(h,'armor',trim,0,y-.012,1.254,.783,.185,.138);
  for(const d of sides){
    const s=side(d);
    put(h,'rock',ruff,d*.313,y+.341,1.024,bear?.707:.555,.198,.25,0,d*.308,d*.338);
    put(b,'sash',cloth,d*(bear?.813:.58),1.05,-.45,.79,.78,.08,0,d*PI/2);
    put(b,'leaf',trim,d*(bear?.863:.631),1.02,-.45,.58,.52,.04,0,d*PI/2);
    for(const f of ['F','B']){
      const thigh=p['hoof'+s+f][0],shin=p['hock'+s+f][0],paw=p['foot'+s+f][0];
      thigh.color=fur;
      shin.color=paw.color=ruff;
      if(bear){
        thigh.sx=.64;thigh.sz=.73;
        shin.sx=.481;shin.sz=.55;
        paw.sx=.59;paw.sz=.709;
      }
    }
    put(h,'rock',dark,d*.328,y+.163,1.063,.403,.266,.196,0,d*.38,d*.31);
    put(h,'leaf','#ffb51b',d*.324,y+.169,1.158,.277,.255,.074,0,d*.38,-d*1.07);
    put(h,'cone',ivory,d*.255,y-(bear?.193:.291),1.21,.18,bear?.33:.63,.16,PI);
    if(bear){
      put(h,'sphere',fur,d*.53,.809,.38,.56,.54,.36);
      put(h,'rock',ruff,d*.53,.838,.502,.334,.365,.173);
      put(h,'torus',trim,d*.424,.158,1.018,.299,.3,.55,0,d*.56);
      for(let j=0;j<3;j++){
        put(b,'shield',j===1?moss:bark,d*.8,1.64-j*.06,.85-j*.52,.791,.96,.235,0,d*1.226,.28);
        put(b,'rock',trim,d*.929,1.77-j*.06,.85-j*.52,.179,.161,.178);
      }
      put(b,'leaf',trim,d*.573,2.056,.696,.751,.859,.182,1.139,0,d*.517);
    }else{
      put(h,'cone',ruff,d*.414,.455,.442,.391,.721,.35,-.48,0,-d*.49);
      put(h,'cone',muzzle,d*.446,.504,.53,.173,.369,.165,-.49,0,-d*.49);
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
  put(h,'armor',bark,0,.22,.026,1.24,1.38,1.09);
  put(h,'rock','#a96936',0,.055,.547,.24,.396,.265);
  put(h,'rock',dark,0,-.118,.539,.49,.115,.152);
  put(h,'rock',rust,0,.89,-.07,1.59,.754,1.33);
  put(h,'rock','#ffb734',0,1.107,.081,.85,.393,.866);
  put(b,'leaf',c.glow,0,.215,.64,.512,.372,.145);
  for(const d of sides){
    put(h,'rock',dark,d*.23,.199,.492,.582,.364,.28,0,d*.28,d*.24);
    put(h,'rock',c.glow,d*.234,.18,.585,.338,.134,.134,0,d*.26,d*.24);
    put(h,'rock','#a5683d',d*.302,.364,.497,.746,.29,.371,0,d*.23,d*.357);
    put(h,'fang','#a3653c',d*.295,-.235,.452,.56,1.082,.32,0,d*.471,-d*.23);
    put(h,'cone',bark,d*.76,.878,0,.281,1.21,.31,-.31,0,-d*.84);
    put(h,'rock','#ea781d',d*.689,.848,-.068,1.03,.656,.944);
    put(h,'leaf',lime,d*.963,1.083,.003,.516,.581,.176,0,0,-d*.854);
    put(h,'cone',bark,d*.523,1.058,.14,.199,.707,.192,.176,0,d*.276);
    const arm=p['arm'+side(d)],hand=p['hand'+side(d)];
    arm.length=0;
    put(arm,'armor',bark,0,-.114,0,.964,1.013,.965);
    put(arm,'rock',moss,0,.22,0,1.18,.69,1.19);
    put(arm,'leaf',lime,d*.184,.379,.34,.587,.756,.183,-.516,0,-d*.896);
    put(arm,'leaf','#355830',d*.359,.188,.219,.611,.877,.215,.597,0,-d*.629);
    put(arm,'leaf',c.trim,0,-.024,.484,.427,.478,.125);
    put(arm,'armor',c.cloth,0,-.306,0,.994,.212,.988);
    for(const part of hand)part.color=part.kind==='rock'?bark:'#aa6738';
    for(const part of p['elbow'+side(d)])part.color=bark;
    put(b,'fang','#af6d36',d*.509,.477,.424,.561,1.098,.268,0,d*.336,d*.29);
    put(b,'leaf',lime,d*.417,.752,.523,.527,.572,.112,0,0,d*.73);
  }
}

function owl(p,c){
  const {body:b,head:h,tail}=p;
  // A short fanned tail and round, barred wings replace the gryphon's spines.
  b.length=tail.length=h.length=0;
  const frost='#f7f2e7',silver='#8b869c',gold='#e7a348';
  put(b,'sphere',frost,0,-.05,0,1.49,1.375,2.131);
  put(b,'armor',c.cloth,0,.323,-.23,1.424,.659,1.159);
  put(h,'sphere',frost,0,.191,.222,1.81,1.721,1.426);
  put(h,'cone','#352131',0,.039,1.137,.346,.566,.373,2.83);
  for(let j=-2;j<=2;j++)put(tail,'leaf',j%2?silver:frost,j*.287,.029-.023*Math.abs(j),-.497,1.036,1.555,.116,-PI/2,0,j*.244);
  for(const d of sides){
    put(h,'armor',silver,d*.351,.18,.748,.871,.18,.886,PI/2);
    put(h,'sphere',frost,d*.351,.18,.814,.76,.78,.328);
    put(h,'sphere',dark,d*.314,.208,.932,.511,.474,.21);
    put(h,'rock','#98e236',d*.314,.206,1.021,.29,.278,.094);
    put(h,'rock',dark,d*.313,.207,1.062,.117,.202,.055);
    put(h,'rock',ivory,d*.323,.455,.87,1.011,.312,.458,0,d*.195,d*.429);
    put(h,'leaf',gold,d*.334,.773,.591,.41,.66,.132,-.52,0,-d*.856);
    put(b,'cone',gold,d*.302,-.676,.457,.221,.643,.29,2.632);
    const wing=p['wing'+side(d)],fan=p['fan'+side(d)];
    for(const [i,part] of wing.entries())part.color=i===6?c.cloth:i===7?gold:i===9?silver:frost;
    for(const [i,part] of fan.entries()){
      part.color=i<5?(i%2?silver:frost):i===6?gold:ivory;
      if(i<5){part.sx=1.637-.055*(i-2)**2;part.sy=2.055;}
    }
  }
}

function hurler(p,c){
  c.glow='#ff8714';
  p.ammo.length=0;
  put(p.ammo,'sphere',c.glow,0,.331,0,1.263,1.4,1.263);
  put(p.weapon,'armor',bark,0,.435,-1.486,1.591,.3,1.57);
  for(let i=0;i<7;i++){
    const a=i*PI*2/7;
    put(p.ammo,'leaf',i%2?rust:'#ab431a',.63*sin(a),.275,.63*cos(a),1.143,1.197,.14,.24,a);
    put(p.weapon,'cone',c.trim,.748*sin(a),.8,.748*cos(a)-1.481,.209,.948,.202,-.446*cos(a),0,.446*sin(a));
  }
  for(const part of p.body){
    if(part.kind==='leaf')part.color=part.color===c.trim?lime:moss;
    if(part.color==='#894329')part.color='#5e2a1a';
  }
}

// A common face leaves the silhouette free for headdresses and hair.
function face(h,skin,brow,eyes){
  h.length=0;
  put(h,'sphere',skin,0,.222,.059,.912,.92,.896);
  put(h,'rock',skin,0,.154,.498,.149,.146,.141);
  put(h,'rock','#712e27',0,.018,.441,.207,.067,.047);
  for(const d of sides){
    put(h,'rock',dark,d*.19,.257,.467,.282,.217,.145,0,d*.203,d*.2);
    put(h,'rock',eyes,d*.188,.246,.524,.201,.137,.079,0,d*.195,d*.201);
    put(h,'box',dark,d*.174,.257,.565,.072,.096,.031);
    put(h,'box',brow,d*.192,.37,.501,.344,.079,.091,0,d*.197,d*.264);
  }
}

function mantle(p,c,color,tip){
  for(const d of sides){
    const arm=p['arm'+side(d)];
    arm.length=1;
    put(arm,'armor',c.cloth,0,0,0,.678,.47,.656,0,0,-d*.29);
    for(let j=-1;j<=1;j++)put(arm,'leaf',j===0?tip:color,d*.123,.206-.077*Math.abs(j),j*.19,.675,.953,.12,0,0,-d*(1.09-.255*j));
  }
}

function dryad(p,c){
  const h=p.head;
  face(h,c.skin,pine,lime);
  mantle(p,c,moss,lime);
  put(h,'sphere',moss,0,.454,-.173,1.195,.863,1.123);
  for(const d of sides){
    put(h,'cone',c.skin,d*.579,.251,.041,.274,.961,.279,-.453,0,-d*1.186);
    put(h,'leaf',lime,d*.252,.612,.321,.935,.783,.193,0,d*.45,-d*.855);
    put(h,'fang',moss,d*.437,.102,.304,.49,1.177,.276,0,d*.47,-d*.244);
    put(h,'cone',bark,d*.509,.733,-.083,.164,.803,.182,0,0,-d*.665);
    for(let i=0;i<3;i++)put(h,'leaf',i===1?lime:pine,d*(.32+.116*i),.062,-.642+.143*i,.791,1.892-.238*i,.25,.708,0,d*.236);
    put(h,'leaf','#cae052',d*.376,.737,-.31,.573,1.246,.221,.881,0,-d*.571);
    put(p.body,'leaf',moss,d*.378,-.09,.273,.871,1.039,.109,-.358,d*.67,d*.56);
  }
  p.dart[1].color='#ffcf56';
  put(p.dart,'leaf',lime,0,1.507,.06,.64,.77,.164,0,.212,-.723);
}

function druid(p,c){
  const h=p.head;
  face(h,c.skin,ivory,lime);
  mantle(p,c,pine,moss);
  for(const a of [p.body,p.cape])for(const part of a)if(part.color===c.fabric)part.color=pine;
  // Hood and curled crook, with a hanging lime-green seed.
  put(h,'sphere',pine,0,.385,-.172,1.398,1.386,1.192);
  put(h,'taper',pine,0,.797,-.417,1.04,.964,.955,-.876);
  put(h,'cone',moss,0,.88,-1.034,.689,.914,.586,-1.939);
  put(h,'leaf',lime,0,.811,.363,.486,.556,.138,-.403);
  for(const d of sides){
    put(h,'box',pine,d*.486,.284,.156,.284,1.23,.547,0,0,d*.243);
    put(h,'box',c.trim,d*.31,.63,.407,.811,.116,.266,.322,0,-d*.39);
    put(h,'cone','#dbcec3',d*.242,-.28,.508,.51,1.172,.397,-.282,0,PI+d*.153);
    put(h,'rock',ivory,d*.203,.062,.583,.557,.207,.32,0,0,-d*.36);
  }
  put(h,'cone',ivory,0,-.44,.634,.499,1.388,.39,-.294,0,PI);
  put(h,'cylinder',c.trim,0,-.768,.74,.283,.155,.31,-.271);
  p.handR.length=5;
  put(p.handR,'torus',bark,0,1.746,0,.921,1.024,1.192);
  put(p.handR,'leaf',c.glow,0,1.775,0,.795,.648,.199);
  put(p.handR,'leaf',lime,.454,2.053,0,.727,.824,.256,0,0,-.873);
}

function sylva(p,c){
  const h=p.head;
  c.glow='#ffb228';
  face(h,c.skin,bark,c.glow);
  mantle(p,c,c.trim,'#ffd862');
  put(h,'sphere',rust,0,.357,-.235,1.19,1.042,.97);
  put(h,'torus',c.glow,0,.543,-.681,1.684,1.684,1.238);
  put(h,'leaf',c.trim,0,.628,.428,.617,.616,.193);
  for(const d of sides){
    put(h,'cone',c.skin,d*.591,.237,.013,.21,.757,.233,-.287,0,-d*1.15);
    put(h,'leaf',rust,d*.287,.577,.23,.773,.808,.35,0,d*.623,-d*.855);
    put(h,'cone',rust,d*.491,-.096,-.515,.727,1.953,.776,.562,0,PI+d*.399);
    put(h,'fang','#e26229',d*.445,.021,.248,.538,1.024,.21,0,d*.317,-d*.217);
    put(h,'taper',c.trim,d*.854,.709,-.07,.191,1.267,.189,0,0,-d*1.216);
    put(h,'cone','#ffd556',d*1.434,1.039,-.125,.163,.773,.172,0,0,-d*.446);
    put(h,'cone',c.trim,d*.906,1.097,-.068,.137,.839,.127,0,0,d*.479);
    put(h,'leaf',rust,d*1.179,.679,.033,.474,.527,.112,0,0,d*.45);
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
  put(p.handL,'rock',c.glow,0,.368,0,.434,.466,.433);
}

function moth(p,c){
  const h=p.head,b=p.body,plum='#492043',lilac='#d797fc',rose='#a947ac';
  face(h,'#c897de',plum,'#ffa622');
  mantle(p,c,plum,rose);
  put(h,'sphere',plum,0,.385,-.144,1.101,.961,.981);
  for(let i=b.length-1;i>=0;i--){
    // Remove the old diamond-shaped wings, including their luminous tips.
    if(b[i].kind==='rock'&&b[i].sx===.87)b.splice(i,1);
    else if(b[i].kind==='cone')b[i].color=lilac;
  }
  for(const d of sides){
    put(h,'leaf',lilac,d*.492,.102,.135,.692,1.129,.356,.561,0,-d*.219);
    put(h,'cone','#ce8adb',d*.568,.254,.117,.229,1.024,.176,-.127,0,-d*1.194);
    put(h,'leaf',rose,d*.49,.742,.163,.476,.971,.135,0,0,-d*1.069);
    put(h,'box',c.trim,d*.426,.711,.228,.054,.941,.036,0,0,-d*1.069);
    // Wing eyespots are paired so they can be read from behind too.
    put(b,'leaf',plum,d*.99,.894,-.596,1.92,2.012,.209,-.27,0,-d*.744);
    put(b,'leaf',lilac,d*.912,.171,-.581,1.639,1.72,.173,.264,0,-d*1.978);
    put(b,'leaf',rose,d*.979,.882,-.592,1.568,1.832,.26,-.27,0,-d*.744);
    put(b,'rock',c.trim,d*1.183,1.098,-.652,.578,.595,.413);
    put(b,'rock',plum,d*1.183,1.098,-.652,.353,.389,.507);
    put(b,'leaf',rose,d*1.049,.145,-.576,.956,.971,.237,.264,0,-d*1.978);
  }
}

function spore(p,c){
  const h=p.head;
  face(h,'#efb874',bark,'#ffdf5b');
  put(h,'armor','#f19328',0,.542,-.034,2.332,.372,2.147);
  put(h,'sphere','#dc321e',0,.742,-.034,2.427,1.119,2.296);
  put(h,'rock',ivory,0,1.269,.036,.52,.168,.436);
  for(let j=0;j<7;j++){
    const a=j*PI*2/7;
    put(h,'rock',ivory,.884*sin(a),1.052,.813*cos(a),.312,.193,.338,.581,a);
  }
  for(const d of sides){
    put(h,'box',rust,d*.261,.12,.432,.192,.075,.064,0,d*.54,d*.346);
    put(h,'leaf',moss,d*.509,.038,-.082,.777,1.005,.278,0,d*.592,d*.198);
    put(p.body,'leaf',lime,d*.372,.692,.413,.628,.84,.147,0,d*.408,d*1.046);
    put(p.body,'rock',rust,d*.163,.703,.552,.271,.283,.22);
    put(p['arm'+side(d)],'armor',c.cloth,0,.096,0,.63,.348,.711);
    p['elbow'+side(d)][0].color=c.cloth;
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

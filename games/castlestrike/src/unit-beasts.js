import { part as put } from './model-parts.js';

const bone='#fff1cc', coal='#241c31', sides=[-1,1];
const tag=d=>d<0?'L':'R';

export function addMount(id,add,{plate,cloth,trim,glow}){
  const wolf=id==='raider',undead=id==='deathknight';
  const fur=wolf?'#5b4c65':undead?'#37304e':'#fff2ce',mane=wolf?'#271e28':undead?glow:'#a06b34';
  const horse=add('horse',null),head=add('beast','horse',0,1.311,.694);
  put(horse,'sphere',fur,0,1.054,-.129,1.169,1.173,2.361);
  put(horse,'armor',cloth,0,1.244,-.115,1.252,.649,1.182);
  put(horse,'armor',trim,0,1.006,-.115,1.311,.151,1.235);
  put(horse,'sphere',plate,0,1.12,.688,1.179,1.061,.819);
  const h=wolf?.25:.754;
  put(head,'sphere',fur,0,h*.43,.144,.821,1.498,.949,.54);
  put(head,'sphere',fur,0,h,.584,.76,.762,1.065);
  put(head,'armor',wolf?'#958093':fur,0,h-.108,1.032,.55,.508,.648,-.25);
  put(head,'armor',coal,0,h-.086,1.347,.418,.248,.174,-.28);
  for(let i=0;i<5;i++)put(head,'cone',mane,0,h+.296-.092*i,.297-.186*i,.52,.878,.6,-.74-i*.24);
  for(const d of sides){
    put(head,'cone',fur,d*.276,h+.441,.413,.298,wolf?.782:.494,.309,-.31,0,-d*.29);
    put(head,'sphere',coal,d*.279,h+.089,.873,.177,.144,.161);
    put(head,'sphere',wolf?'#ffbc18':glow,d*.314,h+.103,.91,.147,.084,.131);
    if(wolf)for(const z of [.99,1.176])put(head,'cone',bone,d*.219,h-.376,z,.14,.35,.131,0,0,Math.PI);
    if(undead)put(head,'cone',bone,d*.367,h+.476,.567,.23,.87,.178,-.64,0,-d*.357);
  }
  if(!wolf){
    put(head,'armor',plate,0,h+.243,.584,.821,.368,.985,-.066);
    put(head,'sash',trim,0,h+.177,.977,.331,.699,.17,-.43);
    put(head,'rock',glow,0,h+.269,1.072,.217,.316,.224);
  }
  const tail=add('tail','horse',0,1.282,-1.073);
  put(tail,'cone',mane,0,-.304,-.478,.44,1.432,.496,-2.044);
  for(const d of sides)for(const f of sides){
    const key=tag(d)+(f<0?'B':'F');
    const thigh=add('hoof'+key,null,d*.359,1.017,f*.723-.081);
    put(thigh,'armor',fur,0,-.163,.024,.36,.75,.437);
    const shin=add('hock'+key,'hoof'+key,0,-.448,.066);
    put(shin,'taper',fur,0,-.209,-.052,.247,.561,.302,.26);
    const foot=add('foot'+key,'hock'+key,0,-.436,.014);
    put(foot,'armor',plate,0,0,0,.366,.292,wolf?.551:.405);
    put(shin,'armor',trim,0,-.351,.014,.38,.108,.42);
  }
}

export function addCrawler(add,{plate,cloth,trim}) {
  const body=add('body',null,0,.893,-.059),head=add('head','body',0,.176,.657);
  put(body,'sphere',plate,0,.216,-.574,1.58,1.391,1.979);
  put(body,'sphere',coal,0,.091,.092,1.43,.912,1.714);
  for(let j=0;j<3;j++)put(body,'rock',j===1?cloth:trim,0,.909-j*.067,-.408-j*.342,.65,.189,.616);
  put(head,'sphere','#852b96',0,.127,.143,1.064,.947,.898);
  for(const d of sides){
    put(head,'cone',bone,d*.268,-.224,.643,.257,.81,.27,2.641,0,-d*.193);
    for(let j=0;j<3;j++)put(head,'sphere','#ff3562',d*(.131+.139*j),.215+j*.087,.544-.081*j,.172,.209,.181);
    for(let j=0;j<4;j++){
      const key=tag(d)+j;
      const leg=add('leg'+key,'body',d*.471,.087,(j-1.5)*.44);
      put(leg,'armor',plate,d*.423,.24,0,.254,1.206,.319,0,0,-d*1.047);
      put(leg,'rock',trim,d*.911,.483,0,.294,.501,.371);
      put(add('tip'+key,'leg'+key,d*.89,.485,0),'cone',coal,d*.257,-.709,0,.342,1.753,.314,0,0,-d*2.793);
    }
  }
  return {height:2.405,scale:1.06,type:'spider'};
}

export function addFlyer(id,add,{plate,cloth,trim,glow}){
  const eagle=id==='gryphon',ice=id==='frostwyrm';
  const main=eagle?'#b36525':ice?'#3975bd':'#358e46',accent=eagle?bone:ice?'#adfaff':'#fd7724';
  const body=add('body',null,0,.241,0);
  put(body,'sphere',main,0,0,0,1.286,1.151,2.468);
  put(body,'sphere',eagle?bone:accent,0,-.187,.249,.861,.745,1.981);
  put(body,'armor',cloth,0,.433,-.188,.998,.411,.968);
  for(let i=0;i<4;i++)put(body,'cone',eagle?bone:accent,0,.721-i*.032,.631-i*.247,.274,.529,.332,-.861);
  put(body,'armor',trim,0,.551,-.188,1.012,.106,.979);
  const tail=add('tail','body',0,.058,-.858);
  put(tail,'cone',main,0,0,-.885,.705,eagle?1.923:2.733,.616,-Math.PI/2);
  for(let j=0;j<4;j++)put(tail,'cone',accent,0,.347-.048*j,-.26-j*.35,.285,.579,.274,-.637);
  if(!eagle)put(tail,'rock',accent,0,0,-2.053,.531,.29,.762);
  const head=add('head','body',0,.171,.861);
  put(head,'sphere',eagle?bone:main,0,.184,.318,.986,1.057,1.255,.249);
  put(head,'armor',eagle?'#ffaa1b':main,0,.094,.974,.71,.495,.911,-.276);
  put(head,'armor',coal,0,-.035,1.057,.581,.358,.694,-.278);
  put(head,'box',eagle?'#ffbd2e':accent,0,-.16,1.05,.552,.15,.711,.091);
  for(const d of sides){
    put(head,'sphere',coal,d*.348,.327,.685,.252,.204,.197);
    put(head,'sphere',ice?glow:'#ffdc31',d*.394,.33,.724,.182,.103,.179);
    put(head,'cone',eagle?bone:accent,d*.354,.617,.061,.293,1.139,.403,-1.06,0,-d*.329);
    for(let j=0;j<3;j++){
      if(!eagle)put(head,'cone',bone,d*.287,-.01,.864+j*.205,.098,.274,.089,0,0,Math.PI);
      put(body,'cone',eagle?'#ec9625':bone,d*(.321+j*.088),-.638,.493,.118,.792,.15,2.253);
    }
    const wing=add('wing'+tag(d),'body',d*.432,.193,.045);
    const fan=add('fan'+tag(d),'wing'+tag(d),1.403,0,.058);
    if(!eagle){
      put(wing,'web',main,0,0,0,1.459,1.398,.126,Math.PI/2,0,0);
      put(fan,'sail',accent,0,0,0,1.809,1.507,.111,Math.PI/2,0,0);
    }
    put(wing,'box',eagle?'#ffc751':accent,.698,.016,.326,1.628,.216,.279,0,-.057);
    for(let j=0;j<5;j++){
      const tint=eagle?(j%2===0?bone:'#dba04d'):ice?(j%2===0?bone:'#5bd5ff'):'#903130';
      if(eagle)put(wing,'pinion',j<2?'#d89139':tint,.025,-.043*j,.281-j*.241,1.632,1.616,.136,Math.PI/2,0,-.073);
      put(fan,'pinion',tint,-.105,.084-.04*j,.35-j*.174,1.912-j*.094,eagle?1.51:ice?1.175:.348,.141,Math.PI/2,0,-j*.179);
    }
    put(fan,'cone',eagle?trim:accent,0,.104,.349,.313,.679,.3,.242);
  }
  return {height:2.46,scale:1.027,type:'flying'};
}

export function addSiege(id,add,{plate,trim,cloth,glow}) {
  const body=add('body',null,0,.563,0);
  const wood='#894329',iron='#392b39';
  put(body,'armor',wood,0,.281,0,1.94,.673,2.951);
  put(body,'box',plate,0,.574,0,1.59,.384,2.242);
  put(body,'sash',cloth,0,.493,1.179,.768,.846,.15);
  for(const d of sides) {
    put(body,'box',trim,d*.659,.796,0,.179,.119,2.139);
    for(const f of sides){
      const wheel=add('wheel'+tag(d)+(f<0?'B':'F'),null,d*.929,.578,f*.808);
      put(wheel,'cylinder',iron,0,0,0,1.152,.291,1.152,0,0,Math.PI/2);
      put(wheel,'cylinder',wood,d*.116,0,0,.994,.091,.994,0,0,Math.PI/2);
      for(let i=0;i<4;i++)put(wheel,'box',plate,d*.189,0,0,.085,.98,.106,i*Math.PI/4);
      put(wheel,'rock',trim,d*.231,0,0,.299,.385,.39);
    }
  }
  const arm=add('weapon','body',0,.932,.035);
  if(id==='ballista'){
    put(arm,'box',plate,0,.129,.139,.576,.354,2.732);
    for(const d of sides){
      put(arm,'box',trim,d*.768,.186,.674,1.675,.251,.433,0,d*.439);
      put(arm,'cone',bone,d*1.468,.18,.204,.405,1.099,.344,-1.204,0,d*.571);
      put(arm,'box',bone,d*.769,.323,-.433,1.975,.042,.049,0,-d*.652);
    }
    const bolt=add('ammo','weapon',0,.424,.326);
    put(bolt,'cylinder',trim,0,0,0,.135,2.816,.152,Math.PI/2);
    put(bolt,'rock',glow,0,0,1.244,.544,.494,1.555);
  }else if(id==='graveengine'){
    put(arm,'sphere',glow,0,.77,0,1.263,1.432,1.251);
    put(arm,'torus',trim,0,.771,0,1.812,1.84,1.913);
    for(const d of sides)for(let i=0;i<3;i++){
      put(body,'cone',bone,d*.729,1.622,i*.698-.684,.491,1.903,.491,-.177,d*.052,d*.282);
      put(arm,'cone','#bafffc',d*.249,1.587,.096,.491,1.436,.611,-.438,d*.052,d*.399);
    }
    put(body,'armor',bone,0,.953,1.162,1.032,.85,.767);
    for(const d of sides)put(body,'rock',coal,d*.21,1.043,1.514,.325,.34,.245);
  }else{
    for(const d of sides)put(body,'taper',iron,d*.367,.877,0,.441,1.433,.53);
    put(arm,'box',wood,0,.216,-.311,.362,.36,2.863,.183);
    const fire=add('ammo','weapon',0,.537,-1.503);
    put(fire,'armor',plate,0,0,0,1.273,.461,1.354);
    put(fire,'rock','#ee360a',0,.36,0,1.101,1.061,1.15);
    for(const x of [-.277,0,.277])put(fire,'cone',x?trim:'#ffd225',x,.894,0,.48,x?.912:1.411,.572,-.462);
  }
  return {scale:1.061,height:id==='ballista'?2.309:3.518,type:'siege'};
}

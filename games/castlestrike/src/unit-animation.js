import { attackPose, ease, lerp } from './render-motion.js';

const {sin,cos,PI,max,min}=Math;
const sides=[-1,1], side=d=>d>0?'R':'L';

// Local X tips a limb toward the front when it is raised, and toward the
// back when it hangs down. Keep the grip independent of the elbow angle.
function grip(l,s,arm,bend,tilt,sweep=0,roll=0) {
  l['arm'+s].rotation.x=arm;
  l['elbow'+s].rotation.x=bend;
  l['hand'+s].rotation.set(tilt-arm-bend,sweep,roll);
}

// Solve for the ankle in the sagittal plane. The foot moves back at ground
// speed in stance, then comes forward with a bent knee on the return step.
function stepLeg(hip,knee,phase,amount,bob,reach,lift,drop=0) {
  const swing=max(0,sin(phase));
  const y=reach+bob-amount*lift*swing-drop;
  const z=-cos(phase)*amount*.39;
  const half=Math.acos(min(1,max(0,Math.hypot(y,z)/reach)));
  hip.rotation.x=-Math.atan2(z,y)-half;
  knee.rotation.x=half*2;
}

function mount(l,t,gait,walk,idle,w,k,down,wolf) {
  const bounce=(sin(gait*2-.5)*.052+.012)*walk;
  l.horse.position.y+=bounce-down*.52;
  l.horse.rotation.x=sin(gait*2)*walk*.06-w*.143+k*.084+down*.34;
  l.beast.rotation.x=idle*.054+sin(gait*2+.53)*walk*.147+k*(wolf?.402:.172);
  l.beast.position.z+=k*(wolf?.423:.165);
  l.tail.rotation.set(.13+walk*.271+idle*.093,sin(t*3.8)*.278,0);
  for(const d of sides){
    for(const f of sides){
      const key=side(d)+(f>0?'F':'B');
      const p=gait+(wolf?(d*.66+f*1.62):(d===f?0:PI));
      stepLeg(l['hoof'+key],l['hock'+key],p,walk,bounce,.897,.309,down*.476+(f>0?w*.154:0));
    }
    if(!l['leg'+side(d)])continue;
    l['leg'+side(d)].rotation.set(-.634,0,d*.512);
    l['shin'+side(d)].rotation.set(.927,0,-d*.26);
  }
}

function flyer(l,id,t,gait,walk,w,k,down,phase){
  const eagle=id==='gryphon',ice=id==='frostwyrm';
  const beat=t*(eagle?5.28:ice?4.55:6.733)+phase;
  const flap=sin(beat);
  l.body.rotation.set(.121*walk-w*.291+k*(eagle?.503:.316),.044*sin(beat*.5),.034*flap);
  l.body.position.z+=k*.371-w*.155;
  l.head.rotation.x=-.114*walk-w*.321+k*.293;
  l.head.position.z+=k*(ice?.463:.29);
  l.tail.rotation.set(-.093+.238*sin(beat-.871),.285*sin(t*2.67+phase),0);
  for(const d of sides){
    const s=side(d);
    l['wing'+s].rotation.set(.085*cos(beat),d*(.104+walk*.118+.09*cos(beat)),d*(.159+.535*flap+w*.439-k*.279+down*.661));
    l['fan'+s].rotation.set(.105*sin(beat-.67),.152+.106*sin(beat),.396*sin(beat-1.238)-.234+down*.77);
  }
  return 3.786+.163*cos(beat)+.22*w-.471*k;
}

function crawler(l,gait,walk,idle,w,k,down){
  l.body.position.y+=idle*.047+walk*.054*sin(2*gait)-down*.621;
  l.body.rotation.x=-w*.272+k*.221;
  l.body.position.z+=k*.39-w*.167;
  l.head.rotation.x=-w*.553+k*.187;
  for(const d of sides)for(let i=0;i<4;i++){
    const name=side(d)+i;
    const p=gait+i*PI+d*PI/2,raised=max(0,sin(p))*walk;
    l['leg'+name].rotation.set(0,d*((1.5-i)*.421+cos(p)*.264*walk),d*(raised*.257+down*.68));
    l['tip'+name].rotation.z=d*(.275*raised-.76*down);
  }
}

function siege(l,id,t,walk,angle,progress,w,k,down){
  for(const axle of ['wheelLF','wheelRF','wheelLB','wheelRB'])l[axle].rotation.x=angle;
  l.body.rotation.x=.014*walk*sin(angle*4)+.051*k;
  l.body.position.z+=.058*w-.268*k;
  l.body.position.y-=down*.255;
  if(id==='graveengine'){
    l.weapon.rotation.y=t*1.14+k*PI*.88;
    l.weapon.position.y+=.126*sin(t*3.179)+w*.366;
    l.weapon.scale.setScalar(1+.271*w-.243*k);
  }else{
    const catapult=id!=='ballista';
    l.weapon.rotation.x=catapult?.135-.327*w+1.795*k:-.106-w*.159+k*.146;
    l.weapon.position.z+=catapult?0:-.45*k;
    l.ammo.visible=progress<.44||progress>.82;
    l.ammo.scale.setScalar(progress>.82?ease((progress-.82)/.18):1);
    if(!catapult)l.ammo.position.z+=-.37*w+1.025*k;
    else l.ammo.rotation.x=-l.weapon.rotation.x;
  }
}

// Additional ability accents layer over the ordinary combat cycle. Never
// restart or reschedule the damage animation to accommodate a visual.
function gesture(l,id,at) {
  const force=sin(at*PI);
  if(id==='skeleton'){
    l.body.position.y-=.749*(1-ease(at));
    l.head.rotation.x+=.851*(1-ease(at));
    l.armL.rotation.x-=force;
  }else if(id==='tauren'){
    l.body.position.y-=.291*force;
    l.legL.rotation.x-=.624*force;
    l.shinL.rotation.x+=.683*force;
    l.body.rotation.x+=.274*force;
  }else{
    l.armL.rotation.x-=force*(id==='shaman'?1.595:1.026);
    l.armL.rotation.z-=force*.516;
    l.head.rotation.x-=force*.327;
    if(id==='deathknight')l.cape.rotation.x+=force*.539;
    if(l.spark){
      l.spark.visible=true;
      l.spark.scale.setScalar(max(l.spark.scale.x,force*1.382));
    }
  }
}

function fighter(data,u,t,gait,walk,idle,pose,hit,down,bob) {
  const {limbs:l,type,rig:id,heavy,caster}=data;
  const {windup:w,strike:k,strength:a}=pose;
  const ghoul=id==='ghoul',mounted=type==='mounted',ghost=type==='ghost';
  const stride=sin(gait)*walk;
  const recoil=hit*(heavy?.118:.231), stun=u.stunTime>0?.246:0;
  if(mounted)mount(l,t,gait,walk,idle,w,k,down,id==='raider');
  else if(!ghost)for(const d of sides){
    const s=side(d);
    stepLeg(l['leg'+s],l['shin'+s],gait+(d>0?PI:0),walk,bob,.836,.277,
      (ghoul?.131:.056)+down*.366+(d>0?w:k)*.099);
    l['leg'+s].rotation.z=d*(heavy?.179:.083);
  }
  const sway=idle*.035+stride*.038;
  l.body.position.y+=idle*.026-down*.33-(ghoul?.117:0)-(heavy?.115:.073)*w;
  l.body.position.z+=-.135*w+.167*k-.119*hit;
  l.body.rotation.set((ghoul?.629:heavy?.227:.071)+walk*.102-w*.217+k*.217-recoil+stun+down*.422,
    stride*.137+(w*.314-k*.269),sway+recoil*.365);
  l.head.rotation.set(-.063-idle*.052-(ghoul?.481:heavy?.164:0)+.18*hit+.52*down+stun,
    -.63*l.body.rotation.y+.094*sin(t*1.62+data.phase)*(1-a),-.456*sway);
  if(l.plume)l.plume.rotation.x=idle*.095+sin(gait*2)*.146*walk-w*.217+k*.429;
  if(l.cape){
    l.cape.rotation.set(.235+.37*walk+.103*sin(4*t+data.phase)+.157*k-sway,.166*stride,.08*sin(t*2.52));
  }
  l.armL.rotation.z=-.126;
  l.armR.rotation.z=.127;
  const ready=mounted?-.231:.073;
  const swing=(mounted?.06:.367)*stride*(1-a);
  grip(l,'L',ready-swing-.463*a,-.314-.292*w,-.177*k);
  if(id==='archer'){
    // Bow is held upright as the draw hand comes back to the cheek.
    l.body.rotation.y=.11*stride-.397*a;
    grip(l,'L',-.337-swing*.52-.938*a,-.078+.462*a,.055+.095*k);
    grip(l,'R',-.145+swing-.604*a,-.062-1.591*w-.769*k,.44);
    l.armR.rotation.y=-.762*a;
    l.armL.rotation.order=l.armR.rotation.order='YXZ';
    l.armL.rotation.y=.758*a;
    l.handL.rotation.y=-.358*a;
    l.handL.rotation.x-=.213*a;
    const draw=.52*w+.095*a;
    l.arrow.position.z-=draw;
    const bend=Math.atan2(draw,.851);
    l.upperString.rotation.x=bend;
    l.lowerString.rotation.x=-bend;
    l.upperString.scale.y=l.lowerString.scale.y=1/cos(bend);
    l.arrow.visible=u.motion.attack<.44||u.motion.attack>.792;
  }else if(caster){
    const lift=id==='necromancer'?1.32:id==='shaman'?.85:1.079;
    l.body.rotation.y=.068*stride+w*.201-k*.308;
    l.armL.rotation.z=-.19-w*.676-k*.293;
    l.armR.rotation.z=.197+w*.414;
    grip(l,'R',swing*.447-lift*w-.681*k,-.29-.45*w+.16*k,.14-.372*w+(ghost?.322:.832)*k);
    grip(l,'L',-swing*.41-.413-w*.281-1.027*k,-.211-w*.917+.221*k,.15);
    l.spark.visible=a>.028;
    l.spark.rotation.y=t*5;
    l.spark.scale.setScalar(.17+a);
    if(ghost)l.body.rotation.z+=.171*sin(t*2.91+data.phase);
  }else if(id==='spearman'||id==='headhunter'){
    const thrower=id==='headhunter';
    grip(l,'R',swing*.304+(thrower?-1.94:.534)*w-1.239*k,-.068-(thrower?1.028:.191)*w+.338*k,
      .295+(thrower?-1.461:.211)*w+1.284*k);
    l.armR.position.z+=.294*k-.2*w;
    l.armR.rotation.z+=.329*w;
    if(thrower)l.dart.visible=u.motion.attack<.44||u.motion.attack>.684;
  }else if(ghoul){
    l.armL.rotation.z=-.266-.576*w;
    l.armR.rotation.z=.266+.522*w;
    grip(l,'R',-1.029+swing-w*.976-k*.583,-.139,.544);
    grip(l,'L',-1.067-swing-w*.317-k*.958,-.1,.544);
    l.head.position.z+=.21*k;
  }else{
    const cleave=['grunt','ironmaw','abomination','blademaster','raider'].includes(id);
    const smash=id==='tauren'||id==='paladin';
    const slash=id==='blademaster',drive=mounted?.209:0;
    l.body.rotation.y+=(cleave?.215:.064)*(w-k);
    l.armR.rotation.order='YXZ';
    l.armR.rotation.z+=w*(cleave?.578:.317)+k*(cleave?.287:.088);
    l.armR.rotation.y+=w*.175+k*(cleave?.292:.166);
    grip(l,'R',ready+swing+.566*w-1.741*k,-.371-1.331*w+.697*k,
      .18-(smash?.683:.565)*w+(smash?1.447:1.127)*k+drive,0,
      -.155-(cleave?.611:.384)*w+(cleave?.344:.111)*k);
    if(id==='ironmaw')grip(l,'L',-swing-.862*w-1.139*k,-.273,.216-.679*w+1.328*k,0,.277);
    if(slash&&u.attacks%3===2&&w>0)l.body.rotation.z-=.251*w;
    if(smash)l.body.position.y+=.231*w-.129*k;
  }
}

// The simulation owns the attack clock. Both the guide and the battlefield
// evaluate this pose at contact (.44), even at accelerated playback speeds.
export function animateUnit(root,unit,time,reduced=false) {
  const data=root.userData,{limbs:l,type,rig:id,phase,baseScale}=data;
  const m=unit.motion||{delta:0,walk:unit.action==='walk'?1:0,speed:unit.speed||2,attack:Infinity,hit:0,death:unit.action==='dead'?1:0,spawn:1};
  const t=reduced?0:time,dt=reduced?0:m.delta;
  const desired=unit.stunTime>0||m.death?0:m.walk;
  data.walkBlend=lerp(data.walkBlend??desired,desired,1-Math.exp(-dt*15));
  const walk=reduced?0:data.walkBlend;
  const speed=min(7,m.speed)/baseScale;
  data.stridePhase=(data.stridePhase??phase)+dt*min(15,speed*(type==='spider'?5.1:3.44))*walk;
  data.wheelAngle=(data.wheelAngle||0)+dt*speed*walk/.578;
  const gait=data.stridePhase,pose=attackPose(m.attack),{windup:w,strike:k}=pose;
  const idle=sin(t*2.536+phase),hit=reduced?0:sin(m.hit*PI),down=ease(m.death);
  const bob=.044*walk*(1-cos(gait*2));
  for(const joint of data.joints){
    joint.position.copy(joint.userData.restPosition);
    joint.rotation.set(0,0,0);
  }
  let y=bob;
  if(type==='flying')y=flyer(l,id,t,gait,walk,w,k,down,phase);
  else if(type==='beast'){
    mount(l,t,gait,walk,idle,w,k,down,true);
    l.horse.position.z+=k*(data.model==='nightcat'?.57:.32);
    l.horse.rotation.x-=w*(data.model==='nightcat'?.25:.45);
  }
  else if(type==='spider')crawler(l,gait,walk,idle,w,k,down);
  else if(type==='siege')siege(l,id,t,walk,data.wheelAngle,m.attack,w,k,down);
  else{
    fighter(data,unit.motion?unit:{...unit,motion:m},t,gait,walk,idle,pose,hit,down,bob);
    if(type==='ghost')y=.495+idle*.17+.285*w;
    if(type==='mounted')y=0;
  }
  if(l.armL&&!reduced&&m.ability>=0&&m.ability<1&&!down)gesture(l,id,m.ability);
  root.rotation.order='YXZ';
  root.rotation.x=-hit*.09;
  root.rotation.z=down*(type==='siege'?-.355:type==='spider'?-.171:-1.249);
  root.position.y=lerp(y,.119-.595*ease((m.death-.695)/.305),down);
  root.scale.setScalar(baseScale*(.846+.154*m.spawn)*(1-ease((m.death-.703)/.297)*.783));
}

import { EXPANSION } from '../src/recruits.js';
import { SPECIALS } from './specials.js';

const tau=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=n=>Math.max(0,Math.min(1,n));
// Coordinates are projected from the actual recipients, including flying units.
// The guide calls this same artist with an isolated stage and a sample target.
export function paintCast(c,spell,age,scale,project,reduced=false){
  const {unitId:id,source,targets,allies,tier}=spell;
  if(age<0||age>=.86)return;
  const p=project(source),foes=targets.map(project),friends=allies.map(project);
  const q=foes[0]||friends[0]||p;
  const ink=SPECIALS[id].color;
  const s=Math.min(62,Math.max(5.6,scale))*(1+tier*.054);
  const u=age/.86,t=1-(1-u)**3;
  const side=p.x>q.x?-1:1;
  c.save();c.globalCompositeOperation='lighter';
  c.globalAlpha=(1-u*u)*.88;c.lineCap='round';c.lineJoin='round';
  function stroke(width,color=ink){
    c.strokeStyle=color;c.lineWidth=Math.max(.65,s*width);c.stroke();
  }
  function arc(a,r,y=1,start=0,sweep=tau,width=.09){
    c.beginPath();c.ellipse(a.x,a.y,r*s,r*s*y,0,start,start+sweep);
    stroke(width);
  }
  const at=(a,x,y)=>({x:a.x+x*s,y:a.y+y*s});
  const lerp=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
  function path(points,width=.105,color=ink){
    c.beginPath();c.moveTo(points[0].x,points[0].y);
    for(const a of points.slice(1))c.lineTo(a.x,a.y);
    stroke(width,color);
  }
  function flare(a,r){
    const radius=r*s,light=c.createRadialGradient(a.x,a.y,0,a.x,a.y,radius);
    light.addColorStop(0,'#fff4dcd6');light.addColorStop(.24,ink+'84');light.addColorStop(1,ink+'00');
    c.fillStyle=light;c.fillRect(a.x-radius,a.y-radius,2*radius,2*radius);
  }
  function burst(a,n,r,offset=0){
    for(let j=0;j<n;j++){
      const theta=j*tau/n+offset,dx=Math.cos(theta)*r,dy=Math.sin(theta)*r;
      path([at(a,dx*t*.6,dy*t*.6),at(a,dx*(t+.17),dy*(t+.17))],.079);
    }
  }
  function beam(a,b,n=1,bow=0){
    for(let i=0;i<n;i++){
      const shift=(i-(n-1)/2)*.37;
      const head=lerp(a,b,clamp(.47+t*1.48));
      c.beginPath();c.moveTo(a.x,a.y);
      c.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+(shift*3-bow)*s,head.x,head.y+shift*s);
      stroke(.086);flare(head,.42);
    }
  }
  function slash(a,angle,r=1.38){
    const x=r*Math.cos(angle),y=r*Math.sin(angle);
    c.beginPath();c.moveTo(a.x-x*s,a.y-y*s);
    c.quadraticCurveTo(a.x-y*s*.36,a.y+x*s*.36,a.x+x*s,a.y+y*s);stroke(.165*(1-u));
  }
  function dots(a,n,r){
    for(let i=0;i<n;i++){
      const theta=i*2.4+u*1.4;
      arc(at(a,r*Math.cos(theta)*t,r*Math.sin(theta)*t*.61-u),.05+.16*(i%4)/4);
    }
  }
  function bolt(a,b){
    const points=[a];
    for(let i=1;i<8;i++)points.push(at(lerp(a,b,i/8),.24*Math.sin(43*i+u*24),.26*Math.cos(i*9+u*31)));
    path([...points,b],.119);
  }
  function ward(a){
    const h=.79+.36*t;
    path([[-.73,-.57],[0,-.84],[.73,-.57],[.61,.31],[0,.9],[-.61,.31],[-.73,-.57]].map(([x,y])=>at(a,x*h,y*h)),.11);
    path([at(a,0,-.43),at(a,0,.45)]);path([at(a,-.34,-.07),at(a,.34,-.07)]);
  }
  if(reduced){arc(q,.91,.55);c.restore();return;}
  flare(q,1.14*(1-u)+.32);
  const unit=EXPANSION[id];
  if(unit){
    const n=unit.index, size=unit.hero?1.45:1;
    for(const a of foes){
      if(unit.faction==='storm'){
        bolt(at(a,.56*side,-3.2),a);bolt(p,a);burst(a,5+n%5,1.43,t);
      }else if(unit.faction==='grove'){
        beam(p,a,1,1);dots(a,6+n%4,1.32);arc(a,1.2*t,.42);
        for(let j=-1;j<=1;j++)path([at(a,j*.77,.33),at(a,j*.43,-.52*t),at(a,j*.87,-1.38*t)]);
      }else if(unit.faction==='oath'){
        beam(at(a,0,-3.4),a,2);burst(a,8+n%3,1.86,t);arc(a,size*t,.49);
      }else if(id==='engineer'){beam(p,a,2,.8);burst(a,11,1.4);}
      else{slash(a,-1.22);arc(a,1.31,.84,t*5,4.4);}
    }
    for(const a of friends){
      if(unit.faction==='oath')ward(a);
      if(unit.faction==='grove')dots(a,8,1.31);
      beam(p,a,1,1.33);arc(a,t*1.21,.58,u*6,4.8);
    }
    if(id==='drummer'||unit.role==='siege'||unit.hero)for(let j=1;j<=3;j++)arc(p,size*t*j,.5);
  }
  switch(id){
    case 'footman':arc(q,.28+1.1*t);burst(q,8,1.7);break;
    case 'archer':foes.forEach(a=>beam(p,a,foes.length===1?3:1,.54));break;
    case 'spearman':beam(p,at(q,side*1.25,0));foes.forEach(a=>slash(a,-1.12,.62));break;
    case 'knight':for(const d of [-1,1])beam(at(p,0,d*.45),at(q,side*.91,d*t),1,.16);burst(q,5,1.3);break;
    case 'priest':beam(p,q,1,1.6);ward(q);arc(q,1.35,.94,-u*5,3.2);break;
    case 'mage':beam(at(q,-1.8,-4.1),q,3);burst(q,12,2);arc(q,2.44*t,.48);break;
    case 'ballista':beam(p,q,1);path([at(q,-side*.8,-.55),q,at(q,-side*.8,.55)],.24);burst(q,6,1.5);break;
    case 'gryphon':foes.forEach(a=>{bolt(at(a,.12,-3.55),a);arc(a,1,.48);});break;
    case 'paladin':friends.forEach(a=>{arc(a,.87,.45);beam(a,at(a,0,-1.64*t));});burst(p,12,2.25,u);break;
    case 'grunt':slash(q,side*.93);slash(q,-side*1.03,.87);break;
    case 'headhunter':beam(p,q,1,1.26);foes.forEach(a=>dots(a,7,1.26));break;
    case 'raider':for(const d of [-1,1])path([at(q,-.94,d*(.8-t*.3)),at(q,-.43,d*.16),at(q,-.18,d*.61),at(q,.39,d*.13),at(q,.87,d*.84)]);break;
    case 'shaman':friends.forEach(a=>{beam(p,a,1,1);arc(a,.41+.65*t,.68,-u*8,4.6);});break;
    case 'ironmaw':slash(q,-1.54,1.6);for(const d of [-1,1])path([q,at(q,d*.53*t,-.31),at(q,d*t,.09),at(q,d*t*1.42,-.38)]);break;
    case 'demolisher':foes.forEach((a,i)=>{beam(at(a,-side*1.45,-3-i%2),a);burst(a,7,1.24);flare(a,1.5);});break;
    case 'tauren':bolt(p,at(q,side*2,.51));for(let j=1;j<=3;j++)arc(at(q,j*side*.57,0),t*j*.56,.48);break;
    case 'wyvern':foes.forEach(a=>{beam(p,a,1,.47);dots(a,4,.84);path([a,at(a,0,1.7*t)]);});break;
    case 'blademaster':for(let i=0;i<3;i++)arc(p,1.22+i*.42,.58,8*t+i*2,4.35,.18-i*.027);break;
    case 'ghoul':for(let i=-1;i<=1;i++)slash(at(q,i*.39,0),-side*1.05,.84);flare(lerp(q,p,t),.55);break;
    case 'skeleton':ward(p);for(let j=-1;j<=1;j++)arc(at(p,0,j*.36),.86,.38,.4,2.36);break;
    case 'cryptfiend':foes.forEach(a=>{for(let j=1;j<=3;j++)arc(a,.39*j,.88);for(let i=0;i<4;i++)slash(a,i*.79,1.15);});break;
    case 'necromancer':beam(q,p,2,-.66);friends.forEach(a=>{flare(lerp(p,a,t),.63);arc(a,.67,.5,u*9,3.8);});break;
    case 'banshee':for(let j=0;j<4;j++)arc(lerp(p,q,clamp(t-j*.14)),.5+t*1.25-j*.13,1,side>0?-.94:2.2,1.88);break;
    case 'abomination':arc(p,2.7*t,.55);dots(p,14,2.87);foes.forEach(a=>flare(a,.88));break;
    case 'graveengine':for(let j=0;j<3;j++)arc(q,.4+2.1*t-j*.18,.56);path([at(q,0,-1.5),at(q,0,.61)]);burst(q,5,1.8,1);break;
    case 'frostwyrm':beam(p,q,3);foes.forEach(a=>{for(let i=-1;i<=1;i++)path([at(a,i*.61,.71),at(a,i*.4,-1.45*t),at(a,i*.61+.36,.7)]);});break;
    case 'deathknight':foes.forEach(a=>{beam(a,p,1,-.85);flare(lerp(a,p,t),.83);});arc(p,1.81,.7,t*5,4.92,.22);break;
  }
  c.restore();
}

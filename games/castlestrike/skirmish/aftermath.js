import { FIELD } from './board.js';
import { bridgeHeight } from '../src/render-motion.js';
import { Scars } from './scars.js';

const TAU=Math.PI*2, rand=Math.random;
const colors={
  blood:['#580312','#8c0713','#ca151c','#710416'],
  ichor:['#230d2d','#801935','#bd2c46'],
  bone:['#8f7863','#fae6bc','#d5b78c'],
  timber:['#4d2916','#ad6032','#edb967'],
  stone:['#373333','#857369','#c1b095'],
  spirit:['#a9faed','#9e8dff','#fff7ef'],shield:['#a1eaff','#e3feff'],
  spark:['#ffb845','#ffe399','#fff5b4'],smoke:['#332825','#675548','#493835'],
};
const liquid = surface => surface==='blood'||surface==='ichor';
const MAX_PARTICLES=360;

export class Aftermath {
  constructor(scene) {
    this.scars=new Scars(scene);
    this.clear();
  }
  clear(){
    this.scars.list=[];this.particles=[];this.time=0;
  }
  setBlood(enabled){
    this.blood=enabled;
    if (!enabled){
      this.scars.list=this.scars.list.filter(m=>!liquid(m.type));
      this.particles=this.particles.filter(p=>!liquid(p.type));
    }
  }
  // World-space launch vectors keep spray on the struck side as the camera pans.
  eject(e,type,count,power,spread=TAU){
    const wet=liquid(type),smoke=type==='smoke',glow=type==='spirit'||type==='shield';
    for(let j=0;j<count&&this.particles.length<MAX_PARTICLES;j++){
      const a=(e.angle||0)+(rand()-.5)*spread;
      const speed=(.24+rand()*.76)*power, palette=colors[type];
      const y=(e.air?4.35:smoke?.44:1.12)+rand()*.48;
      const vy=(.25+rand()*.78)*power*(wet?.78:1.18);
      const life=smoke?1+rand()*.93:glow?.35+rand()*.43:(vy+Math.sqrt(vy*vy+48*y))/24;
      this.particles.push({type,x:e.x,z:e.z,dx:Math.cos(a)*speed,dz:Math.sin(a)*speed,
        y,vy,life,born:this.time,color:palette[j%palette.length],glow,wet,smoke,
        size:(.52+rand()*.85)*(smoke?.85:wet?.068:glow||type==='spark'?.058:.12)});
    }
  }
  contact(e,reduced){
    const dead=e.kind==='death',ruin=e.kind==='collapse',type=e.surface;
    const t=this.time;
    if (e.kind==='impact'||ruin||dead&&type==='timber') {
      this.scars.add('scorch',e.x,e.z,ruin?8:4.8,rand()*TAU,t,ruin?40:16);
      if (!reduced){
        this.eject(e,'smoke',ruin?14:6,1.8);
        this.eject(e,type==='timber'?'timber':'stone',ruin?28:9,ruin?8:5);
        this.eject(e,'spark',ruin?26:12,7);
      }
    }else if(dead||e.kind==='wound'){
      if (liquid(type)) {
        if(!this.blood)return;
        const size=(dead?4.6:1.65)*(e.heavy?1.24:1)*(.85+rand()*.3);
        const drift=dead?.22:.65+rand()*.84, angle=e.angle+(rand()-.5)*1.12;
        const x=e.x+Math.cos(angle)*drift,z=e.z+Math.sin(angle)*drift;
        this.scars.add(type,x,z,size,angle,t+(e.air?.57:.24),dead?31:8);
        if (dead)this.scars.add(type,x+Math.cos(angle)*1.64,z+Math.sin(angle)*1.64,size*.65,angle,t+.41,19);
        if (!reduced) {
          this.eject(e,type,dead?27:10,dead?7.3:5.4,dead?3.5:1.77);
          if(dead)this.eject(e,type,11,3.2);
        }
      }else if(type==='bone'||type==='spirit'){
        if(dead&&type==='bone')this.scars.add('bone',e.x,e.z,3.7,rand()*TAU,t+.34,18);
        if(!reduced)this.eject(e,type,dead?19:4,dead?5:3);
      }
    }else if(!reduced){
      this.eject(e,type==='blood'||type==='ichor'?'spark':type,e.heavy?7:4,4.5);
    }
  }
  advance(field,hits,dt){
    this.time+=dt;
    if(field.reducedMotion)this.particles.length=0;
    this.particles=this.particles.filter(p=>this.time-p.born<p.life);
    for(const e of hits)this.contact(e,field.reducedMotion);
    if(!field.fallback)this.scars.update(this.time,field);
  }
  draw(field){
    if(field.fallback)this.scars.update(this.time,field);
    const c=field.ink,scale=field.viewWidth/field.width;
    c.save();c.lineCap='round';
    for(const p of this.particles){
      const t=this.time-p.born,k=t/p.life, x=p.x+p.dx*t, z=p.z+p.dz*t;
      const y=p.y+p.vy*t-(p.glow||p.smoke?0:12*t*t);
      const pt=field.project(x,z,y+bridgeHeight(x,z,FIELD.bridgeZ));
      if(pt.x < -90 || pt.x>field.viewWidth+90 || pt.y < -90 || pt.y>field.viewHeight+90)continue;
      const radius=Math.max(.85,scale*p.size);
      c.fillStyle=c.strokeStyle=p.color;
      if(p.smoke){
        const r=radius*(.55+1.6*k);
        const plume=c.createRadialGradient(pt.x,pt.y,0,pt.x,pt.y,r);
        plume.addColorStop(0,p.color);plume.addColorStop(1,p.color+'00');
        c.globalAlpha=.46*Math.sin(Math.PI*Math.sqrt(k));c.fillStyle=plume;
        c.fillRect(pt.x-r,pt.y-r,2*r,2*r);
      }else if(p.wet||p.type==='spark'||p.glow){
        const tail=Math.min(p.wet?.065:.052,t), vy=p.vy-(p.glow?0:24*t);
        const back=field.project(x-p.dx*tail,z-p.dz*tail,y+bridgeHeight(x,z,FIELD.bridgeZ)-vy*tail);
        c.globalAlpha=Math.min(1,(1-k)*(p.wet?5:1.7));
        if (p.wet) {
          const angle=Math.atan2(pt.y-back.y,pt.x-back.x);
          c.beginPath();c.moveTo(back.x,back.y);
          c.arc(pt.x,pt.y,radius,angle-Math.PI*.5,angle+Math.PI*.5);
          c.closePath();c.fill();
        } else {
          c.lineWidth=radius;c.beginPath();c.moveTo(back.x,back.y);c.lineTo(pt.x,pt.y);c.stroke();
        }
      }else{
        c.save();c.globalAlpha=Math.min(1,(1-k)*6);
        c.translate(pt.x,pt.y);c.rotate(t*p.dx*5);
        c.fillRect(-radius,-radius*.5,2.2*radius,radius);
        c.fillStyle='#211a1b70';c.fillRect(-radius,0,2.2*radius,radius*.53);c.restore();
      }
    }
    c.restore();
  }
}

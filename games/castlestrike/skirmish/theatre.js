import * as THREE from '../vendor/three.module.js';
import { Battlefield } from '../src/battlefield.js';
import { part, bakedMesh } from '../src/unit-models.js';
import { attackPose } from '../src/render-motion.js';
import { COLORS, MINES, position, covered, contested } from './lineup.js';

const gold='#ffc75d', oak='#774327', stone='#787a78';
const noise = n => {const v=Math.sin(12.13*n)*23651.71;return v-Math.floor(v);};
const teamColor = i => COLORS[i]||'#c7d2df';

function shaft() {
  const group=new THREE.Group(), mound=[], pieces=[], wheel=[];
  for(let n=0;n<12;n++){
    const x=(noise(n+1)-.5)*4, z=noise(30+n)*2-1;
    part(mound,'rock',n%2?stone:'#485567',x,.4,z,2.1,1.4+noise(n)*2,1.9,.17,n,.04);
    part(mound,'rock',n%2?gold:'#d69525',x,.74,1+z*.58,.75,.95,.88,.1,n,.55);
  }
  part(pieces,'box','#221614',0,1,1.22,1.8,2,.53);
  for(const d of [-1,1]){
    part(pieces,'box',oak,d,1.08,1.53,.34,2.1,.4,0,0,d*.12);
    part(pieces,'box','#aa7941',d*.8,2.39,1.1,2.22,.21,2.15,0,0,-d*.42);
    part(pieces,'box','#462f29',d*.46,.1,2.2,.13,.1,1.82);
    part(pieces,'sphere','#ffe996',d*1.3,1.3,1.65,.38,.6,.38);
  }
  part(pieces,'box',oak,0,2.06,1.6,2.8,.24,.48);
  part(pieces,'box','#edcc6a',0,2.26,1.76,.68,.68,.18,0,0,.78);
  part(pieces,'box','#585053',-1.8,1,.1,.45,3,.5);
  part(wheel,'torus',oak,0,0,0,1.9,1.9,1.9);
  for(let n=0;n<4;n++)part(wheel,'box','#ce9852',0,0,0,.12,1.85,.17,0,0,n*.785);
  const mine=bakedMesh(pieces), rotor=bakedMesh(wheel);
  rotor.position.set(-1.8,2.28,1.16);
  const rock=bakedMesh(mound);
  group.add(rock,mine,rotor);group.scale.setScalar(.81);
  return {group,mine,rotor,rock};
}

function landscape(world,scene){
  // Weathered pavers, wildflower banks and banners are batched into one mesh.
  const p=[];
  for(const sign of [-1,1]){
    for(let n=0;n<160;n++){
      const x=(7.8+noise(n+213)*32)*(n%2?1:-1),z=sign*(9.3+noise(n)*6);
      if(Math.abs(x)>13&&Math.abs(x)<34 && Math.abs(z)>10.4)continue;
      for(let k=0;k<3;k++)part(p,'cone',k===1?'#859553':'#527c46',x+k*.14,.2,z,.2,.48+noise(n*k+15)*.6,.19,0,n,.38-k*.36);
      if(n%3===0)part(p,'sphere',n%4?'#ffca6d':'#e2bbfc',x,.49,z,.28,.27,.29);
    }
    for(let n=0;n<31;n++){
      const x=(7.7+n*.87)*sign;
      for(const z of [-8.9,8.9])part(p,'box',n%3?'#a59578':'#b8aa85',x,-.03,z+noise(n)*.24,.72,.21,.48,0,noise(n)*.35);
    }
    for(const bank of [-1,1]){
      const x=sign*7.55,z=bank*9.8;
      part(p,'cylinder','#574231',x,2.15,z,.14,4.35,.14);
      part(p,'cone',gold,x,4.56,z,.41,.85,.41);
      part(p,'box',sign<0?'#1e588e':'#942634',x+sign*.63,3.18,z,1.26,1.8,.1);
      part(p,'box',gold,x+sign*.65,3.24,z+.06,.56,.56,.06,0,0,.79);
      for(const y of [2.36,4.07])part(p,'box',gold,x+sign*.63,y,z,1.36,.09,.13);
    }
    for(const x of [-5.5,5.5]){
      part(p,'cylinder','#51473f',x,1.05,9.52*sign,.58,1.45,.58);
      part(p,'taper','#d5a056',x,1.98,9.52*sign,.92,.65,.92,Math.PI);
    }
  }
  const details=bakedMesh(p);scene.add(details);
  const canvas=world.ground.material.map.image,c=canvas.getContext('2d');
  const tint=c.createLinearGradient(0,0,0,1024);
  for(const [t,color] of [[0,'#112e54c9'],[.36,'#0e68504d'],[.5,'#cc96531f'],[.68,'#195a5c60'],[1,'#101838ba']])tint.addColorStop(t,color);
  c.fillStyle=tint;c.fillRect(0,0,2048,1024);
  for(let n=1;n<1800;n++){
    const x=noise(29+n)*2048,y=512+(noise(3381+n)-.5)*285;
    c.fillStyle=n%3?'#fff0ba16':'#48393721';
    c.beginPath();c.ellipse(x,y,1+noise(n)*9,1+noise(n+21)*3,noise(n+8)*.6,0,Math.PI*2);c.fill();
  }
  world.ground.material.map.needsUpdate=true;
  world.water.material.color.set('#248fbc');
}

// The preview uses the same world positions as deployed troops. Preview IDs
// are separate from combat IDs and never enter targeting or saved state.
export class WarField extends Battlefield {
  constructor(container,handlers){
    super(container,{...handlers,reserveGround:(x,z,r)=>Math.abs(x)>11-r&&Math.abs(x)<36+r&&z>-16-r&&z<21+r});
    this.clock=0;this.embers=[];this.lastEffects=new Set();this.cameraTarget=null;
    this.projection=new THREE.Vector3();
    this.fx=document.createElement('canvas');this.fx.className='atmosphere';this.fx.setAttribute('aria-hidden','true');
    container.appendChild(this.fx);this.ink=this.fx.getContext('2d');
    if(this.fallback)return;
    this.scene.fog.color.set('#688d98');
    this.sun.color.set('#ffdda2'); this.sun.intensity=2.85;
    this.sun.position.set(-28,46,24);this.sun.shadow.radius=3;
    this.renderer.toneMappingExposure=1.05;
    this.scene.children.find(x=>x.isHemisphereLight)?.color.set('#b4dafa');
    const rim = new THREE.DirectionalLight('#acd5ff',.82);rim.position.set(10,15,-33);this.scene.add(rim);
    landscape(this.world,this.scene);
    this.shafts=[0,1,2,3].map(i=>{
      const site=MINES[i%2],model=shaft();model.group.position.set(i<2?site.x:-site.x,0,site.z);
      this.scene.add(model.group);return model;
    });
  }
  _updateCamera(){
    if(!this.camera)return;
    this._clearHover();
    this.camera.position.set(this.center.x,74,this.center.z+63);
    this.camera.lookAt(this.center.x,0,this.center.z);this.camera.updateMatrixWorld();
    this.barRight.set(1,0,0);
  }
  project(x,z,y=0){
    if(this.fallback)return this._fallbackProject(x,z);
    const v=this.projection.set(x,y,z).project(this.camera);
    return {x:(v.x+1)*this.viewWidth/2,y:(1-v.y)*this.viewHeight/2};
  }
  view(editing,immediate=false){
    if(this.editing!==editing)this.motion.units.clear();
    this.editing=editing;
    const narrow=this.viewWidth<700;
    const ratio=this.viewWidth/Math.max(this.viewHeight,1);
    const width=editing?Math.max(narrow?20:31,Math.min(78,ratio*23.4)):narrow?60:Math.max(103,Math.min(138,ratio*23));
    this.cameraTarget={x:editing?-25.7:0,width};
    if(immediate||this.reducedMotion)this.fly(1);
  }
  fly(dt){
    const target=this.cameraTarget;if(!target)return;
    const k=dt>=1?1:1-Math.exp(-13*dt);
    const near=Math.abs(this.width-target.width)+Math.abs(this.center.x-target.x)<.08;
    if(near||k===1){this.center.set(target.x,0,0);this.width=target.width;this.cameraTarget=null;}
    else{this.center.x+=(target.x-this.center.x)*k;this.center.z*=1-k;this.width+=(target.width-this.width)*k;}
    if(this.fallback)return;
    const h=this.width*this.viewHeight/this.viewWidth;
    Object.assign(this.camera,{left:-this.width/2,right:this.width/2,top:h/2,bottom:-h/2});
    this.camera.updateProjectionMatrix();this._updateCamera();
  }
  _visibleUnits(s){
    if(!this.editing)return s.units;
    const units=[];
    for(let i=0;i<3;i++){
      const slots=s.muster.leaders[i].slots;
      slots.forEach((p,j)=>{
        if(!p)return;
        units.push({id:'plan-'+i+'-'+j,team:'player',commander:i,slot:j,unitId:p.id,...position(i,j),
          action:'idle',hp:1,maxHp:1,heading:1.22,rosterId:'plan',shield:covered(slots,j)?70:0,rank:p.rank});
      });
    }
    return units;
  }
  _syncUnits(visible){
    super._syncUnits(visible);
    const color=new THREE.Color();let index=0;
    for(const u of visible){
      const root=this.units.get(u.id);if(!root||u.hp<=0||u.action==='dead')continue;
      this.teamRings.setColorAt(index++,color.set(teamColor(u.commander)));
      const {limbs:l,phase,type}=root.userData;
      if(this.editing){
        // Keep silhouettes inside the selectable rank, even for airborne troops.
        root.scale.multiplyScalar(type==='flying'?.5:type==='mounted'?.57:.68);
        if(type==='flying')root.position.y=.4;
      }
      const m=u.motion;
      if(!m||this.reducedMotion)continue;
      const {strike,windup}=attackPose(m.attack);
      const sway=Math.sin(this.clock*2.7+phase),kick=strike*.18-windup*.065;
      if(l.body){
        l.body.rotation.z+=sway*.025*(1-m.walk);
        l.body.position.y+=sway*.026;
        l.body.rotation.y+=Math.sin(root.userData.stridePhase)*m.walk*.075;
      }
      if(l.armL)l.armL.rotation.z+=sway*.04;
      if(l.armR)l.armR.rotation.z-=sway*.04;
      if(type==='mounted'&&l.horse){
        l.horse.rotation.x-=windup*.11;
        root.position.y+=Math.abs(Math.sin(root.userData.stridePhase))*.085*m.walk;
      }
      if(type==='siege')root.rotation.x+=kick*.4;
      const thrust=(type==='siege'?-1:u.range<=3?1:.32)*kick;
      root.position.x+=Math.sin(root.rotation.y)*thrust;
      root.position.z+=Math.cos(root.rotation.y)*thrust;
      root.rotation.x+=windup*.055-strike*.075+Math.sin(m.hit*Math.PI)*.11;
    }
  }
  burst(x,z,kind){
    if(this.reducedMotion)return;
    const big=kind==='siege'||kind==='crystal',dust=kind==='dust';
    for(let j=0;j<(big?17:dust?1:5)&&this.embers.length<220;j++){
      const a=Math.random()*Math.PI*2,speed=Math.random()*(big?6:3);
      this.embers.push({x,z,y:dust?.06:.82,born:this.clock,dx:Math.cos(a)*speed,dz:Math.sin(a)*speed,
        vy:Math.random()*(big?7:4)+1,dust,life:big?.68:.4,shade:kind==='crystal'?'#91edff':big?'#ff9b47':dust?'#f0d7a6':'#ffea90'});
    }
  }
  glow(x,z,y,color,size,alpha){
    const p=this.project(x,z,y),c=this.ink;
    if(p.x<-size||p.x>this.viewWidth+size||p.y<-size||p.y>this.viewHeight+size)return;
    const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,size);
    g.addColorStop(0,'#fffad1');g.addColorStop(.22,color);g.addColorStop(1,color+'00');
    c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(p.x-size,p.y-size,size*2,size*2);
  }
  ambient(s,dt){
    const c=this.ink,w=this.viewWidth,h=this.viewHeight,t=this.clock,scale=w/this.width;
    if(this.fx.width!==w||this.fx.height!==h){this.fx.width=w;this.fx.height=h;}
    c.clearRect(0,0,w,h);
    c.save();c.globalCompositeOperation='lighter';
    for(let n=0;n<48;n++){
      const z=(n*3.27+t*.71)%90-45;
      if(Math.abs(z)<10.3)continue;
      const p=this.project(noise(n+46)*5-2.5,z);
      c.fillStyle='#c1ffff';c.globalAlpha=.13+.11*Math.sin(n+t*2);
      c.fillRect(p.x,p.y,(.2+noise(n+9)*.6)*scale,1.2);
    }
    for(const x of [-5.5,5.5])for(const z of [-9.52,9.52])this.glow(x,z,2.45,'#ff832d',scale*1.35,.52+Math.sin(t*11+x+z)*.1);
    this.glow(0,-10.9,2.3,s.control<-.7?'#ff4b44':'#4acafc',scale*1.7,.48);
    for(let k=0;k<4;k++){
      const i=k%2,site=MINES[i],x=k>1?-site.x:site.x,team=k>1?'enemy':'player';
      const level=s.muster.mines[team][i],active=level&&(!i||!contested(s,k>1?3:0));
      const shaft=this.shafts?.[k];
      if(shaft){
        shaft.mine.visible=shaft.rotor.visible=!!level;
        if(active)shaft.rotor.rotation.z-=dt*(level===2?1.9:1.12);
        shaft.rotor.scale.setScalar(level===2?1.32:1);
      }else{
        c.globalAlpha=1;c.fillStyle=gold;const pt=this.project(x,site.z);c.font='bold 14px Inter';
        c.fillText(level?'Mine '+level:'Gold',pt.x-12,pt.y);
      }
      this.glow(x,site.z+1.15,.85,gold,scale*(active?1.6:.95),.42+.1*Math.sin(t*3));
      if(active)for(let j=0;j<4;j++){
        const a=(t*.6+j*.25)%1;
        this.glow(x+Math.sin(j*13+a)*.86,site.z,1.5+a*2.1,gold,4,Math.sin(a*Math.PI));
      }
    }
    if(!this.editing){
      const burst=s.muster.pulse,age=burst?s.time-burst.at:Infinity;
      if(age<.95){
        const a=Math.min(age/.6,1),tone=burst.x>0?'#58caff':'#ff7045';
        const target=this.project(burst.x,burst.z,2);
        c.beginPath();
        for(let j=0;j<=16;j++){
          const u=a*j/16,pt=this.project(burst.x*u,-10.9+(burst.z+10.9)*u,2.2+Math.sin(u*Math.PI)*7);
          c.lineTo(pt.x,pt.y);
        }
        c.lineWidth=2.7;c.strokeStyle=tone;c.shadowBlur=9;c.shadowColor=tone;
        c.globalAlpha=.88*(1-age/.95);c.stroke();c.shadowBlur=0;
        this.glow(burst.x*a,-10.9+(burst.z+10.9)*a,2.2+Math.sin(a*Math.PI)*7,tone,scale*(a<1?1.35:3),Math.max(0,1-age));
        if(a>=1&&this.pulseAt!==burst.at){this.pulseAt=burst.at;this.burst(burst.x,burst.z,'crystal');}
      }
      for(const fx of s.effects){
        if(fx.phase==='impact'&&!this.lastEffects.has(fx.id))this.burst(fx.tx??fx.x,fx.tz??fx.z,fx.semanticKind);
      }
      this.lastEffects=new Set(s.effects.map(e=>e.id));
      if(dt>0)for(const u of s.units)if(u.action==='walk'&&Math.random()<dt*(u.speed>3?2:.55))this.burst(u.x,u.z,'dust');
    }
    this.embers=this.embers.filter(e=>t-e.born<e.life);
    for(const e of this.embers){
      const a=t-e.born,progress=a/e.life;
      const pt=this.project(e.x+e.dx*a,e.z+e.dz*a,e.dust?.12:Math.max(.04,e.y+e.vy*a-10*a*a));
      c.fillStyle=e.shade;c.globalAlpha=(1-progress)*(e.dust?.17:.95);
      c.beginPath();c.arc(pt.x,pt.y,e.dust?(progress+.3)*scale*.35:Math.max(.75,scale*.075),0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  draw(s,dt){
    const delta=s.paused||this.reducedMotion?0:dt;
    this.clock+=delta;this.fly(dt);
    // Keep the camera and the formation overlay in sync during a view change.
    if(this.editing&&!this.fallback)this.effectGroup.visible=false;
    else if(!this.fallback)this.effectGroup.visible=true;
    super.render(s,s.paused?0:dt*s.speed);
    this.ambient(s,delta);
  }
}

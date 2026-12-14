import { CARDS } from './armies.js';
import { SPECIALS } from './specials.js';

export class CombatText {
  constructor(){
    this.enabled=true;
    this.reset();
  }
  reset(){this.previous=new Map();this.labels=[];}
  update(frame,casts,active){
    if(!active||!this.enabled){if(this.previous.size||this.labels.length)this.reset();return;}
    const now=frame.time,next=new Map();
    this.labels=this.labels.filter(l=>now>=l.at&&now-l.at<l.life);
    const changes=[];
    for(const u of [...frame.units,...frame.structures]){
      if(u.rosterId==='plan')continue;
      const pre=this.previous.get(u.id);
      next.set(u.id,u);
      if(!pre)continue;
      const delta=Math.round(u.hp-pre.hp);
      if(Math.abs(delta)<5)continue;
      const old=this.labels.find(l=>l.id===u.id&&Math.sign(l.value)===Math.sign(delta)&&now-l.at<.24);
      if(old){old.value+=delta;continue;}
      changes.push({id:u.id,value:delta,at:now,life:.77,x:u.x,z:u.z,
        height:u.kind?(u.kind==='castle'?10:6.8):CARDS[u.unitId]?.role==='flying'?6.1:3.58,
        color:delta>0?'#a0ffc4':u.team==='player'?'#ff9079':'#ffe7aa'});
    }
    this.previous=next;
    this.labels.push(...changes.sort((a,b)=>Math.abs(b.value)-Math.abs(a.value)).slice(0,8).reverse());
    for(const f of casts){
      if(f.at>now||f.named||now-f.at>.26)continue;
      f.named=true;
      const skill=SPECIALS[f.unitId],name=f.name||skill.name;
      if(this.labels.some(l=>l.name===name&&now-l.at<.6&&Math.abs(l.x-f.source.x)<9&&Math.abs(l.z-f.source.z)<9))continue;
      this.labels.push({name,color:skill.color,x:f.source.x,z:f.source.z,
        height:CARDS[f.unitId].role==='flying'?7.1:4.78,at:now,life:f.lesson?.93:1.08});
    }
    // In crowds, prioritize specials and the strongest hits. Never let labels
    // from a large engagement accumulate outside the current second.
    if(this.labels.length>28)this.labels.splice(0,this.labels.length-28);
  }
  draw(field){
    if(!this.labels.length||!this.enabled)return;
    const c=field.ink,w=field.viewWidth,h=field.viewHeight,small=w<700;
    const occupied=[];
    c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.lineWidth=3;c.strokeStyle='#120e16e8';
    // Reserve the clearest positions for new cast names before damage ticks.
    for(let pass=0;pass<2;pass++)for(let i=this.labels.length-1;i>=0;i--){
      if(occupied.length>=(small?6:12))break;
      const l=this.labels[i];
      if(Boolean(l.name)!==(pass===0))continue;
      const a=(field.time-l.at)/l.life;
      if(a<0||a>=1)continue;
      const pos=field.project(l.x,l.z,l.height);
      let y=pos.y-a*(small?17:27);
      if(pos.x<0||pos.x>w||y<8||y>h)continue;
      const text=l.name||(l.value>0?'+':'')+l.value;
      const heavy=!l.name&&Math.abs(l.value)>=70;
      const size=(small?11:13)+(heavy?3:0);
      c.font='800 '+size+'px Inter, sans-serif';
      const half=c.measureText(text).width*.5+5;
      const x=Math.max(half,Math.min(w-half,pos.x));
      const collision=()=>occupied.some(p=>Math.abs(p.x-x)<p.half+half&&Math.abs(p.y-y)<size+3);
      if(collision())y-=size+4;
      if(y<9||collision())continue;
      occupied.push({x,y,half});
      c.globalAlpha=Math.min(1,(1-a)*3.5);
      c.fillStyle=l.color;
      c.strokeText(text,x,y);c.fillText(text,x,y);
    }
    c.restore();
  }
}

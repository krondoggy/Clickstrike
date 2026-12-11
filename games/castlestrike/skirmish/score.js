import { BattleAudio } from '../src/audio.js';

// Layer short original cues over the battle recordings. Use the same mixer,
// mute, voice limits and cleanup so a long skirmish cannot accumulate loops.
export class SkirmishAudio extends BattleAudio {
  play(kind,details={}){
    if(!this.enabled||this.activity.hidden||this.context?.state!=='running')return;
    const bell=(f,t,g,d=0)=>{this.tone(f,t,'sine',g,d,f*.996);this.tone(f*2.014,t*.46,'sine',g*.29,d);};
    if(kind==='place'||kind==='swap'){
      this._noise(.13,.08,1350,0,false,210);
      this.tone(134,.21,'triangle',.105,.01,52);
      bell(kind==='swap'?493.88:659.25,.22,.033,.065);
    }else if(kind==='mine'||kind==='pay'){
      const level=kind==='mine'?1:.36;
      for(let i=0;i<(kind==='mine'?3:2);i++){
        this._noise(.06,.04*level,5120,i*.072,false,2000);
        bell([1318,1760,1975][i],.32,.092*level,i*.072);
      }
      if(kind==='mine')this.tone(154,.37,'triangle',.14,0,72);
    }else if(kind==='wave'){
      for(const d of [0,.16,.43]){
        this._noise(.17,.064,480,d,false,120);
        this.tone(116,.35,'sine',.19,d,52);
      }
      for(const [f,d] of [[196,.06],[293.66,.4]]){
        this.tone(f*.957,.74,'triangle',.12,d,f);
        this.tone(f*1.49,.57,'sine',.068,d+.035,f*1.5);
      }
    }else if(kind==='pulse'){
      this._noise(.64,.1,270,.01,true,2400);
      this.tone(130,.55,'sine',.085,0,730,true);
      this.tone(109,.85,'triangle',.21,.53,31,true);
      this._noise(.64,.12,830,.54,true,92);
    }else if(kind==='select'){
      this._noise(.052,.032,3600,0,false,520);bell(880,.103,.029);
    }else if(kind==='deny'){
      this.tone(156,.16,'triangle',.09,0,103);
    }else if(kind==='cast'){
      if(this.context.currentTime<(this.nextCast||0))return;
      this.nextCast=this.context.currentTime+.45;
      this.tone(450,.22,'sine',.033,0,1140,true);
      this._noise(.23,.035,1830,0,true,530);
    }else super.play(kind,details);
  }
  _battleSound(kind,details){
    super._battleSound(kind,details);
    // Low transient for siege hits, leather and metal for close contact.
    if(kind==='impact'||kind==='collapse'){
      this.tone(106,.43,'sine',.108,.015,38,true);
      this._noise(.26,.048,750,.045,true,130);
    }else if(kind==='hit'){
      this._noise(.076,.04,540,.006,true,170);
      if(details.armorType==='heavy')this.tone(1680,.14,'sine',.021,.01,1480,true);
    }
  }
}

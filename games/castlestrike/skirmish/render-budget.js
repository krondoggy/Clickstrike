// Limit work by actual screen size and measured frame pacing. No browser or
// device model checks. The HUD, input coordinates and simulation stay in CSS
// pixels and game seconds regardless of drawing-buffer resolution.
export function graphicsMode(value){
  return value==='performance'||value==='high'?value:'auto';
}

export class RenderBudget {
  constructor(mode,constrained=false){
    this.constrained=constrained;
    this.select(mode);
  }
  select(mode){
    this.mode=graphicsMode(mode);
    // Large desktop screens may climb to full resolution once frames stay fast.
    this.ceiling=this.constrained?1:3;
    this.tier=this.mode==='high'?3:this.mode==='performance'?0:Math.min(2,this.ceiling);
    this.reset();
  }
  reset(){
    this.frames=0;
    this.duration=0;
    this.stalls=0;
    this.slow=0;
    this.fast=0;
  }
  ratio(width,height,dpr){
    const pixels=[720000,950000,1500000,3000000][this.tier];
    const density=[1,1.3,1.45,1.6][this.tier];
    return Math.min(dpr||1,density,Math.sqrt(pixels/Math.max(1,width*height)));
  }
  // Ignore isolated stalls (e.g. shader compilation). At 20 FPS or worse,
  // react in frames instead of waiting two seconds for each quality step.
  observe(ms){
    if(this.mode!=='auto'||ms<=0)return false;
    this.stalls=ms>=50?this.stalls+1:0;
    if(this.tier>0&&this.stalls>=10){
      this.tier--;
      this.reset();
      return true;
    }
    this.duration+=Math.min(ms,150);
    this.frames++;
    if(this.duration<1000)return false;
    const mean=this.duration/this.frames;
    this.slow=mean>21?this.slow+1:0;
    this.fast=mean<19?this.fast+1:0;
    this.frames=this.duration=0;
    if(this.slow>=2&&this.tier>0)this.tier--;
    else if(this.fast>=10&&this.tier<this.ceiling)this.tier++;
    else return false;
    this.reset();
    return true;
  }
}

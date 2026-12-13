import { canSwap, depthScale, distance, fits, openSlot, pointAt, pointOf, radius, YARD_WIDTH, YARD_DEPTH } from './board.js';
import { placementHint } from './armies.js';
import { portrait } from './cards.js';

export function locateMarker(node,p,id){
  const x=(p.x/YARD_WIDTH+.5)*100+'%',y=(p.z/YARD_DEPTH+.5)*100+'%';
  if(node._x!==x){node.style.left=x;node._x=x;}
  if(node._y!==y){node.style.top=y;node._y=y;}
  if(node._body!==id){
    const d=id?radius(id)*200:0;
    node.style.width=id?d/depthScale/YARD_WIDTH+'%':'';
    node.style.height=id?d/YARD_DEPTH+'%':'';
    node._body=id;
  }
}

// Generous selection targets help on a phone. A valid drop always takes
// precedence over a nearby selection target, even inside a packed line.
function nearest(slots,p,except=-1,select=false,models=false){
  let hit=-1,best=Infinity;
  slots.forEach((u,j)=>{
    if(!u||j===except)return;
    const d=distance(p,pointOf(j,u));
    if(d<=radius(u.id)*(select?2.15:1)&&d<best){hit=j;best=d;}
  });
  // The silhouette extends above the ring. Let the head of a model
  // start a drag when no closer footprint has claimed the pointer.
  if(models&&select&&hit<0){
    slots.forEach((u,j)=>{
      if(!u||j===except)return;
      const q=pointOf(j,u),h=q.z-p.z;
      if(h>0&&h<1.95&&Math.abs(p.x-q.x)*depthScale<radius(u.id)&&h<best){hit=j;best=h;}
    });
  }
  return hit;
}
export function bindPlacement(board,{slots,recruit,selected,choose,move,blocked}){
  const ghost=document.createElement('span');
  ghost.className='marker';ghost.hidden=true;board.append(ghost);
  let drag=null;
  const models=()=>board.id==='board'&&!board.classList.contains('tokens');
  function clear(){
    drag=null;
    ghost.hidden=true;
    board.classList.remove('dragging');
  }
  function intent(e){
    const rect=board.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
    if(x<0||x>1||y<0||y>1||!rect.width||!rect.height)return null;
    const army=slots();
    if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3)drag.moved=true;
    const carrying=drag?.moved&&drag.source>=0;
    const from=carrying?drag.source:selected();
    const id=from!==null?army[from]?.id:recruit();
    const point=pointAt(x,y,id);
    const hit=nearest(army,point,carrying?from:-1,!id,models());
    if(!id||from===hit)return {hit};
    const swap=from!==null&&hit>=0;
    const to=swap?hit:openSlot(army,point,from??-1);
    const ok=swap?canSwap(army,from,hit):to>=0&&fits(army,point,from,id);
    let state=!ok?'blocked':swap?'swap':'clear';
    if(ok&&!swap){
      const plan=from===null?army:army.slice();
      if(from!==null)plan[from]=null;
      state=placementHint(plan,to,id,point)||state;
    }
    return {id,point,from,hit,to,swap,carrying,state};
  }
  function preview(e){
    if(drag&&e.pointerId!==drag.id)return;
    const action=intent(e);
    if(!action?.id){ghost.hidden=true;return;}
    const {id,point,hit,swap,carrying,state}=action;
    locateMarker(ghost,swap?pointOf(hit,slots()[hit]):point,id);
    ghost.hidden=false;
    ghost.dataset.state=state;
    if(ghost.dataset.id!==id){
      ghost.innerHTML=portrait(id)+'<b></b>';
      ghost.dataset.id=id;
    }
    ghost.lastChild.textContent=state==='blocked'?'×':swap?'⇄':state==='clear'?'':'✦';
    board.classList.toggle('dragging',!!carrying);
  }
  function drop(e){
    const action=intent(e);
    clear();
    if(!action)return;
    const {id,from,hit,point,to,swap,state}=action;
    if(!id){if(hit>=0)choose(hit,e.shiftKey);return;}
    if(state==='blocked')blocked(swap);
    else if(swap)move(from,to);
    else if(from!==null)move(from,to,point);
    else choose(to,e.shiftKey,point);
  }
  board.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    const r=board.getBoundingClientRect();
    const p=pointAt((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    const source=recruit()?-1:nearest(slots(),p,-1,selected()===null,models());
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,source,moved:false};
    board.setPointerCapture(e.pointerId);
    if(e.pointerType==='touch')preview(e);
  };
  board.onpointermove=preview;
  board.onpointerleave=()=>{ghost.hidden=true;};
  board.onlostpointercapture=board.onpointercancel=e=>{if(e.pointerId===drag?.id)clear();};
  board.onpointerup=e=>{if(e.pointerId===drag?.id)drop(e);};
  return {clear,preview,drop,get hint(){return ghost.hidden?'':ghost.dataset.state;}};
}

// Capture the card only after a real drag. Taps still select it, and a
// horizontal swipe scrolls the roster on narrow screens.
export function bindRecruitDrag(roster,placement,{enabled,pick,chosen,cancel}){
  let press=null,dragged=false;
  roster.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    dragged=false;
    const card=e.target.closest('[data-unit]');
    if(card&&enabled())press={card,id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  roster.addEventListener('pointermove',e=>{
    if(press?.id!==e.pointerId)return;
    if(!dragged){
      if(press.y-e.clientY<7)return;
      if(e.pointerType==='touch'&&Math.abs(press.x-e.clientX)>press.y-e.clientY){press=null;return;}
      dragged=true;
      const id=press.card.dataset.unit;
      roster.setPointerCapture(e.pointerId);
      pick(id);
      if(chosen()!==id){press=null;return;}
      roster.classList.add('carrying');
    }
    placement.preview(e);
  });
  function end(e){
    if(press?.id!==e.pointerId)return;
    press=null;
    roster.classList.remove('carrying');
    if(!dragged)return;
    if(e.type==='pointerup'&&chosen())placement.drop(e);
    else{placement.clear();cancel();}
  }
  window.addEventListener('pointerup',end);
  window.addEventListener('pointercancel',end);
  roster.addEventListener('click',e=>{
    if(dragged&&e.detail){dragged=false;e.preventDefault();e.stopImmediatePropagation();}
  },true);
}

// Undo issues normal game commands, so saves, replays and gold all agree.
// Once battle begins only moves are reversible. Sales then have a cost.
export function formationHistory(){
  const past=[],future=[];
  function reset(){past.length=future.length=0;}
  function record(cmd,oldPoint,swapped,prep){
    const {slot,to,type}=cmd;
    let inverse;
    if(type==='move')inverse={type,slot:to,to:slot,point:swapped?undefined:oldPoint};
    else if(type==='recruit'&&prep)inverse={type:'sell',slot};
    else{
      if(['recruit','sell','start','upgrade'].includes(type))reset();
      return;
    }
    future.length=0;
    past.push({undo:inverse,redo:cmd});
    if(past.length>64)past.shift();
  }
  function apply(redo,order){
    const source=redo?future:past,entry=source.at(-1);
    if(!entry)return;
    const {type,...params}=redo?entry.redo:entry.undo;
    if(order(type,params,true))(redo?past:future).push(source.pop());
  }
  return {reset,record,apply,get canUndo(){return !!past.length;},get canRedo(){return !!future.length;}};
}

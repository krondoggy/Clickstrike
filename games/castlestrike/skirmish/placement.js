import { fits, openSlot, pointAt, pointOf, YARD_WIDTH, YARD_DEPTH } from './board.js';
import { placementHint } from './armies.js';
import { portrait } from './cards.js';

export function locateMarker(node,p){
  const x=(p.x/YARD_WIDTH+.5)*100+'%',y=(p.z/YARD_DEPTH+.5)*100+'%';
  if(node._x!==x){node.style.left=x;node._x=x;}
  if(node._y!==y){node.style.top=y;node._y=y;}
}

// Hit test the troops, never the guide squares. Pick the nearest center if
// the pointer lies inside overlapping touch targets on a small screen.
function nearest(slots,p,except=-1){
  let hit=-1,best=1.08;
  slots.forEach((u,j)=>{
    if(!u||j===except)return;
    const q=pointOf(j,u);
    const distance=Math.hypot((q.x-p.x)*.82,q.z-p.z);
    if(distance<best){hit=j;best=distance;}
  });
  return hit;
}

export function bindPlacement(board,{slots,recruit,selected,choose,move,blocked}){
  const ghost=document.createElement('span');
  ghost.className='marker';ghost.hidden=true;board.append(ghost);
  let drag=null;
  function clear(){
    drag=null;
    ghost.hidden=true;
    board.classList.remove('dragging');
  }
  function read(e){
    const rect=board.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
    if(x<0||x>1||y<0||y>1||!rect.width||!rect.height)return null;
    return pointAt(x,y);
  }
  function intent(e){
    const point=read(e);
    if(!point)return null;
    const army=slots();
    if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
    const carrying=drag?.moved&&drag.source>=0;
    const from=carrying?drag.source:selected();
    const hit=nearest(army,point,carrying?from:-1);
    const swap=from!==null&&hit>=0&&hit!==from;
    const to=swap?hit:openSlot(army,point,from??-1);
    return {point,from,hit,to,swap,carrying};
  }
  board.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    const point=read(e);
    if(!point)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,source:nearest(slots(),point),moved:false};
    board.setPointerCapture(e.pointerId);
  };
  board.onpointermove=e=>{
    if(drag&&e.pointerId!==drag.id)return;
    const action=intent(e);
    if(!action){ghost.hidden=true;return;}
    const {point,hit,from,to,swap,carrying}=action,army=slots();
    const id=from!==null?army[from]?.id:recruit();
    if(!id||hit===from){ghost.hidden=true;return;}
    const ok=swap||to>=0&&fits(army,point,from);
    const hint=ok&&!swap&&from===null?placementHint(army,to,id,point):'';
    locateMarker(ghost,swap?pointOf(hit,army[hit]):point);
    ghost.hidden=false;
    ghost.dataset.state=swap?'swap':!ok?'blocked':hint||'clear';
    if(ghost.dataset.id!==id){
      ghost.innerHTML=portrait(id)+'<b></b>';
      ghost.dataset.id=id;
    }
    ghost.lastChild.textContent=swap?'⇄':!ok?'×':hint?'✦':'';
    board.classList.toggle('dragging',!!carrying);
  };
  board.onpointerleave=()=>{ghost.hidden=true;};
  board.onlostpointercapture=board.onpointercancel=e=>{if(e.pointerId===drag?.id)clear();};
  board.onpointerup=e=>{
    if(e.pointerId!==drag?.id)return;
    const action=intent(e);
    clear();
    if(!action)return;
    const {from,hit,point,to,swap}=action;
    if(swap)move(from,to);
    else if(hit>=0&&from===null&&recruit())blocked();
    else if(hit>=0)choose(hit,e.shiftKey);
    else if(from!==null)move(from,to,point);
    else if(to>=0)choose(to,e.shiftKey,point);
  };
  return {clear,get hint(){return ghost.hidden?'':ghost.dataset.state;}};
}

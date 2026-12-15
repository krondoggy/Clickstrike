import { TROOPS } from './armies.js';
import { portrait } from './cards.js';
import { summary } from './online.js';
import { record, statsFor } from './lobby.js';
import { AI_TIERS, tierFor } from './ai-tiers.js';

const $=id=>document.getElementById(id);
const MODE_KEY='frontier-menu-mode';
const REFRESH_MS=30_000;
const icon=faction=>portrait(TROOPS[faction]?.find(u=>u.hero).id||TROOPS.alliance[0].id);

// Online play leads the main menu. Practice against the AI sits on the
// second tab, and the menu remembers whichever the player used last.
export function initModes(){
  const tabs=[$('mode-online'),$('mode-ai')];
  function choose(mode,focus=false){
    for(const tab of tabs){
      const on=tab.id==='mode-'+mode;
      tab.setAttribute('aria-selected',on);
      tab.tabIndex=on?0:-1;
      $(tab.getAttribute('aria-controls')).hidden=!on;
      if(on&&focus)tab.focus();
    }
    $('menu').dataset.opponents=mode;
    try{localStorage.setItem(MODE_KEY,mode);}catch{}
  }
  for(const tab of tabs){
    tab.onclick=()=>choose(tab.id.slice(5));
    tab.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      choose(tab.id==='mode-online'?'ai':'online',true);
    };
  }
  let saved;
  try{saved=localStorage.getItem(MODE_KEY);}catch{}
  // A player with a solo battle in progress finds Continue on the AI tab,
  // and an offline copy of the game has nothing to offer online.
  const offline=$('online').hidden&&$('invite').hidden;
  choose(offline||saved==='ai'||(!saved&&!$('continue').hidden)?'ai':'online');
  return {choose};
}

// The vs AI tab shows the ranked ladder. The arena's lobby reports the
// player's rating when this page can read it; otherwise new players start
// at the tier nearest 1,000.
export function initLadder(){
  function show(rating){
    const known=rating!=null,current=tierFor(known?rating:1000);
    $('menu-tiers').innerHTML=AI_TIERS.map((t,i)=>'<li'+(i===current?' aria-current="step"':'')+'>'+
      '<b>'+t.name+'</b><span>'+t.rating+'</span>'+(i===current?'<small>'+(known?'Your tier':'Start')+'</small>':'')+'</li>').join('');
    $('ladder-note').textContent=known?
      'Your vs AI rating is '+rating+'. '+(current<AI_TIERS.length-1?'Win to face the next tier.':'You face the strongest AI.'):
      'Win to climb. Each tier fights harder and is worth more rating.';
    $('ranked-ai-label').textContent='Battle the '+AI_TIERS[current].name+' AI';
  }
  document.addEventListener('ai-rating',e=>show(e.detail));
  show(null);
}

// What the Online tab says depends on what this copy of the site can reach.
export function describeOnline(){
  const ranked=!$('online').hidden,friends=!$('invite').hidden;
  $('online-note').textContent=ranked?
    'Ranked battles draw a random faction for each side. Climb the ladder in 1v1, 2v2 or 3v3.':
    friends?'Ranked matchmaking opens soon. Send a friend a link and battle them now.':
    'Online play needs a secure connection. Battle the AI instead.';
}

function escapeName(name){return String(name).replace(/[^a-zA-Z0-9_]/g,'');}

// host is the arena origin, or '' when this page is served by the arena.
export function initHall(host){
  const hall=$('hall');
  if(host==null)return;
  let data,board='ranked',size=1,timer,failed=false;
  hall.hidden=false;
  $('menu').classList.add('with-hall');

  function render(){
    for(const b of $('hall-boards').children){
      const on=b.dataset.board===board;
      b.setAttribute('aria-selected',on);
      b.tabIndex=on?0:-1;
    }
    $('hall-formats').hidden=board==='ai';
    for(const b of $('hall-formats').children)b.setAttribute('aria-pressed',Number(b.dataset.boardSize)===size);
    if(!data){
      $('hall-list').innerHTML='';
      $('hall-note').textContent=failed?'Leaderboards are offline right now.':'Loading leaderboards…';
      return;
    }
    const key=board==='ai'?'ai':size;
    const list=board==='ai'?data.ai:data.boards[size];
    $('hall-list').innerHTML=list.map((p,i)=>{
      const stats=statsFor(p,key);
      return '<li><span class="place">'+(i+1)+'</span>'+icon(p.avatar)+
        '<span class="handle"><b>'+escapeName(p.name)+'</b><small>'+record(stats)+'</small></span>'+
        '<strong>'+stats.rating+'</strong></li>';
    }).join('');
    $('hall-note').textContent=list.length?
      (board==='ai'?'Ranked 1v1 against an AI that gets harder as you climb.':'Top '+size+'v'+size+' commanders by Elo.'):
      board==='ai'?'No ranked vs AI battles yet. Be the first on the board.':
      'No '+size+'v'+size+' ranked battles yet. Claim the top spot.';
  }
  function live(){
    const online=data?.online??null,battles=data?data.battles.ranked+data.battles.ai:0;
    $('hall-online').textContent=online===null?'–':online.toLocaleString();
    $('hall-battles').textContent=battles.toLocaleString();
    $('hall-live').classList.toggle('quiet',!online);
    const count=$('online-count');
    count.hidden=!online;
    count.textContent=online?online.toLocaleString()+' online':'';
  }
  async function poll(){
    clearTimeout(timer);
    if(document.hidden)return;
    try{data=await summary(host);failed=false;}
    catch{failed=true;}
    render();live();
    timer=setTimeout(poll,REFRESH_MS);
  }
  for(const b of $('hall-boards').children)b.onclick=()=>{board=b.dataset.board;render();};
  for(const b of $('hall-formats').children)b.onclick=()=>{size=Number(b.dataset.boardSize);render();};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void poll();});
  render();
  void poll();
}

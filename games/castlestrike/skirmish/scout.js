import { ARMIES, CARDS, unlock } from './armies.js';
import { NAMES, COLORS, timeToTurn } from './lineup.js';
import { portrait } from './cards.js';
import { lumberPrice, spendableGold } from './frontier.js';

const $=id=>document.getElementById(id);

export function sightings(s,i){
  const leader=s.muster.leaders[i],report=leader.lastMarch;
  if(!report)return null;
  const counts=new Map();
  for(const {id,rank} of report.troops){
    const group=counts.get(id)||{id,count:0,ranks:[0,0,0]};
    group.count++;group.ranks[rank-1]++;counts.set(id,group);
  }
  return {wave:report.wave,total:report.troops.length,faction:leader.faction,
    groups:[...counts.values()].sort((a,b)=>b.count-a.count)};
}

// A suggestion uses only what actually marched and the player's own keep.
// Prefer an unlocked, faction-specific response to a noteworthy threat.
export function responseTo(report,leader){
  if(!report?.total)return null;
  const answers={
    alliance:['archer','spearman','gryphon','knight','mage','footman','priest'],
    horde:['headhunter','raider','wyvern','raider','shaman','raider','shaman'],
    undead:['cryptfiend','skeleton','frostwyrm','ghoul','banshee','skeleton','necromancer'],
    grove:['dryad','oak','owl','nightcat','moth','nightcat','druid'],
    storm:['harpoon','golem','roc','ram','stormseer','crag','stormseer'],
    oath:['quarrel','iselle','seraph','crusader','censor','vigil','templar'],
  };
  const needs=[d=>d.role==='flying',d=>d.role==='cavalry',d=>d.role==='siege',
    d=>d.role==='support'||d.role==='magic',d=>d.armorType==='heavy',d=>d.range>4,()=>true];
  for(const [i,id] of answers[leader.faction].entries()){
    const test=needs[i];
    if(unlock(CARDS[id])>leader.keep)continue;
    const threat=report.groups.find(g=>test(CARDS[g.id]));
    if(threat)return {id,against:threat.id};
  }
}

export function initScout({match,show,inspect,edit,choose}){
  const panel=$('intel'),list=$('intel-list'),pick=$('answer-wave');
  let current=3,seen,offer=null;
  function countdown(s){
    const text=NAMES[current]+' deploys in '+Math.ceil(timeToTurn(s,current))+'s';
    if($('last-march').textContent!==text)$('last-march').textContent=text;
  }
  function updateOffer(s){
    const leader=s.muster.leaders[0];
    const disabled=spendableGold(leader)<offer.gold||offer.wood>leader.lumber||!leader.slots.includes(null);
    if(pick.disabled!==disabled)pick.disabled=disabled;
  }
  function select(i){
    current=i;
    const s=match(),report=sightings(s,i);
    seen=s.muster.leaders[i].lastMarch;
    offer=null;
    for(const [j,b] of Array.from($('commanders').children).entries()){
      b.setAttribute('aria-pressed',j+3===i);
    }
    pick.hidden=true;
    panel.dataset.house=s.faction;
    if(!report){
      countdown(s);
      list.innerHTML='';
      $('intel-tip').textContent='Scouts will report the troops that leave the castle.';
      return;
    }
    const {faction,total,groups,wave}=report;
    panel.dataset.house=faction;
    $('last-march').innerHTML='<i class="crest '+faction+'"></i><b>'+ARMIES[faction].name+
      '</b> · Wave '+wave+' · '+total+(total===1?' troop':' troops');
    list.innerHTML=groups.map(({id,ranks,count})=>{
      const d=CARDS[id];
      const levels=ranks.map((n,j)=>n?n+' × rank '+(j+1):'').filter(Boolean).join(' · ');
      return '<button data-sighting="'+id+'"><div>'+portrait(id)+'</div><span><b>'+d.name+
        ' × '+count+'</b><small>'+levels+'</small></span><span>Weak to<br><strong>'+d.counter+
        '</strong></span><i aria-hidden="true">›</i></button>';
    }).join('');
    const choice=responseTo(report,s.muster.leaders[0]);
    if(!choice){$('intel-tip').textContent='No troops deployed on this turn.';return;}
    const d=CARDS[choice.id];
    $('intel-tip').innerHTML='<b>Against '+CARDS[choice.against].name+', try '+d.name+'.</b> '+d.text;
    pick.hidden=false;
    const wood=s.muster.frontier?lumberPrice(d.id):0;
    pick.textContent='Select '+d.name+' · '+d.cost+'g'+(wood?' '+wood+' lumber':'');
    offer={gold:d.cost,wood};
    updateOffer(s);
    pick.onclick=()=>{panel.close();choose(choice.id);};
  }
  $('commanders').innerHTML=NAMES.slice(3).map((n,j)=>
    '<button data-chief="'+(j+3)+'" style="--color:'+COLORS[j+3]+'">'+n+'</button>').join('');
  $('commanders').onclick=e=>{
    const b=e.target.closest('[data-chief]');if(b)select(+b.dataset.chief);
  };
  $('intel-list').onclick=e=>{
    const b=e.target.closest('[data-sighting]');
    if(b)inspect(current,b.dataset.sighting);
  };
  $('return-board').onclick=()=>{panel.close();edit();};
  $('scout').onclick=()=>{select(3+Math.max(0,match().wave-1)%3);show(panel);panel.scrollTop=0;};
  return function refresh(){
    if(!panel.open)return;
    const s=match();
    if(seen!==s.muster.leaders[current].lastMarch){
      const focus=document.activeElement,unit=focus?.dataset.sighting;
      const top=panel.scrollTop,offset=list.scrollTop;
      select(current);
      if(unit||focus===pick){
        const target=unit?list.querySelector('[data-sighting="'+unit+'"]'):!pick.hidden&&!pick.disabled&&pick;
        (target||$('commanders').children[current-3]).focus({preventScroll:true});
      }
      panel.scrollTop=top;list.scrollTop=offset;
    }else if(!seen)countdown(s);
    else if(offer)updateOffer(s);
  };
}

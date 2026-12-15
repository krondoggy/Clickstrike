import { ARMIES, CARDS, unlock } from './armies.js';
import { NAMES, COLORS, teamSize, timeToTurn } from './lineup.js';
import { portrait } from './cards.js';
import { typeIcon } from '../src/unit-types.js';
import { lumberPrice, spendableGold, population, populationLimit, populationMessage } from './frontier.js';
import { LESSONS } from './specials.js';

const $=id=>document.getElementById(id);

export function sightings(s,i){
  if(!Number.isInteger(i)||i<3||i>=3+teamSize(s))return null;
  const leader=s.muster.leaders[i],report=leader.lastMarch;
  if(!report)return null;
  const counts=new Map();
  for(const {id,rank,tier} of report.troops){
    const group=counts.get(id)||{id,count:0,ranks:[0,0,0]};
    // Only a deployed tier is public. Camp purchases belong to a future wave.
    if(tier)group.tier=Math.max(tier,group.tier||0);
    group.count++;group.ranks[rank-1]++;counts.set(id,group);
  }
  return {wave:report.wave,total:report.troops.length,faction:leader.faction,
    groups:[...counts.values()].sort((a,b)=>b.count-a.count)};
}

// Each lesson adds roughly half a recruit's weight per copy. Flyers still
// demand an immediate answer if no one in the player's formation can hit air.
function threatOrder(groups,leader){
  const airCover=leader.slots?.some(p=>p&&CARDS[p.id].canHitAir);
  const priority=g=>!airCover&&CARDS[g.id].role==='flying'?1:0;
  const weight=g=>(g.count||1)*(1+(g.tier||0)*.5)+(g.ranks?.[1]||0)*.3+(g.ranks?.[2]||0)*.6;
  return [...groups].sort((a,b)=>priority(b)-priority(a)||weight(b)-weight(a)||(b.tier||0)-(a.tier||0));
}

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
  const hasHero=leader.slots?.some(p=>p&&CARDS[p.id].hero);
  for(const threat of threatOrder(report.groups,leader)){
    const enemy=CARDS[threat.id];
    for(const [i,id] of answers[leader.faction].entries()){
      const answer=CARDS[id];
      if(unlock(answer)>leader.keep||answer.hero&&hasHero)continue;
      if(enemy.role==='flying'&&!answer.canHitAir)continue;
      if(needs[i](enemy))return {id,against:threat.id};
    }
  }
}

export function offerBlocker(leader,id,frontier){
  if(!leader.slots.includes(null))return 'Formation full. Dismiss a troop to free a spot.';
  if(frontier&&population(leader)>=populationLimit(leader))return populationMessage(leader);
  const gold=CARDS[id].cost-spendableGold(leader),wood=frontier?lumberPrice(id)-leader.lumber:0;
  const need=[gold>0&&gold+' gold',wood>0&&wood+' lumber'].filter(Boolean);
  return need.length?'Need '+need.join(' and ')+'.':'';
}

export function initScout({match,show,inspect,edit,choose}){
  const panel=$('intel'),list=$('intel-list'),pick=$('answer-wave');
  const reason=document.createElement('div');
  reason.id='intel-shortfall';
  pick.setAttribute('aria-describedby',reason.id);
  $('intel-tip').after(reason);
  let current=3,seen,offer=null;
  function countdown(s){
    const text=NAMES[current]+' deploys in '+Math.ceil(timeToTurn(s,current))+'s';
    if($('last-march').textContent!==text)$('last-march').textContent=text;
  }
  function updateOffer(s){
    const problem=offerBlocker(s.muster.leaders[0],offer,s.muster.frontier);
    if(reason.textContent!==problem)reason.textContent=problem;
    if(pick.disabled!==!!problem)pick.disabled=!!problem;
  }
  function select(i){
    current=i;
    const s=match(),report=sightings(s,i);
    seen=report?.wave;
    offer=null;
    reason.textContent='';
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
    list.innerHTML=groups.map(({id,ranks,count,tier=0})=>{
      const d=CARDS[id],counter=CARDS[d.counter];
      const levels=ranks.map((n,j)=>n?n+' × rank '+(j+1):'').filter(Boolean).join(' · ');
      const latest=tier?'<small class="lesson">Academy '+['','I','II','III'][tier]+' · '+LESSONS[id][tier-1].name+'</small>':'';
      return '<button data-sighting="'+id+'" data-tier="'+tier+'"><div>'+portrait(id)+typeIcon(d.role)+'</div><span><b>'+d.name+
        ' × '+count+'</b><small>'+d.job+' · '+levels+'</small>'+latest+'</span><span>Weak to<br><strong>'+counter.name+
        '</strong><small>'+typeIcon(counter.role)+counter.job+'</small></span><i aria-hidden="true">›</i></button>';
    }).join('');
    const choice=responseTo(report,s.muster.leaders[0]);
    if(!choice){$('intel-tip').textContent='No troops deployed on this turn.';return;}
    const d=CARDS[choice.id];
    $('intel-tip').innerHTML='<b>Against '+CARDS[choice.against].name+', try '+typeIcon(d.role)+d.name+'.</b> '+d.text;
    pick.hidden=false;
    const wood=s.muster.frontier?lumberPrice(d.id):0;
    pick.textContent='Select '+d.name+' · '+d.cost+'g'+(wood?' '+wood+' lumber':'');
    offer=d.id;
    updateOffer(s);
    pick.onclick=()=>{panel.close();choose(choice.id);};
  }
  $('commanders').onclick=e=>{
    const b=e.target.closest('[data-chief]');if(b)select(+b.dataset.chief);
  };
  $('intel-list').onclick=e=>{
    const b=e.target.closest('[data-sighting]');
    if(b)inspect(current,b.dataset.sighting,Number(b.dataset.tier));
  };
  $('return-board').onclick=()=>{panel.close();edit();};
  $('scout').onclick=()=>{
    const s=match(),size=teamSize(s);
    // The same page can start another match with a new roster or opponent.
    $('commanders').replaceChildren(...NAMES.slice(3,3+size).map((name,j)=>{
      const button=document.createElement('button');
      button.dataset.chief=3+j;
      button.style.setProperty('--color',COLORS[3+j]);
      button.textContent=name;
      return button;
    }));
    select(3+Math.max(0,s.wave-1)%size);
    show(panel);panel.scrollTop=0;
  };
  return function refresh(){
    if(!panel.open)return;
    const s=match();
    if(seen!==s.muster.leaders[current].lastMarch?.wave){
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

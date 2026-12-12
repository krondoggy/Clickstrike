import { ARMIES, CARDS, unlock } from './armies.js';
import { NAMES, COLORS, timeToTurn } from './lineup.js';
import { portrait } from './cards.js';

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
  const a=leader.faction==='alliance',h=leader.faction==='horde';
  const options=[
    [d=>d.role==='flying',a?'archer':h?'headhunter':'cryptfiend'],
    [d=>d.role==='cavalry',a?'spearman':h?'raider':'skeleton'],
    [d=>d.role==='siege',a?'gryphon':h?'wyvern':'frostwyrm'],
    [d=>d.role==='support'||d.role==='magic',a?'knight':h?'raider':'ghoul'],
    [d=>d.armorType==='heavy',a?'mage':h?'shaman':'banshee'],
    [d=>d.range>4,a?'footman':h?'raider':'skeleton'],
    [()=>true,a?'priest':h?'shaman':'necromancer'],
  ];
  for(const [test,id] of options){
    if(unlock(CARDS[id])>leader.keep)continue;
    const threat=report.groups.find(g=>test(CARDS[g.id]));
    if(threat)return {id,against:threat.id};
  }
}

export function initScout({match,show,inspect,edit,choose}){
  const panel=$('intel');
  let current=3;
  function select(i){
    current=i;
    const s=match(),report=sightings(s,i);
    for(const [j,b] of Array.from($('commanders').children).entries()){
      b.setAttribute('aria-pressed',j+3===i);
    }
    const list=$('intel-list'),pick=$('answer-wave');
    pick.hidden=true;
    panel.dataset.house=s.faction;
    if(!report){
      $('last-march').textContent=NAMES[i]+' deploys in '+Math.ceil(timeToTurn(s,i))+'s';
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
    pick.textContent='Select '+d.name+' · '+d.cost+'g';
    pick.disabled=s.gold<d.cost||!s.muster.leaders[0].slots.includes(null);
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
  $('scout').onclick=()=>{select(3+(match().wave-1)%3);show(panel);panel.scrollTop=0;};
}

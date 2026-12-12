import { COSTS, TECH, forgeLevel } from './forge.js';
import { CARDS, ARMIES, TROOPS, profile, pack } from './armies.js';
import { portrait } from './cards.js';

const $=id=>document.getElementById(id);
const emblems={
  power:'M7 28l19-19 9-2-2 9-19 19 M5 21l14 14 M8 31l-4 5 M17 23l10-10',
  health:'M20 4l14 5v10q0 10-14 17Q6 29 6 19V9Z M20 12v15 M13 19h14',
  haste:'M3 9l10 11L3 31M15 9l10 11-10 11M27 9l10 11-10 11',
};

export function initSmithy({show,order,match,selected,wave}){
  const panel=$('smithy'), shop=$('tech');
  shop.innerHTML=TECH.map(t=>'<section class="tech '+t.id+'">'+
    '<svg aria-hidden="true" viewBox="0 0 40 40"><path d="'+emblems[t.id]+'"/></svg>'+
    '<div><b>'+t.name+'</b><small></small><div class="levels">'+
    COSTS.map(()=>'<i></i>').join('')+'</div></div>'+
    '<button data-tech="'+t.id+'"></button></section>').join('');
  const render=()=>{
    const s=match(),l=s.muster.leaders[0],f=l.forge;
    $('forge-army').textContent=ARMIES[l.faction].name+' · '+forgeLevel(f)+' / '+TECH.length*COSTS.length;
    $('forge-gold').textContent=s.gold.toLocaleString('en-US');
    $('forge-wave').textContent='Next deployment · Wave '+wave(s);
    TECH.forEach((t,i)=>{
      const n=f[t.id],cost=COSTS[n],row=shop.children[i],button=row.querySelector('button');
      const label=t.stat+' +'+n*t.bonus+'%'+(cost?' → +'+(n+1)*t.bonus+'%':'');
      row.querySelector('small').textContent=label;
      for(const [k,pip] of Array.from(row.querySelectorAll('i')).entries())pip.classList.toggle('lit',k<n);
      button.disabled=!cost||s.gold<cost;
      button.innerHTML=cost?'<span><i class="coin"></i>'+cost+'</span>'+(button.disabled?'<small>Need '+(cost-s.gold)+'g</small>':'<small>Level '+(n+1)+'</small>'):'Max level';
      button.setAttribute('aria-label',t.name+'. '+label+'. '+(cost?'Upgrade for '+cost+' gold.':'Max level.'));
    });
    const j=selected()??l.slots.findIndex(Boolean),unit=l.slots[j];
    const id=unit?.id||TROOPS[l.faction][0].id,rank=unit?.rank||1;
    const stats=profile(id,rank,wave(s),unit&&pack(l.slots,j),f);
    $('forge-preview').innerHTML='<div>'+portrait(id)+'</div><div><b>'+CARDS[id].name+
      ' · Rank '+rank+'</b><small>'+stats.maxHp+' HP &nbsp; '+stats.damage+' ATK &nbsp; '+stats.attackSpeed.toFixed(2)+'s per hit</small></div>';
  };
  $('forge').onclick=()=>{
    $('forge-note').textContent='Choose a permanent upgrade.';
    render();show(panel);panel.scrollTop=0;
  };
  shop.onclick=e=>{
    const id=e.target.closest('[data-tech]')?.dataset.tech;
    if(!id||!order('forge',{tech:id}))return;
    render();
    const l=match().muster.leaders[0],t=TECH.find(t=>t.id===id);
    $('forge-note').textContent=t.name+' forged · +'+l.forge[id]*t.bonus+'% '+t.stat.toLowerCase();
  };
}

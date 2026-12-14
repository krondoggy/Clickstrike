import { SPECIALS, LESSONS, MAX_SKILL, costOf, skillText } from './specials.js';
import { COSTS, TECH, forgeLevel } from './forge.js';
import { CARDS, ARMIES, TROOPS, profile, pack } from './armies.js';
import { portrait } from './cards.js';
import { spendableGold } from './frontier.js';
import { keepName } from './lineup.js';
import { keepUpgrade } from './base.js';
import { price } from './workforce.js';
import { veteran, veteranStats } from './veterans.js';

const $=id=>document.getElementById(id);
const emblems={
  power:'M7 28l19-19 9-2-2 9-19 19 M5 21l14 14 M8 31l-4 5 M17 23l10-10',
  health:'M20 4l14 5v10q0 10-14 17Q6 29 6 19V9Z M20 12v15 M13 19h14',
  haste:'M3 9l10 11L3 31M15 9l10 11-10 11M27 9l10 11-10 11',
};
const glyphs={
  strike:'M7 18L21 4l-1 6L10 20M5 14l7 7M8 18l-5 5M4 20l2 2',
  volley:'M3 21L20 4M13 5l7-1-1 7M2 14L12 4M4 5l8-1M10 22l10-10M19 20l1-8',
  nova:'M12 1l2 7 6-4-4 6 7 2-7 2 4 6-6-4-2 7-2-7-6 4 4-6-7-2 7-2-4-6 6 4Z',
  ward:'M12 2L21 5v5q0 8-9 12Q3 18 3 10V5Z M12 6l3 5-3 5-3-5Z',
  heal:'M10 3h4v6h6v5h-6v7h-4v-7H4V9h6Z M3 2v4M1 4h4M21 17v4M19 19h4',
  hex:'M1 12Q12-2 23 12Q12 26 1 12Z M12 8l3 4-3 4-3-4Z M12 1v2M12 21v2M3 3l2 2M19 19l2 2M3 21l2-2M19 5l2-2',
};
const numerals=['I','II','III'];
const valueOf={
  power:p=>p.damage+' ATK',
  health:p=>p.maxHp+' HP',
  haste:p=>p.attackSpeed.toFixed(2)+'s / hit',
};

export function initSmithy({show,order,match,selected,wave,preview}){
  const panel=$('smithy'), shop=$('tech'),content=panel.querySelector('.building-content');
  content.insertAdjacentHTML('afterbegin',
    '<section id="forge-lock" hidden aria-labelledby="forge-requirement">'+
      '<div><strong id="forge-requirement"></strong><small id="forge-shortfall"></small></div>'+
      '<button id="forge-upgrade-keep" aria-describedby="forge-shortfall"></button>'+
    '</section>');
  const gate=$('forge-lock'),upgrade=$('forge-upgrade-keep');
  shop.innerHTML=TECH.map(t=>'<section class="tech '+t.id+'">'+
    '<svg aria-hidden="true" viewBox="0 0 40 40"><path d="'+emblems[t.id]+'"/></svg>'+
    '<div><b>'+t.name+'</b><small></small><div class="levels">'+
    COSTS.map(()=>'<i></i>').join('')+'</div></div><div class="forge-result"></div>'+
    '<button data-tech="'+t.id+'"></button></section>').join('');
  let skills=false,active,shownGold,shownWood,shownWave,shownKeep;
  const requiredTier=()=>skills?3:2;
  function renderGate(l){
    const tier=requiredTier();
    gate.hidden=l.keep>=tier;
    if(gate.hidden)return;
    const name=skills?'Academy':'Armory';
    const {cost,wood,available,need}=keepUpgrade(l);
    $('forge-requirement').textContent=name+' opens at '+keepName(tier);
    const reserve=l.gold-spendableGold(l);
    const hint=l.keep+1<tier?keepName(l.keep+1)+' comes first.':'';
    $('forge-shortfall').textContent=[hint,need?'Need '+need+'.':'',
      reserve?reserve+' gold reserved for your first peasant.':''].filter(Boolean).join(' ');
    const next='Upgrade to '+keepName(l.keep+1);
    upgrade.disabled=!available;
    upgrade.setAttribute('aria-label',next+' for '+cost+' gold'+(wood?' and '+wood+' lumber':''));
    upgrade.innerHTML='<span>'+next+'</span>'+price(cost,wood);
  }
  upgrade.onclick=()=>{
    const l=match().muster.leaders[0];
    if(l.keep>=requiredTier()||!order('keep'))return;
    render();
    content.scrollTop=0;
  };
  function training(leader){
    const roster=TROOPS[leader.faction];
    const counts=new Map();
    for(const p of leader.slots)if(p)counts.set(p.id,(counts.get(p.id)||0)+1);
    const tier=id=>leader.skills[id]||0;
    const grid=$('skill-grid');
    if(grid.dataset.army!==leader.faction){
      grid.dataset.army=leader.faction;
      grid.innerHTML=roster.map(d=>'<button data-student="'+d.id+'"><div>'+portrait(d.id)+'</div><span>'+d.name+'<small></small></span></button>').join('');
    }
    for(const b of grid.children){
      const id=b.dataset.student,n=counts.get(id)||0,level=tier(id);
      b.setAttribute('aria-pressed',id===active);
      b.classList.toggle('reserve',!n);
      b.querySelector('div').dataset.learned=numerals[level-1]||'';
      b.querySelector('small').textContent=n?(level===MAX_SKILL?'Mastered':level+' / '+MAX_SKILL+' learned'):'Reserve';
      b.title=CARDS[id].name+' · '+n+' in formation · '+level+' of '+MAX_SKILL+' learned';
      b.setAttribute('aria-label',b.title);
    }
    const skill=SPECIALS[active],level=tier(active),owned=counts.has(active);
    $('skill-detail').style.setProperty('--spell',skill.color);
    $('skill-picture').innerHTML=portrait(active);
    $('skill-unit').textContent=CARDS[active].name+' · '+skill.seconds+'s base cooldown';
    $('skill-name').textContent=skill.name;
    $('skill-current').textContent=skillText(active,0);
    // All lessons, even locked ones, can be inspected without buying them.
    $('skill-next').innerHTML=LESSONS[active].map(({style,name,text},i)=>{
      const learned=i<level,locked=i>level||!owned||leader.keep<3;
      const state=learned?'Learned':locked?'Locked':'Next';
      const isPreview=i===Math.min(level,MAX_SKILL-1);
      const cost=costOf(active,i);
      return '<button'+(isPreview?' id="try-skill"':'')+' data-lesson="'+(i+1)+'" class="lesson '+style+' '+state.toLowerCase()+'"'+
        ' aria-label="Preview '+name+'. '+state+'. '+(learned?'':cost+' gold. ')+text+'" title="Preview '+name+'">'+
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[style]+'"/></svg>'+
        '<span class="lesson-title"><b>'+numerals[i]+' · '+name+'</b><span>'+state+(learned?'':price(cost))+'</span></span>'+
        '<span class="lesson-text">'+text+'</span></button>';
    }).join('');
  }
  function skillPrice(leader){
    const train=$('train-skill'),level=leader.skills[active]||0,cost=costOf(active,level);
    const budget=spendableGold(leader),owned=leader.slots.some(p=>p?.id===active);
    train.disabled=leader.keep<3||!cost||!owned||budget<cost;
    train.innerHTML=leader.keep<3?'Requires Keep III':!cost?'All skills learned':!owned?'Recruit '+CARDS[active].name+' first':
      train.disabled?'Need '+(cost-budget)+' more gold':'Learn '+LESSONS[active][level].name+price(cost);
  }
  const render=()=>{
    const s=match(),l=s.muster.leaders[0],f=l.forge;
    shownGold=s.gold;shownWood=l.lumber;shownKeep=l.keep;shownWave=wave(s);
    renderGate(l);
    $('forge-army').textContent=ARMIES[l.faction].name+' · '+(!gate.hidden?keepName(l.keep):
      skills?'Unit skills':'Upgrades '+forgeLevel(f)+' / '+TECH.length*COSTS.length);
    $('forge-gold').textContent=s.gold.toLocaleString('en-US');
    if(!s.muster.frontier)$('forge-wave').textContent='Next deployment · Wave '+shownWave;
    panel.dataset.house=l.faction;
    $('forge-title').textContent=skills?'Academy':'Armory';
    $('army-shop').hidden=skills;
    $('skill-shop').hidden=!skills;
    $('army-tab').setAttribute('aria-pressed',!skills);
    $('skill-tab').setAttribute('aria-pressed',skills);
    if(skills){
      training(l);skillPrice(l);return;
    }
    // Match the march calculations, including hero growth, formation and
    // veteran modifiers. Keep a selected copy when duplicates have different ranks.
    const slot=selected(),j=l.slots[slot]?.id===active?slot:l.slots.findIndex(p=>p?.id===active);
    const unit=l.slots[j],rank=unit?.rank||1,path=veteran(active,unit?.branch);
    const paired=!!unit&&pack(l.slots,j);
    const stats=forge=>veteranStats(profile(active,rank,shownWave,paired,forge),path);
    const current=stats(f),name=path?.name||CARDS[active].name;
    $('forge-focus').innerHTML='<div>'+portrait(active)+'</div><div><b>'+name+'</b><small>'+
      (unit?'Rank '+numerals[rank-1]+(paired?' · Pack hunt':''):'Recruit preview')+' · Wave '+shownWave+'</small></div>';
    TECH.forEach((t,i)=>{
      const n=f[t.id],cost=COSTS[n],row=shop.children[i],button=row.querySelector('button');
      const label=t.stat+' +'+n*t.bonus+'%'+(cost?' → +'+(n+1)*t.bonus+'%':'');
      row.querySelector('small').textContent=label;
      const value=valueOf[t.id],next=cost?value(stats({...f,[t.id]:n+1})):null;
      row.querySelector('.forge-result').innerHTML=value(current)+(next?' → <strong>'+next+'</strong>':'');
      for(const [k,pip] of row.querySelectorAll('.levels i').entries())pip.classList.toggle('lit',k<n);
      button.setAttribute('aria-label',t.name+'. '+label+'. '+(next?name+' from '+value(current)+' to '+next+'. Upgrade for '+cost+' gold.':'Max level.'));
    });
    techPrices(l);
  };
  function techPrices(leader){
    const budget=spendableGold(leader);
    TECH.forEach((t,i)=>{
      const n=leader.forge[t.id],cost=COSTS[n],button=shop.children[i].querySelector('button');
      button.disabled=leader.keep<2||!cost||budget<cost;
      button.innerHTML=cost?'<span><i class="coin"></i>'+cost+'</span>'+(leader.keep>=2&&budget<cost?'<small>Need '+(cost-budget)+'g</small>':'<small>Level '+(n+1)+'</small>'):'Max level';
    });
  }
  function openForge(tab){
    const {muster}=match(),leader=muster.leaders[0];
    skills=tab==='academy'||(!tab&&leader.keep>=3&&!!leader.slots[selected()]);
    $('skill-tab').disabled=!muster.frontier&&leader.keep<3;
    $('skill-tab').textContent=$('skill-tab').disabled?'Academy (III)':'Academy';
    $('army-tab').textContent='Armory';
    active=(leader.slots[selected()]||leader.slots.find(Boolean)||TROOPS[leader.faction][0]).id;
    $('forge-note').textContent='';
    render();show(panel);content.scrollTop=0;
  }
  openForge.refresh=()=>{
    if(!panel.open)return;
    const s=match(),l=s.muster.leaders[0];
    const nextWave=wave(s);
    if(shownWave===nextWave&&shownGold===s.gold&&shownWood===l.lumber&&shownKeep===l.keep)return;
    const top=content.scrollTop;
    if((!skills&&shownWave!==nextWave)||shownKeep!==l.keep)render();
    else{
      // Only Armory stats scale by wave. Keep the selected Academy lesson
      // and keyboard focus intact through deposits and new deployments.
      shownGold=s.gold;shownWood=l.lumber;shownWave=nextWave;
      renderGate(l);
      $('forge-gold').textContent=shownGold.toLocaleString('en-US');
      if(skills)skillPrice(l);else techPrices(l);
    }
    content.scrollTop=top;
  };
  function switchTab(value){
    if(skills!==value)content.scrollTop=0;
    skills=value;$('forge-note').textContent='';render();
  }
  $('army-tab').onclick=()=>switchTab(false);
  $('skill-tab').onclick=()=>switchTab(true);
  function cycle(step){
    const roster=TROOPS[match().muster.leaders[0].faction],i=roster.findIndex(p=>p.id===active);
    active=roster[(i+step+roster.length)%roster.length].id;
    switchTab(false);
  }
  $('forge-prev').onclick=()=>cycle(-1);
  $('forge-next').onclick=()=>cycle(1);
  $('skill-grid').onclick=e=>{
    const id=e.target.closest('[data-student]')?.dataset.student;
    if(id){active=id;switchTab(true);}
  };
  $('skill-next').onclick=e=>{
    const row=e.target.closest('[data-lesson]');
    if(row)preview(active,Number(row.dataset.lesson));
  };
  $('train-skill').onclick=()=>{
    if(!order('skill',{id:active}))return;
    render();
    const level=match().muster.leaders[0].skills[active];
    $('forge-note').textContent=CARDS[active].name+' learned '+LESSONS[active][level-1].name+' for wave '+shownWave+'.';
  };
  shop.onclick=e=>{
    const id=e.target.closest('[data-tech]')?.dataset.tech;
    if(!id||!order('forge',{tech:id}))return;
    render();
    const l=match().muster.leaders[0],t=TECH.find(t=>t.id===id);
    $('forge-note').textContent=t.name+' forged · +'+l.forge[id]*t.bonus+'% '+t.stat.toLowerCase();
  };
  return openForge;
}

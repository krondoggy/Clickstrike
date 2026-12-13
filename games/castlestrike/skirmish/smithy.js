import { SPECIALS, MAX_SKILL, costOf, skillText } from './specials.js';
import { COSTS, TECH, forgeLevel } from './forge.js';
import { CARDS, ARMIES, TROOPS, profile, pack } from './armies.js';
import { portrait } from './cards.js';
import { spendableGold } from './frontier.js';
import { keepName } from './lineup.js';
import { keepUpgrade } from './base.js';
import { price } from './workforce.js';

const $=id=>document.getElementById(id);
const emblems={
  power:'M7 28l19-19 9-2-2 9-19 19 M5 21l14 14 M8 31l-4 5 M17 23l10-10',
  health:'M20 4l14 5v10q0 10-14 17Q6 29 6 19V9Z M20 12v15 M13 19h14',
  haste:'M3 9l10 11L3 31M15 9l10 11-10 11M27 9l10 11-10 11',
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
    COSTS.map(()=>'<i></i>').join('')+'</div></div>'+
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
    const count=id=>leader.slots.filter(p=>p?.id===id).length;
    const tier=id=>leader.skills[id]||0;
    const grid=$('skill-grid');
    if(grid.dataset.army!==leader.faction){
      grid.dataset.army=leader.faction;
      grid.innerHTML=roster.map(d=>'<button data-student="'+d.id+'"><div>'+portrait(d.id)+'</div><span>'+d.name+'<small></small></span></button>').join('');
    }
    for(const b of grid.children){
      const id=b.dataset.student,n=count(id),level=tier(id);
      b.setAttribute('aria-pressed',id===active);
      b.classList.toggle('reserve',!n);
      b.querySelector('small').textContent=n?(level===MAX_SKILL?'Mastered':'Lv '+level+' / '+MAX_SKILL):'Reserve';
      b.title=SPECIALS[id].name;
    }
    const skill=SPECIALS[active],level=tier(active),cost=costOf(active,level);
    $('skill-detail').style.setProperty('--spell',skill.color);
    $('skill-picture').innerHTML=portrait(active);
    $('skill-unit').textContent=CARDS[active].name+' · '+(level?'Level '+level:'Base')+' · '+skill.seconds+'s cooldown';
    $('skill-name').textContent=skill.name;
    $('skill-current').textContent=skillText(active,level);
    $('skill-next').innerHTML=cost?'<b>Level '+(level+1)+'</b> '+skillText(active,level+1):'<b>Mastered</b> All upgrades learned.';
  }
  function skillPrice(leader){
    const train=$('train-skill'),cost=costOf(active,leader.skills[active]||0);
    const budget=spendableGold(leader),owned=leader.slots.some(p=>p?.id===active);
    train.disabled=leader.keep<3||!cost||!owned||budget<cost;
    train.innerHTML=leader.keep<3?'Requires Keep III':!cost?'Max level':!owned?'Recruit first':
      train.disabled?'Need '+(cost-budget)+'g':'Upgrade <i class="coin"></i> '+cost;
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
    TECH.forEach((t,i)=>{
      const n=f[t.id],cost=COSTS[n],row=shop.children[i],button=row.querySelector('button');
      const label=t.stat+' +'+n*t.bonus+'%'+(cost?' → +'+(n+1)*t.bonus+'%':'');
      row.querySelector('small').textContent=label;
      for(const [k,pip] of Array.from(row.querySelectorAll('i')).entries())pip.classList.toggle('lit',k<n);
      button.setAttribute('aria-label',t.name+'. '+label+'. '+(cost?'Upgrade for '+cost+' gold.':'Max level.'));
    });
    techPrices(l);
    const j=selected()??l.slots.findIndex(Boolean),unit=l.slots[j];
    const id=unit?.id||TROOPS[l.faction][0].id,rank=unit?.rank||1;
    const stats=profile(id,rank,shownWave,unit&&pack(l.slots,j),f);
    $('forge-preview').innerHTML='<div>'+portrait(id)+'</div><div><b>'+CARDS[id].name+
      ' · Rank '+rank+'</b><small>'+stats.maxHp+' HP &nbsp; '+stats.damage+' ATK &nbsp; '+stats.attackSpeed.toFixed(2)+'s per hit</small></div>';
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
    if(shownWave===wave(s)&&shownGold===s.gold&&shownWood===l.lumber&&shownKeep===l.keep)return;
    const top=content.scrollTop;
    if(shownWave!==wave(s)||shownKeep!==l.keep)render();
    else{
      // A deposit only changes affordability. Leave the selected student
      // and preview intact while a player reads an upgrade.
      shownGold=s.gold;shownWood=l.lumber;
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
  $('skill-grid').onclick=e=>{
    const id=e.target.closest('[data-student]')?.dataset.student;
    if(id){active=id;switchTab(true);}
  };
  $('try-skill').onclick=()=>preview(active);
  $('train-skill').onclick=()=>{
    if(!order('skill',{id:active}))return;
    render();
    $('forge-note').textContent=SPECIALS[active].name+' trained for wave '+wave(match())+'.';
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

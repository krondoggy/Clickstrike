import { KEEP_COST, keepName, TROOPS, unlock } from './lineup.js';
import { portrait } from './cards.js';

const $=id=>document.getElementById(id);
const buildings=[
  {key:'armory',tier:2,name:'Armory',detail:'Improve damage, health and attack speed for your whole army.'},
  {key:'academy',tier:3,name:'Academy',detail:'Train each unit’s special up to three times.'},
];

export function initBase({show,order,match,openForge,workforce}){
  const panel=$('keep-panel'),buy=$('upgrade-keep');
  const leader=()=>match().muster.leaders[0];
  const site=key=>document.querySelector('[data-work="'+key+'"]');
  function renderKeep(reason){
    const {keep,gold,faction}=leader(),cost=KEEP_COST[keep];
    $('keep-title').textContent=keepName(keep);
    $('keep-gold').textContent=gold;
    $('keep-note').textContent=reason||'Upgrading your keep opens new buildings and recruits for your army. Your team still defends one castle.';
    $('keep-levels').innerHTML=buildings.map(({tier,name,key,detail})=>{
      const available=keep>=tier;
      const recruits=TROOPS[faction].filter(d=>unlock(d)===tier);
      return '<section class="'+(available?'built':tier===keep+1?'next':'')+'">'+
        '<header><strong>'+keepName(tier)+' · '+name+'</strong>'+
        (available?'<button data-open="'+key+'">Open</button>':'<span>'+KEEP_COST[tier-1]+'g</span>')+'</header>'+
        '<p>'+detail+'</p><div class="unlocks">'+recruits.map(d=>'<span>'+portrait(d.id)+d.name+'</span>').join('')+'</div></section>';
    }).join('');
    buy.disabled=!cost||gold<cost;
    buy.textContent=cost?'Upgrade to '+keepName(keep+1)+' · '+cost+'g'+(gold<cost?' · Need '+(cost-gold)+'g':''):'Keep fully upgraded';
    workforce?.refreshKeep();
  }
  function openKeep(reason){
    renderKeep(reason);
    show(panel);panel.scrollTop=0;
  }
  if(workforce)workforce.onChange=()=>renderKeep();
  buy.onclick=()=>{if(order('keep'))panel.close();};
  $('keep-levels').onclick=e=>{
    const key=e.target.dataset.open;
    if(key){panel.close();openForge(key);}
  };
  $('keep').onclick=site('hall').onclick=()=>openKeep();
  $('forge').onclick=()=>leader().keep<2?openKeep():openForge();
  for(const b of buildings)site(b.key).onclick=()=>leader().keep>=b.tier?openForge(b.key):
    openKeep('The '+b.name+' opens automatically at '+keepName(b.tier)+'.');
  let last='';
  function refresh(){
    const {keep,gold}=leader(),cost=KEEP_COST[keep],canBuy=gold>=cost;
    const key=keep+'-'+canBuy;
    if(last===key)return;
    last=key;
    $('keep').textContent=keepName(keep)+(cost?' ↑':'');
    $('keep').classList.toggle('ready',canBuy);
    $('keep').title=cost?'Upgrade to '+keepName(keep+1)+' for '+cost+' gold (K)':'Keep fully upgraded (K)';
    const hall=site('hall');
    hall.innerHTML='<span>'+keepName(keep)+'<small>'+(cost?'Upgrade · '+cost+'g':'Fully built')+'</small></span>';
    if(workforce)hall.querySelector('small').textContent='Hire peasants';
    hall.classList.toggle('ready',canBuy);
    for(const b of buildings){
      const active=keep>=b.tier,node=site(b.key);
      node.classList.toggle('unbuilt',!active);
      node.innerHTML='<span>'+b.name+'<small>'+(active?(b.tier===2?'Army upgrades':'Specials'):keepName(b.tier))+'</small></span>';
      node.title=active?b.detail:'Opens at '+keepName(b.tier);
    }
  }
  return {openKeep,refresh};
}

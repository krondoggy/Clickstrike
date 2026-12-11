import { Battlefield } from '../src/battlefield.js';
import { BattleAudio } from '../src/audio.js';
import { FACTIONS, UNITS, UNIT_MAP } from '../src/data.js';
import { getUnitStats } from '../src/unit-stats.js';
import { addDistrict, reserveGround } from './district.js';
import {
  SAVE_KEY, SIDES, BUILDINGS, BRANCHES, skirmish, resume, muster, building, linked,
  training, capacity, refund, breached, income, payday, escortIn,
} from './muster.js';

const $ = id => document.getElementById(id);
const all = selector => document.querySelectorAll(selector);
const paths = {
  castle:'M3 21V4h3v3h3V4h2v6h2V4h2v3h3V4h3v17h-7v-4a2 2 0 0 0-4 0v4z M6 11v2m12-2v2',
  menu:'M4 6h16M4 12h16M4 18h16', pause:'M7 5h3v14H7z M14 5h3v14h-3z', play:'M6 4l14 8-14 8z',
  focus:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8m3-11q6 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  battle:'M4 20l4-4m8-8 5-5-1 5-4 3M3 15l6 6M3 3l5 1 10 12-2 2L4 8z M15 21l6-6m-4 2 4 4M6 18l5-6',
  march:'M3 4l8 8-8 8m9-16 8 8-8 8',
};
const icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>';
all('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
const fmt = n => Math.ceil(n).toLocaleString('en-US');
const clock = t => [Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':');
const name = faction => FACTIONS.find(f => f.id === faction).name;
const role = unit => unit.id==='archer' ? 'Longbows punish light armor from behind your front line.' :
  unit.id==='spearman' ? 'Deals 55% more damage to cavalry. Hold the line against riders.' :
  unit.id==='headhunter' ? 'Poisons a target for 5 damage each second for 5 seconds. Another hit refreshes the effect.' :
  unit.abilityDescription;
const portraits = Object.fromEntries(FACTIONS.flatMap(f => UNITS.filter(u=>u.faction===f.id).map((u,i) =>
  [u.id, 'class="art '+u.faction+'" style="background-position:'+(i%3*50)+'% '+(Math.floor(i/3)*50)+'%"'])));
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
let sound = read(SAVE_KEY+'-sound') !== 'off';
const audio = new BattleAudio({sound, music:false, masterVolume:.6});
let game, field, district, faction = 'alliance', difficulty = 'normal', selected = 1, moving = false;
let inspected = null, panelKey = '', optionHint = '', messageTimer, lastSave = 0, lastHud = 0, previous = 0;
let activeDialog = false, finished = false, effects = new Set(), saveFailed = false;
const menuOpen = () => !$('menu').hidden;
const updateSound = () => all('.sound').forEach(b => {
  b.innerHTML = icon(sound?'sound':'mute'); b.title = sound?'Mute sound':'Enable sound';
  b.setAttribute('aria-label',b.title);
});
all('.sound').forEach(b=>b.onclick=()=>{
  sound = !sound; audio.enable(sound); updateSound(); audio.play('select');
  try { localStorage.setItem(SAVE_KEY+'-sound',sound?'on':'off'); } catch {}
});
updateSound();
document.addEventListener('pointerdown',()=>{ if (sound && !audio.unlocked) void audio.unlock(); });
function notify(message) {
  clearTimeout(messageTimer);
  $('message').textContent = message; $('message').hidden = false;
  messageTimer = setTimeout(()=>{ $('message').hidden = true; },2400);
}
function save() {
  if (!game) return;
  try {
    if (finished) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY,game.serialize());
    saveFailed = false;
  } catch {
    if (!saveFailed) notify('Storage unavailable. Keep this tab open to continue.');
    saveFailed = true;
  }
}
function show(dialog) {
  activeDialog = true; dialog.showModal(); audio.setActivity({paused:true});
}
all('dialog').forEach(d=>d.addEventListener('close',()=>{
  activeDialog = !!document.querySelector('dialog[open]'); previous = performance.now();
}));
function confirmAction(title, detail, label, callback) {
  const d = $('confirm');
  $('question').textContent = title; $('consequence').textContent = detail;
  $('accept').textContent = label; d.returnValue = '';
  d.onclose = () => { if (d.returnValue === 'yes') callback(); };
  show(d);
}
all('.help').forEach(b=>b.onclick=()=>show($('guide')));
$('credits-button').onclick=()=>show($('credits'));
if (!$('notices').textContent.trim()) $('notices').innerHTML = '<a href="../../../assets/audio/sfx/credits.html" target="_blank" rel="noopener">Sound credits</a>';
function preferences() {
  all('[data-faction]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.faction===faction));
  all('[data-level]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.level===difficulty));
}
all('[data-faction]').forEach(b=>b.onclick=()=>{faction=b.dataset.faction; preferences(); audio.play('select');});
all('[data-level]').forEach(b=>b.onclick=()=>{difficulty=b.dataset.level; preferences(); audio.play('select');});
function menu() {
  if (game && !finished) {
    if (game.state.status === 'playing' && !game.state.paused) game.togglePause();
    save();
    $('continue').hidden = false;
    $('continue').textContent = 'Continue · '+clock(game.state.time);
    faction = game.state.faction; difficulty = game.state.difficulty;
    preferences();
  } else $('continue').hidden = true;
  $('menu').hidden = false; $('arena').inert = true;
  audio.setActivity({paused:true});
}
function enter(match) {
  game = match; finished = false;
  $('menu').hidden = true; $('arena').inert = false;
  $('message').hidden = true; $('inspection').hidden = true; $('report').hidden = true;
  moving = false; inspected = null; effects.clear(); panelKey = ''; optionHint = '';
  const city = game.state.muster.player;
  selected = [1,0,4,2,3,5].find(i=>!city.plots[i]) ?? 1;
  if (!field) {
    field = new Battlefield($('field'),{
      reserveGround,
      onSelect(u) { inspected = u?.id || null; },
      onGround(x,z) { const slot = district.pick(x,z); if (slot >= 0) choose(slot); },
    });
    district = addDistrict(field);
  }
  field.selected = null;
  field.resetCamera();
  field.width = innerWidth < 650 ? 66 : 108;
  if (innerWidth < 650 && game.state.status === 'preparation') field.focus(-23,0);
  field.resize();
  for (const team of SIDES) {
    const f = game.state.muster[team].faction;
    $(team).innerHTML = `<i class="crest ${f}"></i><div><div class="row"><b>${name(f)}</b><span class="hp"></span></div>
      <div class="track"><i></i></div><small></small></div>`;
  }
  previous = performance.now(); lastSave = previous;
  updateHud(); field.render(game.state,0); save();
}
function fresh(seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
  audio.play('recruit');
  enter(skirmish({faction,difficulty,seed}));
}
$('new').onclick=()=>{
  if (game && !finished) confirmAction('Start over?', 'Your current skirmish will be replaced.', 'New skirmish',()=>fresh());
  else fresh();
};
$('continue').onclick=()=>{if(game.state.paused)game.togglePause();enter(game);};
$('home').onclick=menu;
$('rematch').onclick=()=>{
  $('result').close(); faction=game.state.faction;difficulty=game.state.difficulty;
  fresh(game.state.muster.seed);
};
$('back').onclick=()=>{$('result').close();menu();};
$('result').oncancel=e=>{e.preventDefault();$('back').click();};
$('pause').onclick=$('resume').onclick=()=>{
  if (game.togglePause().ok) {updateHud();save();}
};
$('speed').onclick=()=>{
  game.setSpeed(game.state.speed===3?1:game.state.speed+1); updateHud();
};
all('[data-camera]').forEach(b=>b.onclick=()=>{
  const mode = b.dataset.camera;
  if(mode==='center') {field.focus(0,0);field.width=108;}
  else field.width=Math.max(34,Math.min(138,field.width*(mode==='in'?.8:1.25)));
  field.resize();
});
function dispatch(type,params={}) {
  const result = game.command({type,...params});
  if (!result.ok) { notify(result.message); return; }
  if (type==='start') field.focus(0,0);
  if (type==='build') {
    const sites=game.state.muster.player.plots;
    selected = [1,0,4,2,3,5].find(i=>!sites[i]) ?? selected;
  }
  moving = false; panelKey = ''; optionHint = '';
  audio.play(({start:'wave',march:'wave',upgrade:'upgrade',build:'recruit',watch:'spell'})[type] || 'select');
  updateHud(); save();
  if(type!=='build' || game.state.status!=='preparation')notify(result.message);
}
function choose(slot) {
  if (moving) {
    const from=selected;selected=slot;
    dispatch('move',{slot:from,to:slot});
  } else {
    selected = slot; optionHint = ''; updateHud(); audio.play('select');
  }
}
$('march').onclick=()=>dispatch(game.state.status==='preparation'?'start':'march');
$('watch').onclick=()=>dispatch('watch');
document.addEventListener('keydown',e=>{
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || menuOpen() || activeDialog || finished) return;
  if (e.code==='Escape') {moving=false;inspected=null;updateHud();return;}
  if (e.code==='KeyM') $('march').click();
  if (e.code==='Space') {e.preventDefault();$('pause').click();}
  if (/^Digit[1-6]$/.test(e.code)) choose(Number(e.code.slice(-1))-1);
});
for (let i=0;i<6;i++) {
  const button = document.createElement('button');
  button.onclick=()=>choose(i); button.dataset.slot=i; $('plots').append(button);
}
$('options').onclick = e=>{
  const b=e.target.closest('button'); if(!b) return;
  const slot=selected;
  if(b.dataset.build) dispatch('build',{slot,kind:b.dataset.build});
  else if(b.dataset.upgrade) dispatch('upgrade',{slot,kind:b.dataset.upgrade});
  else if(b.id==='move') {moving=!moving; updateHud();}
  else if(b.id==='sell') {
    const p=game.state.muster.player.plots[slot];
    if(game.state.status==='preparation') dispatch('sell',{slot});
    else confirmAction('Salvage building?', 'You recover '+refund(game.state,p)+' gold. This building and its '+p.ready+' ready troops will be removed.', 'Salvage',()=>dispatch('sell',{slot}));
  }
};
for (const event of ['pointerover','focusin']) $('options').addEventListener(event,e=>{
  const b=e.target.closest('[data-build]');if (!b) return;
  const def=building(b.dataset.build,game.state.faction);
  optionHint = def.unit.name+' · '+(def.front?'Frontline':'Backline')+' · '+role(def.unit);
  $('explain').textContent=optionHint;
});
for (const event of ['pointerleave','focusout']) $('options').addEventListener(event,()=>{optionHint='';});
function updatePlots(city) {
  city.plots.forEach((p,i)=>{
    const b=$('plots').children[i];
    b.className='plot'+(p?'':' empty')+(i===selected?' chosen':'');
    b.setAttribute('aria-pressed',i===selected);
    let html = '<kbd>'+(i+1)+'</kbd>+';
    let hint = 'Empty';
    if (p) {
      const def=building(p.type,city.faction), t=training(city,i), bonus=linked(city,i);
      const label = t.full?'Full':p.refit?'Refit '+Math.ceil(p.refit/10)+'s':Math.ceil(t.seconds)+'s';
      html=`<i ${portraits[def.unit.id]}></i><b>${def.name}</b><small>${p.ready}/${capacity(i)} · ${label}</small>
        <em>${bonus?'+15% ':''}${p.branch?BRANCHES[p.branch].name:''}</em>
        <span class="progress" style="width:${t.full?100:Math.floor(100*p.work/t.total)}%"></span>`;
      hint=def.name+' · '+p.ready+' ready · '+label;
    }
    if (b.lastHTML!==html) {b.innerHTML=html;b.lastHTML=html;}
    b.title='Plot '+(i+1)+' · '+hint;
    b.setAttribute('aria-label',b.title);
  });
  district.sync(city,selected);
}
function catalogue(s,city,prep) {
  const p=city.plots[selected];
  const key=[selected,prep,s.faction,moving,...city.plots.map(v=>v && v.type+v.branch)].join('/');
  const title=['Rear · +1 reserve','Center · 3 neighbors','Gate · +25% tower damage'][selected%3];
  if (key!==panelKey) {
    panelKey=key;optionHint='';
    $('plot-bonus').textContent=title;
    $('options').className=p?'details':'';
    if (!p) {
      $('catalogue-title').textContent='Build · Plot '+(selected+1);
      $('options').innerHTML=Object.keys(BUILDINGS).map(kind=>{
        const d=building(kind,s.faction), link=linked(city,selected,kind);
        return `<button class="card" data-build="${kind}" aria-label="Build ${d.name} for ${d.cost} gold">
          <div ${portraits[d.unit.id]}><span>${Math.ceil(d.seconds/(link?1.15:1))}s</span>${link?'<em>+15%</em>':''}</div>
          <b>${d.name}</b><span class="cost"><i class="coin"></i>${d.cost}</span></button>`;
      }).join('');
    } else {
      const def=building(p.type,s.faction);
      $('catalogue-title').textContent=def.name+' · '+(selected+1);
      const upgrades=Object.entries(BRANCHES).map(([id,v])=>`<button data-upgrade="${id}">${v.name} · ${v.cost}g<small>${v.effect}</small></button>`).join('');
      $('options').innerHTML=`<div class="feature"><b>${def.unit.name}</b><p>${role(def.unit)}</p></div>
        <div class="actions">${prep?'<button id="move">'+(moving?'Cancel move':'Move / swap')+'</button>':p.branch?'':upgrades}
        <button id="sell">Salvage · +${refund(s,p)}g</button></div>`;
    }
  }
  if (!p) {
    all('[data-build]').forEach(b=>b.classList.toggle('poor',s.gold<building(b.dataset.build,s.faction).cost));
    $('explain').textContent=optionHint || 'Pair frontline and backline buildings side by side or vertically for 15% faster training.';
  } else {
    const t=training(city,selected);
    all('[data-upgrade]').forEach(b=>b.disabled=!!p.ready||s.gold<BRANCHES[b.dataset.upgrade].cost);
    $('explain').textContent=moving?'Choose another plot to move or swap.':
      (linked(city,selected)?'Linked +15% · ':'')+
      (prep?'Rearrange or salvage for a full refund before battle.':p.refit?'Refitting · '+Math.ceil(p.refit/10)+'s more':
      p.branch?BRANCHES[p.branch].effect+' · '+(t.full?'Full':Math.ceil(t.seconds)+'s to next troop'):
      p.ready?'March your reserves before upgrading.':'Refit pauses training for '+(t.total/1000)+'s. Choose one upgrade.');
  }
}
function updateGate(s,city,prep) {
  const {troops,count,escort,screen,fire}=muster(city);
  $('ready').textContent=count;
  const waits=city.plots.flatMap((p,i)=>p?[training(city,i).seconds]:[]).filter(v=>v!==null);
  const groups=new Map();
  for(const t of troops)groups.set(t.unit,(groups.get(t.unit)||0)+1);
  const html=Array.from(groups,([unit,n])=>`<span title="${unit.name}" ${portraits[unit.id]}><b>${n}</b></span>`).join('') ||
    (prep?'Training begins at launch':waits.length?'Next troop in '+Math.ceil(Math.min(...waits))+'s':'Build to train troops');
  if ($('reserves').lastHTML!==html) { $('reserves').innerHTML=html;$('reserves').lastHTML=html; }
  $('escort').classList.toggle('lit',escort);
  const eta = escortIn(city);
  $('escort').textContent=escort?'Escort ready · +100 frontline shield':
    prep?'Escort needs 4 troops with frontline and ranged or siege.':
    eta!==null?'Escort in '+Math.ceil(eta)+'s · '+count+' ready':
    !screen&&!city.plots.some(p=>p&&BUILDINGS[p.type].front)?'Add a frontline building for Escort.':
    !fire?'Add a Range or siege building for Escort.':'Train four troops for Escort.';
  const wait=Math.ceil((city.gateAt-s.muster.tick)/10);
  $('march').disabled=prep?!city.plots.some(Boolean):(!count||wait>0||s.paused||finished);
  const text=prep?'Begin battle':wait>0?'Gate opens in '+wait+'s':count?'March · '+count:'March';
  if ($('march').textContent!==text) $('march').innerHTML=icon(prep?'battle':'march')+text;
  $('watch').disabled=city.watchAt!==null || !breached(s,'player') || s.paused || finished;
  $('watch').textContent=city.watchAt===null?'Call the Watch':'Watch used';
}
function updateHud() {
  const s=game.state,m=s.muster,city=m.player,prep=s.status==='preparation';
  $('clock').textContent=clock(s.time);$('speed').textContent=s.speed+'×';
  $('break').hidden=!s.paused;
  $('pause').disabled=prep || finished;
  if ($('pause').dataset.paused !== String(s.paused)) {
    $('pause').dataset.paused = s.paused;
    $('pause').innerHTML=icon(s.paused?'play':'pause');
  }
  $('pause').setAttribute('aria-label',s.paused?'Resume':'Pause');
  $('pause').title=s.paused?'Resume (Space)':'Pause (Space)';
  $('gold').textContent=s.gold;
  $('pay').textContent='+'+income(s,'player')+' in '+Math.ceil(payday(s))+'s';
  $('brief').hidden=!prep;
  $('brief').querySelector('b').textContent=city.plots.some(Boolean)?'Ready to deploy':'Prepare your stronghold';
  $('brief').querySelector('span').textContent=city.plots.some(Boolean)?
    (s.gold>=100?'Add another building or begin battle.':'Begin battle to train troops. March when your reserves are ready.'):'Choose a plot below, then build a Barracks or Range.';
  for (const team of SIDES) {
    const side=$(team), c=m[team];
    const castle=s.structures.find(b=>b.kind==='castle'&&b.team===team);
    side.querySelector('.hp').textContent=fmt(castle.hp);
    side.querySelector('.track i').style.width=(100*castle.hp/castle.maxHp)+'%';
    const towers=s.structures.filter(b=>b.team===team&&b.kind==='tower').map(b=>
      '<i title="Tower · '+fmt(b.hp)+' HP" style="--hp:'+100*b.hp/b.maxHp+'%"></i>').join('');
    const living=s.units.filter(u=>u.team===team).length;
    const info=towers+' '+living+' on field <span>· '+(team==='player'?s.stats.kills+' defeated':muster(c).count+' in reserve'+(c.watchAt!==null?' · Watch spent':''))+'</span>';
    const summary=side.querySelector('small');
    if (summary.lastHTML!==info) {summary.innerHTML=info;summary.lastHTML=info;}
  }
  $('owner').textContent=prep?'King’s Crossing':s.time>=720?'Sudden death':s.control>.7?'Bridge held · +5g':s.control<-.7?'Enemy holds · +5g':'Bridge contested';
  $('influence').style.cssText='background:'+(s.control>0?'#6acbfa':'#f48265')+';left:'+(50+Math.min(s.control,0)*50)+'%;width:'+Math.abs(s.control)*50+'%';
  const last=m.enemy.last;
  $('report').hidden=!last || m.tick-last.tick>85;
  if (!$('report').hidden) {
    const counts=new Map();
    for (const id of last.units) counts.set(id,(counts.get(id)||0)+1);
    $('report').innerHTML='<b>Enemy march'+(last.escort?' · Escort':'')+'</b><br>'+Array.from(counts,([id,n])=>n+' '+UNIT_MAP[id].name).join(' · ');
  }
  const live=s.units.find(u=>u.id===inspected);
  $('inspection').hidden=!live;
  if(live){
    const stats=getUnitStats(s,live.unitId,{team:live.team,live});
    $('inspection').innerHTML='<b>'+UNIT_MAP[live.unitId].name+'</b><br>'+fmt(live.hp)+' / '+fmt(live.maxHp)+' HP · '+Math.round(stats.damage)+' ATK'+(live.shield?' · '+fmt(live.shield)+' shield':'')+'<br>'+(live.unitId==='archer'?'Ranged support':UNIT_MAP[live.unitId].ability);
  }
  updatePlots(city);catalogue(s,city,prep);updateGate(s,city,prep);
}
function conclude() {
  finished=true;save();
  const s=game.state, victory=s.status==='victory';
  $('outcome').textContent=victory?'Victory':'Defeat';
  $('reason').textContent=(victory?'You broke the enemy castle':'Your castle fell')+' at '+clock(s.time)+'.';
  $('numbers').innerHTML=[['Marches',s.muster.player.marches],['Escorts',s.muster.player.escorts],['Defeated',s.stats.kills]].map(([k,n])=>'<span><b>'+n+'</b>'+k+'</span>').join('');
  audio.play(s.status);show($('result'));
}
function sounds(s) {
  for(const event of game.drainAudioEvents()) audio.play(event.kind,{...event,pan:event.x/50});
  const seen=new Set();
  for(const fx of s.effects) {
    seen.add(fx.id);
    if(effects.has(fx.id)||fx.phase==='windup')continue;
    const kind=fx.phase==='release'?(fx.semanticKind==='siege'?'siege':'arrow'):
      fx.semanticKind==='melee'?'hit':fx.semanticKind==='arrow'?'arrowHit':fx.semanticKind==='siege'?'impact':null;
    if(kind)audio.play(kind,{...fx,pan:fx.x/50});
  }
  effects=seen;
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt=Math.max(0,Math.min(.25,(now-previous)/1000));previous=now;
  if (menuOpen()||activeDialog||document.hidden||finished||!game)return;
  const s=game.state;
  audio.setActivity({paused:s.paused,hidden:false,ended:false});
  game.update(dt*s.speed);
  if (now-lastHud>=100) { updateHud();lastHud=now; }
  field.render(s,s.paused?0:dt*s.speed);
  sounds(s);
  if (s.status==='victory'||s.status==='defeat') {updateHud();conclude();}
  else if (now-lastSave>5000 && s.status==='playing' && !s.paused) {save();lastSave=now;}
}
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && game && !menuOpen()) {
    if (game.state.status==='playing'&&!game.state.paused) game.togglePause();
    save();updateHud();
  }
  audio.setActivity({hidden:document.hidden});previous=performance.now();
});
window.addEventListener('pagehide',save);
const saved=read(SAVE_KEY);
if (saved) {
  try {game=resume(saved);}
  catch { $('tip').textContent='The saved skirmish could not be loaded. Start a new one.'; }
}
menu(); requestAnimationFrame(frame);
window.castleStrike={get game(){return game;},get battlefield(){return field;},get state(){return game?.state;},get audio(){return audio;}};

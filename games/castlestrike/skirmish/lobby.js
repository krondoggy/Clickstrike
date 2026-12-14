import { ARMIES, FACTION, TROOPS } from './armies.js';
import { portrait } from './cards.js';
import { request, liveMatch } from './online.js';

const $=id=>document.getElementById(id);
const format=n=>n+'v'+n;
const icon=faction=>portrait(TROOPS[faction].find(u=>u.hero).id);
const standing=(stats)=>stats.wins+' W · '+stats.losses+' L';
const onlineKey='frontier-ranked-battle';
function remember(id){
  try{
    if(id)sessionStorage.setItem(onlineKey,id);
    else sessionStorage.removeItem(onlineKey);
  }catch{}
}
function player(p,n){
  const stats=p.stats[n];
  // Commander names are restricted to letters, digits and underscores
  // server-side. Escape in case the storage format changes.
  const name=p.name.replace(/[^a-zA-Z0-9_]/g,'');
  return icon(p.avatar)+'<div class="handle"><b>'+name+'</b><small>'+standing(stats)+'</small></div>'+
    '<strong>'+stats.rating+' <small>Elo</small></strong>';
}
function render(id,html){
  const el=$(id);
  if(el.lastHTML===html)return;
  // Preserve focus and touch targets when nothing has changed between polls.
  el.innerHTML=html;
  el.lastHTML=html;
}
function issue(e){
  return e.status?e.message:'Could not reach the arena. Check your connection.';
}

export function initOnline({show,briefing,options,start,fault}){
  const lobby=$('lobby'),status=$('lobby-status'),brief=$('briefing');
  let size,avatar,panel,data,timer,busy=false,sequence=0,unreachable=false;
  $('online').hidden=false;
  $('ranked-faction').innerHTML=FACTION.map(f=>'<option value="'+f+'">'+ARMIES[f].name+'</option>').join('');
  $('avatars').innerHTML=FACTION.map(f=>'<button type="button" data-avatar="'+f+'" aria-label="'+
    TROOPS[f].find(u=>u.hero).name+'">'+icon(f)+'</button>').join('');
  function chooseAvatar(f){
    avatar=f;
    for(const b of $('avatars').children)b.setAttribute('aria-pressed',b.dataset.avatar===f);
  }
  for(const b of $('avatars').children)b.onclick=()=>chooseAvatar(b.dataset.avatar);

  function refresh(){
    const {me,boards,challenges,online}=data;
    const signup=!me&&panel==='rivals';
    $('signup').hidden=!signup;
    $('ranked').hidden=signup;
    $('ladder').hidden=panel!=='ladder';
    $('rivals').hidden=panel!=='rivals';
    const incoming=challenges.filter(c=>c.to===me?.name).length;
    for(const b of lobby.querySelectorAll('[data-panel]')){
      b.setAttribute('aria-pressed',panel===b.dataset.panel);
      if(b.dataset.panel==='rivals')b.textContent='Challenges'+(incoming?' ('+incoming+')':'');
    }
    if(signup)return;
    for(const b of $('formats').children)b.setAttribute('aria-pressed',Number(b.dataset.format)===size);
    const board=boards[size];
    const rank=board.findIndex(p=>p.name===me?.name);
    $('identity').hidden=!me;
    if(me){
      const played=me.stats[size].wins+me.stats[size].losses;
      render('identity',player(me,size)+'<span>'+(rank>=0?'#'+(rank+1):played?'100+':'Unranked')+'</span>');
    }
    render('standings',board.map((p,i)=>'<div class="commander"><span>#'+(i+1)+'</span>'+player(p,size)+'</div>').join('')||
      '<p>No '+format(size)+' battles yet.</p>');
    if(panel!=='rivals')return;
    $('team-rule').textContent=size===1?'Two human captains':'Each captain has '+(size-1)+' AI '+(size===2?'ally':'allies');
    const sent=challenges.some(c=>c.from===me.name);
    $('challenge-form').hidden=sent;
    render('invites',challenges.map(c=>{
      const out=c.from===me.name;
      return '<div class="commander invite"><b>'+format(c.teamSize)+' · '+(out?'Waiting for '+c.to:c.from)+'</b>'+
        (out?'':'<button data-accept="'+c.id+'">Accept</button>')+
        '<button data-decline="'+c.id+'">'+(out?'Cancel':'Decline')+'</button></div>';
    }).join(''));
    render('presence',online.map(p=>'<div class="commander">'+player(p,size)+
      (sent?'':'<button data-challenge="'+p.name+'">Challenge</button>')+'</div>').join('')||
      '<p>No other commanders here yet. Have a friend open Online play on the same server.</p>');
  }
  for(const b of $('formats').children)b.onclick=()=>{size=Number(b.dataset.format);refresh();};
  for(const b of lobby.querySelectorAll('[data-panel]'))b.onclick=()=>{panel=b.dataset.panel;refresh();};

  async function update(action='lobby',payload={}){
    const poll=action==='lobby';
    if(busy||!lobby.open)return;
    busy=!poll;
    const current=++sequence;
    clearTimeout(timer);
    if(!poll)status.textContent='';
    try{
      const result=await request(action,payload);
      if(current!==sequence||!lobby.open)return;
      if(result.match){
        data=null;
        $('lobby-content').hidden=true;
        status.textContent='Joining battle…';
        negotiate(result.match.id,result.me.name,current);
        return;
      }
      if(!poll||unreachable||!data)status.textContent='';
      else if(data.challenges.some(c=>c.from===data.me?.name)&&!result.challenges.some(c=>c.from===result.me?.name)){
        status.textContent='Challenge declined or expired.';
      }
      unreachable=false;
      remember(null);
      data=result;
      $('retry').hidden=true;
      $('lobby-content').hidden=false;
      refresh();
    }catch(e){
      if(current!==sequence||!lobby.open)return;
      unreachable=!e.status||e.status>=500;
      status.textContent=issue(e);
      $('retry').hidden=!!data;
    }finally{
      if(current===sequence){
        busy=false;
        if(lobby.open&&data)timer=setTimeout(()=>update(),2500);
      }
    }
  }

  function openLobby(message=''){
    const settings=options();
    size=settings.size;
    panel='rivals';
    $('ranked-faction').value=settings.faction;
    chooseAvatar(settings.faction);
    busy=false;
    data=null;
    $('lobby-content').hidden=$('retry').hidden=true;
    status.textContent='Connecting…';
    show(lobby);
    update().then(()=>{if(message&&lobby.open&&data)status.textContent=message;});
  }
  $('online').onclick=()=>openLobby();
  $('retry').onclick=()=>update();
  lobby.querySelector('.close').onclick=()=>lobby.close();
  lobby.onclose=()=>{if(!lobby.open){clearTimeout(timer);sequence++;}};
  $('signup').onsubmit=e=>{
    e.preventDefault();
    void update('signup',{name:$('username').value,avatar});
  };
  const challenge=name=>update('challenge',{name,teamSize:size,faction:$('ranked-faction').value});
  $('challenge-form').onsubmit=e=>{e.preventDefault();void challenge($('rival-name').value);};
  $('rivals').onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const {accept,decline,challenge:name}=button.dataset;
    if(name)void challenge(name);
    if(accept)void update('accept',{id:accept,faction:$('ranked-faction').value});
    if(decline)void update('decline',{id:decline});
  };

  // A challenge reserves two seats. The server starts the clock only
  // when both players have finished the briefing, even after a reload.
  function negotiate(id,username,session){
    remember(id);
    let waiting=false,action='sync',inFlight=false,poll;
    function choose(next){
      action=next;
      $('begin').disabled=true;
      $('brief-back').disabled=next==='cancel';
      void check();
    }
    async function check(){
      if(inFlight)return;
      clearTimeout(poll);
      inFlight=true;
      const current=action;
      action='sync';
      let reply;
      try{reply=await request(current,{id});}
      catch(e){
        if(!waiting&&(!lobby.open||session!==sequence))return;
        if(waiting)brief.close();
        if(!lobby.open)show(lobby);
        status.textContent=issue(e);
        $('retry').hidden=false;
        return;
      }finally{inFlight=false;}
      if(!waiting){
        if(!lobby.open||session!==sequence)return;
        lobby.close();
      }
      const {seat,opponent,phase,ready}=reply;
      if(phase==='waiting'){
        if(!waiting){
          briefing({format:reply.teamSize,army:seat===3?reply.opponentFaction:reply.faction,opponent,
            begin:()=>choose('ready'),cancel:()=>choose('cancel')});
          waiting=true;
        }
        if(ready){
          $('begin').disabled=true;
          $('brief-status').textContent='Waiting for '+opponent+' to get ready…';
        }
        poll=setTimeout(check,action==='sync'?700:0);
        return;
      }
      if(waiting)brief.close();
      if(phase!=='playing'){
        remember(null);
        openLobby(reply.reason);
        return;
      }
      const match=liveMatch(reply,{fault,connection:lost=>{$('connection').hidden=!lost;},done:()=>remember(null)});
      start(match,username);
    }
    void check();
  }

  // No presence polling for solo players. Only reconnect automatically
  // when this tab previously joined a battle.
  try{
    if(location.hash==='#online'||(!/^#(invite|join)/.test(location.hash)&&sessionStorage.getItem(onlineKey)))queueMicrotask(()=>openLobby());
  }catch{}
}

import { ARMIES, FACTION, TROOPS } from './armies.js';
import { portrait } from './cards.js';
import { newInvite, readInvite, connectFriend } from './friends.js';
import { liveMatch } from './online.js';

const $=id=>document.getElementById(id);
const profileKey='frontier-friend-profile';
const hero=f=>TROOPS[f].find(unit=>unit.hero);

// identity, when the arena is reachable, supplies the player's commander so
// friend battles reuse its name and avatar. Without it (an offline copy),
// the dialog asks for a name and avatar of its own.
export function initFriends({show,briefing,options,start,fault,identity}){
  const dialog=$('friendly'), form=$('friend-form'), status=$('friend-status');
  const avatars=$('friend-avatars'), formats=$('friend-formats'), link=$('friend-link');
  let guestUrl, teamSize, avatar, active;

  $('friend-faction').innerHTML=FACTION.map(f=>'<option value="'+f+'">'+ARMIES[f].name+'</option>').join('');
  avatars.innerHTML=FACTION.map(f=>'<button type="button" data-avatar="'+f+'" aria-label="'+
    hero(f).name+'" title="'+hero(f).name+'">'+portrait(hero(f).id)+'</button>').join('');
  function pickAvatar(f){
    avatar=f;
    for(const b of avatars.children)b.setAttribute('aria-pressed',b.dataset.avatar===f);
  }
  function pickSize(n){
    teamSize=n;
    for(const b of formats.children)b.setAttribute('aria-pressed',Number(b.dataset.format)===n);
    $('friend-mode').textContent='Unranked · '+n+'v'+n;
    $('friend-rule').textContent=n===1?'Just you and your friend.':'Each of you leads a team with '+(n===2?'one AI ally.':'two AI allies.');
  }
  for(const b of avatars.children)b.onclick=()=>pickAvatar(b.dataset.avatar);
  for(const b of formats.children)b.onclick=()=>pickSize(Number(b.dataset.format));

  function clearInvite(){
    if(guestUrl||location.hash==='#invite')history.replaceState(history.state,'',location.pathname+location.search);
    guestUrl=null;
    link.value='';
  }
  function disconnect(){
    const previous=active;
    active=null;
    previous?.channel?.close();
    if(previous?.briefing)$('briefing').close();
  }
  function configure(message=''){
    disconnect();
    link.value='';
    $('friend-wait').hidden=true;
    form.hidden=false;
    $('friend-title').textContent=guestUrl?'Join a challenge':'Invite a friend';
    $('friend-submit').textContent=guestUrl?'Join battle':'Create invite link';
    formats.hidden=!!guestUrl;
    status.textContent=message;
    if(!dialog.open)show(dialog);
  }
  async function open(invite){
    if(identity){
      await identity.ready;
      if(!identity.commander){
        identity.need(()=>open(invite),invite?'Create your commander first, then join your friend.':'Create your commander first, then invite a friend.');
        return;
      }
    }
    guestUrl=invite?location.href:null;
    const {faction}=options();
    const me=identity?.commander;
    // A commander needs no name, faction or avatar here: the faction is
    // the one chosen on the menu.
    form.querySelector('.friend-profile').hidden=avatars.parentElement.hidden=!!me;
    $('friend-name').required=!me;
    $('friend-as').hidden=!me;
    if(me){
      $('friend-as').innerHTML=portrait(hero(FACTION.includes(me.avatar)?me.avatar:faction).id)+
        '<span><small>Playing as</small><b>'+me.name.replace(/[^a-zA-Z0-9_]/g,'')+'</b> · '+ARMIES[faction].name+'</span>';
    }
    let saved;
    try{saved=JSON.parse(localStorage.getItem(profileKey));}catch{}
    $('friend-name').value=saved?.name||'';
    $('friend-faction').value=faction;
    pickAvatar(me?me.avatar:FACTION.includes(saved?.avatar)?saved.avatar:faction);
    pickSize(invite?.teamSize||1);
    configure();
  }
  function dismiss(){
    disconnect();
    clearInvite();
    dialog.close();
  }
  dialog.querySelector('.close').onclick=dismiss;
  dialog.oncancel=e=>{e.preventDefault();dismiss();};
  $('friend-cancel').onclick=()=>configure();
  link.onclick=()=>link.select();
  $('friend-copy').onclick=async()=>{
    const session=active;
    try{
      await navigator.clipboard.writeText(link.value);
      if(session===active)$('friend-copy').textContent='Link copied';
    }catch{
      if(session!==active)return;
      link.focus();
      link.select();
      $('friend-copy').textContent='Copy selected link manually';
    }
  };

  form.onsubmit=e=>{
    e.preventDefault();
    if(active)return;
    const me=identity?.commander, host=!guestUrl;
    const name=me?me.name:$('friend-name').value, faction=me?options().faction:$('friend-faction').value;
    const session=active={};
    if(!me)try{localStorage.setItem(profileKey,JSON.stringify({name,avatar}));}catch{}
    try{
      const url=guestUrl||newInvite(teamSize);
      form.hidden=true;
      $('friend-wait').hidden=false;
      $('friend-share').hidden=!host;
      $('friend-title').textContent=host?'Your challenge':'Joining battle';
      status.textContent='Connecting…';
      if(host){
        link.value=url;
        $('friend-copy').textContent='Copy link';
        $('friend-copy').focus();
      }
      session.channel=connectFriend({url,host,name,faction,avatar,
        onStatus(message){if(active===session)status.textContent=message;},
        onError(message){if(active===session)configure(message);},
        onOpponent(opponent){
          if(active!==session||session.briefing)return;
          session.briefing=true;
          dialog.close();
          briefing({army:faction,format:teamSize,opponent:opponent.name,
            begin(){
              $('begin').disabled=true;
              $('brief-status').textContent='Waiting for '+opponent.name+' to get ready.';
              session.channel.ready();
            },
            cancel:()=>configure(),
          });
          if(FACTION.includes(opponent.avatar)){
            $('brief-format').insertAdjacentHTML('beforeend',portrait(hero(opponent.avatar).id));
          }
        },
        onStart(initial,send){
          if(active!==session)return;
          // The running battle owns the channel from this point forward.
          active=null;
          clearInvite();
          $('briefing').close();
          const match=liveMatch(initial,{send,fault,connection:lost=>{$('connection').hidden=!lost;},
            done:()=>session.channel.close()});
          start(match,name);
        },
      });
    }catch{
      configure('Could not open this challenge. Check your connection and try again.');
    }
  };
  $('invite').hidden=false;
  $('invite').onclick=()=>open();
  function followInvite(){
    if($('menu').hidden||document.querySelector('dialog[open]'))return;
    const invite=readInvite(location.href);
    if(invite||location.hash==='#invite')open(invite);
  }
  // Pasting a challenge into the menu tab only changes the URL fragment.
  window.addEventListener('hashchange',followInvite);
  queueMicrotask(followInvite);
}

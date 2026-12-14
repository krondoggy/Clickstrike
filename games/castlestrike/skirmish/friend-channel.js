import { openRelay } from './friend-relay.js';

const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
export const randomId=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const hash=async text=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))));

let loading;
function peerClient(){
  if(window.Peer)return Promise.resolve(window.Peer);
  const src=document.documentElement.dataset.peer;
  if(!src)return Promise.reject(Error('No signaling client.'));
  if(!loading)loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src;
    script.onload=()=>resolve(window.Peer);
    script.onerror=()=>{loading=null;reject(Error('Signaling unavailable.'));};
    document.head.append(script);
  });
  return loading;
}

// Only an opaque room ID goes to the signaling service. Authenticate the
// two ends inside the data channel before revealing either player profile.
export function openChannel({token,teamSize,host,onStatus,onConnect,onData,onClose}){
  const local=randomId(12);
  let peer,direct,relay,selected,remote,closed=false,relayOpen=false;
  let proof,expected,guestHello,timeout,fallback;
  const channel={send,close,relayed:false};
  const waiting='Waiting for your friend. Keep this tab open.';
  function close(){
    if(closed)return;
    closed=true;
    clearInterval(guestHello);
    clearTimeout(timeout);
    clearTimeout(fallback);
    peer?.destroy();
    relay?.close();
  }
  function fail(){
    if(closed)return;
    close();
    onClose();
  }
  function write(link,data){
    if(closed||!link)return;
    try{link.send({from:local,to:remote,...data});}
    catch{fail();}
  }
  function send(body){write(selected,{body});}
  function knock(){
    if(host||selected||closed)return;
    if(direct?.open)write(direct,{proof});
    if(relayOpen)write(relay,{proof});
  }
  function receive(link,message){
    if(closed||!message||typeof message.from!=='string'||message.from.length!==24)return;
    if(message.to&&message.to!==local)return;
    if(selected&&(selected!==link||remote!==message.from))return;
    if(message.proof===expected){
      const first=!selected;
      if(first){
        remote=message.from;
        selected=link;
        channel.relayed=link===relay;
        clearInterval(guestHello);
        clearTimeout(timeout);
        clearTimeout(fallback);
        if(channel.relayed)peer?.destroy();
        else relay?.close();
      }
      if(host)write(link,{proof});
      if(first)onConnect();
    }else if(selected&&message.to===local&&message.body)onData(message.body);
  }
  function startRelay(){
    if(closed||selected||relay)return;
    if(!host)onStatus('Trying an encrypted relay…');
    relay=openRelay({token,host,
      onOpen(){
        relayOpen=true;
        if(host)onStatus(waiting);
        else knock();
      },
      onData:message=>receive(relay,message),
      onClose(){
        relayOpen=false;
        relayFailed=true;
        if(selected===relay||(!selected&&!peer))fail();
      },
    });
  }
  function dropPeer(){
    if(closed||(relay&&selected===relay))return;
    if(selected)return fail();
    const old=peer;
    peer=direct=null;
    old?.destroy();
    if(relay&&!relayOpen&&relayFailed)return fail();
    startRelay();
  }
  let relayFailed=false;
  function attach(link){
    if(selected||closed||direct){link.close();return;}
    direct=link;
    link.on('data',data=>receive(link,data));
    link.on('open',knock);
    link.on('error',dropPeer);
    link.on('close',dropPeer);
    if(link.open)knock();
  }
  async function start(){
    const id='frontier-1-'+teamSize+'-'+token;
    const [room,west,east]=await Promise.all([hash(id),hash('west-'+id),hash('east-'+id)]);
    if(closed)return;
    proof=host?west:east;
    expected=host?east:west;
    // The host listens on both routes while waiting. Guests prefer a
    // direct connection and fall back if their network blocks WebRTC.
    fallback=setTimeout(startRelay,host?3000:6500);
    if(!host){
      timeout=setTimeout(fail,26000);
      guestHello=setInterval(knock,1100);
    }
    try{
      const Peer=await peerClient();
      if(closed||selected)return;
      peer=new Peer('cs-'+(host?room:local),{secure:true});
      peer.on('open',()=>{
        if(closed||selected)return;
        if(host)onStatus(waiting);
        else attach(peer.connect('cs-'+room,{reliable:true,serialization:'json'}));
      });
      peer.on('connection',link=>host?attach(link):link.close());
      peer.on('error',()=>{if(!direct?.open)dropPeer();});
      peer.on('disconnected',()=>{if(!direct?.open)dropPeer();});
    }catch{dropPeer();}
  }
  start().catch(fail);
  return channel;
}

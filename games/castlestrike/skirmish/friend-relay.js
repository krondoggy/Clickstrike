// Low-volume fallback for two friends who cannot connect directly. This is
// a public broker. Only send sealed messages, never retain them, and use a
// clean session so there is nothing queued for the next visitor.
const endpoint='wss://test.mosquitto.org:8081/mqtt';
const encoder=new TextEncoder(),decoder=new TextDecoder();
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const limit=65536;

// MQTT 3.1.1, one QoS 0 subscription and one outbound topic.
function join(...parts){
  const buffer=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let offset=0;
  for(const part of parts){buffer.set(part,offset);offset+=part.length;}
  return buffer;
}
function field(text){
  const bytes=encoder.encode(text);
  return join([bytes.length>>8,bytes.length&255],bytes);
}
function packet(header,...parts){
  const body=join(...parts),prefix=[header];
  let size=body.length;
  if(size>limit)throw Error('Relay packet too large.');
  do{
    const digit=size%128;
    size=Math.floor(size/128);
    prefix.push(digit+(size?128:0));
  }while(size);
  return join(prefix,body);
}

// WebSocket frame boundaries need not match MQTT packet boundaries.
function reader(receive){
  let rest=new Uint8Array();
  return data=>{
    rest=join(rest,new Uint8Array(data));
    while(rest.length>=2){
      let pos=1,size=0,scale=1;
      for(;;){
        if(pos===rest.length)return;
        const digit=rest[pos++];
        size+=(digit&127)*scale;
        if(size>limit||pos>4)throw Error('Invalid relay packet.');
        if(digit<128)break;
        scale*=128;
      }
      if(rest.length<pos+size)return;
      receive(rest[0],rest.subarray(pos,pos+size));
      rest=rest.subarray(pos+size);
    }
  };
}

export function openRelay({token,host,onOpen,onData,onClose}){
  let socket,timer,key,outbound,inbound,waitingForPong=false;
  let active=false,closed=false,sending=Promise.resolve(),receiving=Promise.resolve();
  const prefix=random(8),seen=new Map();
  let serial=0;
  function stop(failed){
    if(closed)return;
    closed=true;
    if(active)clearInterval(timer);
    else clearTimeout(timer);
    // Allow a queued final result or resignation to reach the other tab.
    sending.then(()=>{
      if(socket?.readyState===1)socket.send(packet(0xe0));
    }).catch(()=>{}).finally(()=>socket?.close());
    if(failed)onClose();
  }
  const fail=()=>stop(true);

  async function start(){
    if(!/^[0-9a-f]{64}$/.test(token))throw Error('Invalid invite.');
    const secret=Uint8Array.from(token.match(/../g),pair=>parseInt(pair,16));
    key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt','decrypt']);
    const hash=await crypto.subtle.digest('SHA-256',secret);
    const room='frontier/v1/'+hex(new Uint8Array(hash))+'/';
    outbound=field(room+(host?'west':'east'));
    inbound=field(room+(host?'east':'west'));
    if(closed)return;
    socket=new WebSocket(endpoint,'mqtt');
    socket.binaryType='arraybuffer';
    socket.onerror=socket.onclose=fail;
    timer=setTimeout(fail,15000);
    socket.onopen=()=>{
      if(closed)return;
      // Protocol level 4, clean session, 90 second keepalive.
      socket.send(packet(0x10,field('MQTT'),[4,2,0,90],field('cs'+hex(random(10)))));
    };
    const feed=reader(receive);
    socket.onmessage=event=>{
      if(closed)return;
      try{feed(event.data);}catch{fail();}
    };
  }

  function receive(type,body){
    if(closed)return;
    if(type===0x20){ // CONNACK
      if(body.length!==2||body[1]!==0)return fail();
      socket.send(packet(0x82,[0,1],inbound,[0]));
    }else if(type===0x90&&!active){ // SUBACK
      if(body.length!==3||body[0]!==0||body[1]!==1||body[2]!==0)return fail();
      active=true;
      clearTimeout(timer);
      timer=setInterval(()=>{
        if(waitingForPong||socket.readyState!==1)return fail();
        waitingForPong=true;
        socket.send(packet(0xc0));
      },35000);
      onOpen();
    }else if(type===0xd0){
      waitingForPong=false;
    }else if(type===0x30&&active&&body.length>=inbound.length+28){
      // Discard retained messages and all topics except the other seat.
      if(!inbound.every((byte,i)=>body[i]===byte))return;
      const bytes=body.subarray(inbound.length);
      receiving=receiving.then(()=>unseal(bytes)).catch(fail);
    }
  }
  async function unseal(bytes){
    if(closed)return;
    const iv=bytes.subarray(0,12);
    const source=hex(iv.subarray(0,8)),index=new DataView(iv.buffer,iv.byteOffset).getUint32(8);
    if(index<=(seen.get(source)||0))return;
    let message;
    try{
      const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:inbound},key,bytes.subarray(12));
      message=JSON.parse(decoder.decode(plain));
    }catch{return;} // Ignore unrelated or tampered public traffic.
    seen.set(source,index);
    if(!closed)onData(message);
  }
  function send(message){
    if(closed||!active)return;
    const bytes=encoder.encode(JSON.stringify(message));
    sending=sending.then(async()=>{
      // A fresh random prefix per browser session plus a monotonic counter
      // keeps nonces unique and lets the receiver discard replayed packets.
      if(++serial>0xffffffff)throw Error('Relay session expired.');
      const iv=join(prefix,[0,0,0,0]);
      new DataView(iv.buffer).setUint32(8,serial);
      const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:outbound},key,bytes);
      socket.send(packet(0x30,outbound,iv,new Uint8Array(data)));
    }).catch(fail);
  }
  start().catch(fail);
  return {send,close:()=>stop(false)};
}

import assert from 'node:assert/strict';
import test from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';
import {openRelay} from '../skirmish/friend-relay.js';

const token='43e81bd2'.repeat(8);
const until=async predicate=>{
  for(let i=0;i<200;i++){
    if(predicate())return;
    await wait(5);
  }
  assert.fail('Timed out waiting for the relay.');
};
function setup(t){
  const old=Object.getOwnPropertyDescriptor(globalThis,'WebSocket');
  const sockets=[];
  class Socket {
    constructor(url,protocol){
      sockets.push(this);
      this.url=url;
      this.protocol=protocol;
      this.sent=[];
      queueMicrotask(()=>{this.readyState=1;this.onopen();});
    }
    send(packet){this.sent.push(Buffer.from(packet));}
    receive(bytes){this.onmessage({data:Uint8Array.from(bytes).buffer});}
    close(){this.readyState=3;this.onclose();}
  }
  Object.defineProperty(globalThis,'WebSocket',{value:Socket,configurable:true});
  t.after(()=>Object.defineProperty(globalThis,'WebSocket',old));
  return async host=>{
    const inbox=[];
    let opens=0,closes=0;
    const index=sockets.length;
    const client=openRelay({token,host,onOpen:()=>opens++,onClose:()=>closes++,onData:m=>inbox.push(m)});
    t.after(()=>client.close());
    await until(()=>sockets[index]?.sent.length);
    const socket=sockets[index];
    const connect=socket.sent[0];
    assert.equal(socket.protocol,'mqtt');
    assert.match(socket.url,/^wss:/);
    assert.equal(connect[0],0x10);
    assert.equal(connect[9],2); // clean session, no credentials
    assert.equal(connect.includes(token),false);
    assert.equal(socket.binaryType,'arraybuffer');
    socket.receive([0x20]);
    socket.receive([2,0,0]);
    const sub=socket.sent[1];
    assert.equal(sub[0],0x82);
    assert.equal(opens,0);
    const topic=sub.subarray(6,-1).toString();
    assert.equal(topic.includes(token),false);
    function accept(){
      socket.receive([0x90,3,0,1,0,0xd0,0]);
      assert.equal(opens,1);
    }
    return {socket,topic,inbox,client,accept,get closes(){return closes;}};
  };
}

test('friend relay exchanges only sealed, ordered messages and flushes the final send',async t=>{
  const open=setup(t);
  const host=await open(true),guest=await open(false);
  assert.notEqual(host.topic,guest.topic);
  host.accept();
  guest.accept();
  const first={name:'Falcon',text:'Test '.repeat(100)};
  const last={type:'resign'};
  host.client.send(first);
  host.client.send(last);
  host.client.close();
  await until(()=>host.socket.readyState===3);
  const [a,b,bye]=host.socket.sent.slice(2);
  assert.equal(a[0],0x30); // non-retained QoS 0
  assert.equal(a.includes(guest.topic),true);
  assert.equal(a.includes('Falcon'),false);
  assert.equal(a.includes('Test'),false);
  assert.equal(a.includes(token),false);
  assert.equal(b.includes('resign'),false);
  assert.equal(bye[0],0xe0);
  assert.equal(host.closes,0);
  // Even the multi-byte remaining length may cross frame boundaries.
  guest.socket.receive(a.subarray(0,2));
  guest.socket.receive(a.subarray(2,12));
  guest.socket.receive(Buffer.concat([a.subarray(12),b]));
  await until(()=>guest.inbox.length===2);
  assert.deepEqual(guest.inbox,[first,last]);
});

test('untrusted messages, reflection, and replays do not change the battle',async t=>{
  const open=setup(t),host=await open(true),guest=await open(false);
  host.accept();guest.accept();
  guest.client.send({tick:10});
  guest.client.send({tick:11});
  await until(()=>guest.socket.sent.length===4);
  const [a,b]=guest.socket.sent.slice(2);
  const damaged=Buffer.from(a);
  damaged[damaged.length-1]^=1;
  host.socket.receive(damaged);
  const reflected=Buffer.from(a);
  reflected.write(guest.topic,a.indexOf(host.topic));
  guest.socket.receive(reflected);
  host.socket.receive(Buffer.concat([a,a,b]));
  host.client.send({tick:12});
  await until(()=>host.socket.sent.length===3);
  guest.socket.receive(host.socket.sent[2]);
  await until(()=>host.inbox.length>=2&&guest.inbox.length>=1);
  assert.deepEqual(host.inbox,[{tick:10},{tick:11}]);
  assert.deepEqual(guest.inbox,[{tick:12}]);
  assert.equal(host.closes+guest.closes,0);
});

test('subscription refusal and a broken socket each report disconnection once',async t=>{
  const open=setup(t),host=await open(true),guest=await open(false);
  host.socket.receive([0x90,3,0,1,0x80]);
  guest.accept();
  guest.socket.onerror();
  guest.socket.onclose();
  await until(()=>host.socket.readyState===3&&guest.socket.readyState===3);
  assert.equal(host.closes,1);
  assert.equal(guest.closes,1);
});

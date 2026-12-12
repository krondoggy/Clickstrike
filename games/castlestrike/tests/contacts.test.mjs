import test from 'node:test';
import assert from 'node:assert/strict';
import { Contacts, locate, material } from '../skirmish/contacts.js';
import { makeFoley } from '../skirmish/foley.js';
import { BattleMotion } from '../src/render-motion.js';
import { teams } from '../skirmish/lineup.js';

const target = {id:'u1',unitId:'footman',x:1,z:3,hp:100,team:'enemy'};
const source = {id:'u2',unitId:'grunt',x:2,z:3,hp:100,team:'player'};
const hit = {id:'fx1',semanticKind:'melee',phase:'impact',targetId:'u1',sourceId:'u2',unitId:'grunt',x:1,z:3};
const frame = (changes,effects=[]) => ({units:[source,{...target,...changes}],structures:[],effects});

test('shield contacts clang once, wounds follow actual health loss and impact direction',()=>{
  const track = new Contacts();
  track.read(frame({shield:32}),0,[]);
  const block=track.read(frame({shield:0},[hit]),.1,[]);
  assert.equal(block.sounds[0].surface,'shield');
  assert.ok(!block.hits.some(e=>e.kind==='wound'));
  assert.deepEqual(track.read(frame({},[hit]),.11,[]),{hits:[],sounds:[]});
  const blow=track.read(frame({hp:72},[{...hit,id:'fx2'}]),.2,[]);
  assert.ok(blow.sounds[0].armored);
  assert.equal(blow.hits.find(e=>e.kind==='wound').angle,Math.PI);
  assert.deepEqual(track.read(frame({hp:71.5}),.3,[]).hits,[]);
});

test('spell bolts, arrows, chain hits and healing retain their own sounds',()=>{
  const effects=['bolt','arrow','siege','chain','heal'].map((semanticKind,i)=>({
    ...hit,id:'fx'+i,semanticKind,phase:i<3?'release':i===3?'impact':'ability',
  }));
  const {sounds}=new Contacts().read(frame({},effects),1,[]);
  assert.deepEqual(sounds.map(c=>c.kind),['magic','arrow','siege','magic','magic']);
  assert.deepEqual(sounds.map(c=>c.effectType),['bolt','arrow','siege','chain','heal']);
});

test('a removed unit waits for its death pose and the castle finale is immediate',()=>{
  const track=new Contacts(), f=frame({});
  const death={...target,kind:'death',time:1},collapse={kind:'collapse',time:1.1,finale:true};
  assert.deepEqual(track.read(f,.9,[death]),{hits:[],sounds:[]});
  assert.deepEqual(track.read(f,1,[collapse]).hits.map(e=>e.kind),['death','collapse']);
  assert.deepEqual(track.read(f,1.2,[]),{hits:[],sounds:[]});
  assert.deepEqual([null,'graveengine','skeleton','frostwyrm','banshee','ghoul','footman'].map(material),
    ['stone','timber','bone','bone','spirit','ichor','blood']);
});

test('stereo placement and distance track the camera',()=>{
  const camera={center:{x:-20,z:0},width:40};
  const near=locate({x:-22,z:0},camera),far=locate({x:60,z:0},camera);
  assert.ok(near.pan<0&&far.pan>0&&near.level>far.level&&far.level>0);
  assert.equal(locate({x:60,z:0,finale:true},camera).level,1);
});

test('the rendered 3v3 fight emits one casualty cue per death without changing saves',()=>{
  const g=teams({seed:2}),motion=new BattleMotion(),track=new Contacts();
  for(const slot of [4,9,14])g.command({type:'recruit',id:'footman',slot});
  g.command({type:'start'});
  const raw=[],played=[];
  for(let i=0;i<610;i++){
    g.update(.1);
    const f=motion.sample(g.state,g.state.units,.1),events=g.drainAudioEvents();
    const before=events.length?g.serialize():null;
    const cues=track.read(f,f.time,events);
    if(before)assert.equal(g.serialize(),before);
    raw.push(...events.map(e=>e.id));
    played.push(...cues.sounds.filter(e=>e.kind==='death').map(e=>e.id));
  }
  assert.ok(raw.length>=2);
  assert.deepEqual(played,raw);
});

test('baked effects contain finite, varied samples and leave peak headroom',()=>{
  const bank=makeFoley({createBuffer:(_,size)=>{const data=new Float32Array(size);return {getChannelData:()=>data};}});
  for(const [id,b] of bank){
    let peak=0;
    for(const x of b.getChannelData(0))peak=Math.max(Math.abs(x),peak);
    assert.ok(peak>.8&&peak<1,id);
  }
  assert.notDeepEqual(bank.get('cut0').getChannelData(0),bank.get('cut1').getChannelData(0));
});

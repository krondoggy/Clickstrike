import test from 'node:test';
import assert from 'node:assert/strict';
import { teams,resume } from '../skirmish/lineup.js';
import { FACTION,CARDS,unlock,placementHint } from '../skirmish/armies.js';
import { sightings,responseTo } from '../skirmish/scout.js';
import { CombatText } from '../skirmish/feedback.js';
import { lanePoint } from '../skirmish/radar.js';

test('Scouts only see deployed troops and cannot see edits or future waves',()=>{
  const g=teams(),s=g.state,leader=s.muster.leaders[3];
  assert.equal(sightings(s,3),null);
  g.command({type:'recruit',id:'footman',slot:23});
  g.command({type:'start'});
  const report=sightings(s,3);
  assert.equal(report.total,2);
  assert.equal(report.wave,1);
  assert.equal(sightings(s,4),null);
  assert.equal(sightings(s,5),null);
  leader.slots.find(Boolean).rank=3;
  assert.deepEqual(sightings(s,3),report);
  g.update(35);
  assert.equal(sightings(s,4).wave,2);
  assert.equal(sightings(s,5),null);
  assert.deepEqual(sightings(resume(g.serialize()).state,3),report);
  g.update(35);g.update(35);
  assert.equal(sightings(s,3).wave,4);
  assert.equal(sightings(s,5).wave,3);
  for(const field of [{wave:5},{troops:[{id:'bogus',rank:1}]},{troops:[{id:report.groups[0].id,rank:0}]}]){
    const bad=JSON.parse(g.serialize());Object.assign(bad.muster.leaders[3].lastMarch,field);
    assert.throws(()=>resume(bad));
  }
  const old=JSON.parse(g.serialize());
  for(const l of old.muster.leaders)delete l.lastMarch;
  const restored=resume(old);
  assert.equal(sightings(restored.state,3),null);
  restored.update(35);assert.equal(sightings(restored.state,4).wave,5);
});

test('Scout suggestions are recruitable for the faction and keep, including anti-air',()=>{
  for(const faction of FACTION)for(const keep of [1,2,3]){
    for(const enemy of Object.values(CARDS)){
      const pick=responseTo({total:1,groups:[{id:enemy.id}]},{faction,keep});
      const d=CARDS[pick.id];
      assert.equal(d.faction,faction);
      assert.ok(unlock(d)<=keep);
      if(enemy.role==='flying')assert.ok(d.canHitAir);
    }
    assert.equal(responseTo(null,{faction,keep}),null);
  }
});

test('Placement previews respect the facing, files, flanks and Soul Harvest radius without spending gold',()=>{
  const slots=Array(48).fill(null);
  slots[2]={id:'archer'};
  assert.equal(placementHint(slots,1,'footman'),'');
  assert.equal(placementHint(slots,5,'footman'),'guard');
  assert.equal(placementHint(slots,6,'footman'),'');
  slots[5]={id:'footman'};
  assert.equal(placementHint(slots,1,'archer'),'guard');
  assert.equal(placementHint(slots,4,'footman'),'');
  slots.fill(null);slots[47]={id:'grunt'};
  assert.equal(placementHint(slots,42,'headhunter'),'pack');
  assert.equal(placementHint(slots,41,'headhunter'),'');
  slots[47]={id:'ghoul'};
  assert.equal(placementHint(slots,46,'skeleton'),'harvest');
  assert.equal(placementHint(slots,41,'skeleton'),'harvest');
  assert.equal(placementHint(slots,35,'skeleton'),'','Two files apart exceeds a six-meter aura');
  assert.equal(placementHint(slots,42,'skeleton'),'');
  assert.equal(placementHint(slots,47,'skeleton'),'');
  assert.equal(slots.filter(Boolean).length,1);
});

test('Lane navigation clamps to castles and opens at the bridge in the middle',()=>{
  assert.deepEqual([-.1,0,.25,.5,.75,1,1.1].map(lanePoint),[-90,-90,-45,0,45,90,90]);
});

test('Combat text combines nearby hits, ignores previews and stops for reduced motion and zoomed out views',()=>{
  const labels=new CombatText();
  const tick=(time,hp,active=true)=>{
    const u={id:'one',team:'player',unitId:'footman',x:0,z:0,hp};
    labels.update({time,units:[u,{...u,id:'plan',rosterId:'plan'}],structures:[]},[],active);
  };
  tick(0,100);tick(.1,80);tick(.2,63);tick(.3,80);
  assert.deepEqual(labels.labels.map(l=>l.value),[-37,17]);
  tick(2,80);assert.equal(labels.labels.length,0);
  tick(2.1,44,false);tick(2.2,12);
  assert.equal(labels.labels.length,0);
  labels.enabled=false;tick(2.3,0);
  assert.equal(labels.labels.length,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { NAMES, teams } from '../skirmish/lineup.js';
import { inspectUnit, marchWave } from '../skirmish/inspection.js';
import { sightings } from '../skirmish/scout.js';
import { scoreboard } from '../skirmish/reports.js';
import { WarField } from '../skirmish/theatre.js';
import { TROOPS } from '../skirmish/armies.js';

test('Scores and inspection use the active roster, even when seats are nonconsecutive',()=>{
  for(const [teamSize,seats] of [[1,[0,3]],[2,[0,1,3,4]],[3,[0,1,2,3,4,5]]]){
    const {state:s}=teams({teamSize,frontier:true});
    const live=scoreboard(s,false);
    assert.equal(live.match(/Unrevealed/g).length,teamSize);
    // Seed every seat, including unused seats. Their troops must never appear.
    for(const leader of s.muster.leaders)leader.slots[0]={id:TROOPS[leader.faction][0].id,rank:1};
    const plans=WarField.prototype._visibleUnits.call({cameraTarget:{}},s);
    assert.deepEqual(plans.map(u=>u.commander),seats.filter(i=>i<3));
    const final=scoreboard(s,true);
    for(let i=0;i<6;i++){
      assert.equal(live.includes('<b>'+NAMES[i]+'</b>'),seats.includes(i));
      assert.equal(final.includes('<b>'+NAMES[i]+'</b>'),seats.includes(i));
      assert.equal(!!inspectUnit(s,{commander:i,slot:0}),i<teamSize);
    }
  }
});

test('March previews and scouting agree after a short rotation',()=>{
  for(const teamSize of [1,2]){
    const game=teams({teamSize,frontier:true}),s=game.state;
    game.update(35);
    assert.equal(marchWave(s),teamSize+1);
    assert.equal(sightings(s,3).wave,1);
    assert.equal(sightings(s,0),null,'friendly deployments are private');
    for(let turn=0;turn<teamSize;turn++)game.update(35);
    assert.equal(sightings(s,3).wave,teamSize+1);
    assert.equal(sightings(s,4)?.wave,teamSize===2?2:undefined);
    assert.equal(sightings(s,5),null);
  }
});

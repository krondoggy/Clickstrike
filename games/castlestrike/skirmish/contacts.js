import { CARDS } from './armies.js';

export function material(id) {
  if (id === 'skeleton' || id === 'frostwyrm') return 'bone';
  if (id === 'banshee') return 'spirit';
  if (CARDS[id]?.role === 'siege') return 'timber';
  if (['cryptfiend','ghoul','abomination'].includes(id)) return 'ichor';
  return id ? 'blood' : 'stone';
}

function soundFor(fx) {
  const k = fx.semanticKind;
  if (fx.phase === 'windup' || k === 'collapse') return;
  if (fx.phase === 'release') return k === 'siege' || k === 'meteor' ? 'siege' : k === 'arrow' ? 'arrow' : 'magic';
  if (fx.phase === 'impact') {
    if (k === 'melee') return 'hit';
    if (k === 'arrow') return 'arrowHit';
    if (k === 'siege' || k === 'meteor') return 'impact';
  }
  if (k === 'stun') return 'impact';
  if (['bolt','chain','heal','rally','revive','magic','bloodlust','slow','armorBreak','curse'].includes(k)) return 'magic';
}

// The simulation runs one tick ahead of the poses. Sample both ears and eyes
// from the displayed frame, including casualties whose actors have been removed.
export class Contacts {
  constructor() {
    this.pending = [];
    this.seen = new Set();
    this.previous = new Map();
  }
  read(frame, time, events) {
    this.pending.push(...events);
    const actors = new Map(frame.structures.map(u => [u.id,u]));
    for (const u of frame.units) if (u.rosterId !== 'plan') actors.set(u.id,u);
    const sounds = [], hits = [], current = new Set(), sources = new Map();
    for (const fx of frame.effects) {
      current.add(fx.id);
      if (this.seen.has(fx.id)) continue;
      const kind = soundFor(fx);
      if (!kind) continue;
      const target = actors.get(fx.targetId);
      const prev = this.previous.get(fx.targetId);
      const incoming = fx.phase === 'impact';
      const x = incoming ? fx.tx ?? fx.x : fx.x;
      const z = incoming ? fx.tz ?? fx.z : fx.z;
      const id = target?.unitId || fx.targetUnitId;
      const shield = target?.shield > 0 || (prev?.shield > 0 && target?.hp >= prev.hp);
      const surface = shield ? 'shield' : material(id);
      const def = CARDS[fx.unitId];
      const heavy = def?.hero || def?.damage >= 50;
      const cue = {kind,x,z,phase:fx.phase,effectType:fx.semanticKind,unitId:fx.unitId,
        surface,heavy,armored:CARDS[id]?.armorType === 'heavy',air:CARDS[id]?.role === 'flying'};
      sounds.push(cue);
      if (incoming && fx.targetId) sources.set(fx.targetId,actors.get(fx.sourceId));
      if (kind === 'impact' || incoming && (shield || surface === 'stone' || surface === 'timber' || cue.armored)) hits.push(cue);
    }
    this.seen = current;

    function wound(u, fatal) {
      const source = sources.get(u.id);
      const angle = source ? Math.atan2(u.z-source.z,u.x-source.x) : u.team === 'player' ? Math.PI : 0;
      hits.push({kind:fatal?'death':'wound',surface:material(u.unitId),x:u.x,z:u.z,angle,
        air:CARDS[u.unitId]?.role === 'flying',heavy:CARDS[u.unitId]?.hp >= 600});
    }
    for (const [id,u] of actors) {
      const prev = this.previous.get(id);
      // Small continuous poison/burn ticks and blocked blows do not spurt.
      if (u.unitId && u.hp > 0 && prev?.hp - u.hp >= 2 && material(u.unitId) !== 'timber') wound(u,false);
    }
    this.previous = actors;
    this.pending = this.pending.filter(e => {
      if (e.time > time + 1e-6 && !e.finale) return true;
      const cue = {...e,surface:material(e.unitId)};
      sounds.push(cue);
      if (e.kind === 'death') wound({...e,id:e.sourceId},true);
      if (e.kind === 'collapse') hits.push(cue);
      return false;
    });
    return {hits,sounds};
  }
}

// A wide view keeps the midfield centered. Sound follows the listener on zoom
// and off-screen skirmishes stay audible at a distance while arranging troops.
export function locate(cue, camera) {
  const half = Math.max(1,camera.width*.5);
  const dx = (cue.x-camera.center.x)/half;
  const dz = (cue.z-camera.center.z)/Math.max(9,half*.55);
  const distance = Math.max(0,Math.hypot(dx,dz)-.62);
  return {...cue,pan:dx*.78,level:cue.finale ? 1 : Math.max(.17,1/(1+distance*1.65))};
}

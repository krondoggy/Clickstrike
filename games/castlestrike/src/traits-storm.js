// Attack effects inherit their source, even if a bolt lands after its caster falls.
// Secondary packets never carry the attack, so arcs cannot trigger another arc.
function nearest(center, radius, {nearby, distance}, air = false) {
  return nearby(center, center.team, radius, air).filter(v => v !== center)
    .sort((a, b) => distance(a, center) - distance(b, center) || a.id.localeCompare(b.id));
}

function arc({source, target}, victim, damage, packets, {effect}) {
  packets.push({source, target:victim, damage, type:'magic', splash:true});
  effect('lightning', target, victim, .4, undefined, {
    semanticKind:'chain', phase:'impact', sourceId:source.id, sourceUnitId:source.unitId,
    unitId:source.unitId, team:source.team,
  });
}

export const stormTraits = {
  crag: {
    id:'stormhide',
    text:'Resists 25% of magic damage. Stand still for 1s to resist 12% of physical damage too.',
    guard(target, source, type) {
      return type === 'magic' ? .75 : target.stationaryTime >= 1 - 1e-6 ? .88 : 1;
    },
  },
  harpoon: {
    id:'skyTether',
    text:'Hits flyers 30% harder. Every second shot pins a flying target for 1.2s.',
    strike(p, packets, {def}) {
      if (def(p.target)?.role !== 'flying') return;
      p.damage *= 1.3;
      if (p.attack.attackNumber % 2 === 0) {
        p.control = 'root';
        p.duration = 1.2;
      }
    },
  },
  ram: {
    id:'hornRush', minDistance:4, damageMultiplier:1.65, stunDuration:.7, area:true,
    text:'Run 4m to charge for 165% damage and stun for 0.7s. Hit one ground foe behind for 60%.',
    strike({attack, braced, source, target, type}, packets, tools) {
      if (!attack.charge || braced || target.kind) return;
      const dx = target.x - source.x, dz = target.z - source.z;
      // Continue along the charge in either direction, never across a rank.
      const rear = nearest(target, 3, tools).find(v => {
        const x = v.x - target.x, z = v.z - target.z;
        return dx * x + dz * z > Math.abs(dx * z - dz * x);
      });
      if (rear) packets.push({source, target:rear, type, damage:attack.damage * .6, splash:true});
    },
  },
  stormseer: {
    id:'arcSurge', area:true,
    text:'Bolts hit heavy armor 60% harder. Heavy or rooted troops conduct 40% of the hit to a foe within 4m.',
    strike(p, packets, tools) {
      const heavy = tools.def(p.target)?.armorType === 'heavy';
      if (heavy) p.damage *= 1.6;
      if (!heavy && !p.target.rootTime) return;
      const next = nearest(p.target, 4, tools, true)[0];
      if (next) arc(p, next, p.damage * .4, packets, tools);
    },
  },
  golem: {
    id:'rockfall', cooldown:6, rangeRing:4, area:true,
    text:'Every 6s, hit up to 4 ground foes within 4m for 45 damage. While shielded, stun them for 1s.',
    activate(u, target, {nearby, enemy, distance, abilityHits, effect}) {
      if (!target || distance(u, target) > 4) return false;
      const foes = nearby(u, enemy(u.team), 4, false)
        .sort((a, b) => distance(a, target) - distance(b, target) || a.id.localeCompare(b.id));
      if (!foes.length) return false;
      for (const victim of foes.slice(0, 4)) {
        abilityHits.push({source:u, target:victim, damage:45, type:'magic',
          ...(u.shield > 0 ? {control:'stun', duration:1} : {})});
      }
      effect('explosion', u, u, .65, undefined, {semanticKind:u.shield > 0 ? 'stun' : 'siege', radius:4});
      return true;
    },
  },
  rune: {
    id:'runeSnare',
    text:'Slows by 30% for 2s. Hits on slowed or cursed foes can root for 1.3s instead.',
    impact({source, target}, dealt, {applyControl, applyStatus}) {
      if ((target.slowTime > 0 || target.curseTime > 0) && applyControl(target, 'root', 1.3, source)) return;
      applyStatus(target, 'slows', .3, 2, source);
    },
  },
  coil: {
    id:'shatterstone', radius:3.5, damageRatio:.48, area:true,
    text:'Deals 48% splash damage within 3.5m. All ground troops hit lose 2 armor for 4s.',
    impact({source, target}, dealt, {applyStatus}) {
      applyStatus(target, 'armorBreaks', 2, 4, source);
    },
  },
  roc: {
    id:'cloudburst', area:true,
    text:'Lightning leaps twice to ground foes, up to 3m per jump. Each takes 50% damage, or 75% if the first hit was on a flyer.',
    strike(p, packets, tools) {
      const first = nearest(p.target, 3, tools)[0];
      if (!first) return;
      const damage = p.damage * (tools.def(p.target)?.role === 'flying' ? .75 : .5);
      arc(p, first, damage, packets, tools);
      const next = nearest(first, 3, tools).find(v => v !== p.target);
      if (next) arc({source:p.source, target:first}, next, damage, packets, tools);
    },
  },
  tor: {
    id:'thunderCleave', area:true,
    text:'Cleaves ground foes in 3m for 40%. Main hit vs troops gains 10% per slowed, rooted or stunned foe there (max 40%).',
    strike(p, packets, {nearby}) {
      const {target, source, type, damage} = p;
      let charged = 0;
      for (const v of nearby(target, target.team, 3, false)) {
        if (v.stunTime > 0 || v.slowTime > 0 || v.rootTime > 0) charged++;
        if (v !== target) packets.push({source, target:v, damage:damage * .4, type, splash:true});
      }
      if (!target.kind) p.damage *= 1 + .1 * Math.min(4, charged);
    },
  },
  rain: {
    id:'cloudBalm', cooldown:4, rangeRing:11, sustain:true,
    text:'Every 4s heal the weakest ally within 11m for 50, then another within 5m of them for 30.',
    activate(u, target, {nearby, healGroup}) {
      const weakest = (from, radius, skip) => nearby(from, u.team, radius)
        .filter(v => v !== skip && v.hp < v.maxHp)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id.localeCompare(b.id))[0];
      const first = weakest(u, 11);
      if (!first) return false;
      const next = weakest(first, 5, first);
      healGroup(u, [first], 50);
      if (next) healGroup(u, [next], 30);
      return true;
    },
  },
};

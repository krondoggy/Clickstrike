// Judge wounds as a fraction of max HP so an injured recruit can take
// priority over a hero. Break ties consistently on both sides of a replay.
function weakest(group) {
  return group.filter(t => t.hp < t.maxHp)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id.localeCompare(b.id))[0];
}

function closest(group, center, distance) {
  return group.sort((a, b) => distance(a, center) - distance(b, center) || a.id.localeCompare(b.id))[0];
}

export const oathTraits = {
  vigil: {
    id: 'highGuard',
    text: 'Take 30% less damage while shielded. Otherwise, take 22% less from ranged troops.',
    guard(target, source) {
      if (target.shield > 0) return .7;
      return source && !source.kind && source.range > 3 ? .78 : 1;
    },
  },
  quarrel: {
    id: 'silverQuarrel',
    text: 'Bolts burn flyers for 6/s for 3s. Deal 20% more to burning or poisoned troops.',
    strike(p) {
      if (p.target.poisonTime > 0) p.damage *= 1.2;
    },
    impact({ source, target }, dealt, { def, applyStatus }) {
      if (target.hp > 0 && def(target)?.role === 'flying') applyStatus(target, 'poisons', 6, 3, source);
    },
  },
  monk: {
    id: 'siphon', sustain: true,
    text: 'Every third hit on troops turns 75% of damage dealt into a 4s shield. Heal instead if shielded.',
    impact({ source, attack }, dealt, { ward, healGroup }) {
      if (!(source.hp > 0) || attack.attackNumber % 3 || dealt <= 0) return;
      if (source.shield > 0) healGroup(source, [source], dealt * .75);
      else ward(source, source, dealt * .75, 4);
    },
  },
  templar: {
    id: 'layOnHands', sustain: true, cooldown: 5, rangeRing: 7,
    text: 'Heal the weakest ally below half HP within 7m for 95 HP and cure poison. 5s cooldown.',
    activate(u, target, { nearby, healGroup, cleanse }) {
      const ally = weakest(nearby(u, u.team, 7));
      if (!ally || ally.hp >= ally.maxHp / 2) return false;
      cleanse(ally, 'poisons');
      healGroup(u, [ally], 95);
      return true;
    },
  },
  abbess: {
    id: 'candlelight', sustain: true, cooldown: 7, rangeRing: 6,
    text: 'Every 7s, heal wounded allies within 6m for 55 HP each. Excess healing becomes a 4s shield.',
    activate(u, target, { nearby, ward, healGroup, healingAmount }) {
      const group = nearby(u, u.team, 6).filter(t => t.hp < t.maxHp);
      if (!group.length) return false;
      for (const ally of group) {
        const excess = healingAmount(ally, 55) - (ally.maxHp - ally.hp);
        if (excess > 0) ward(u, ally, excess, 4);
      }
      healGroup(u, group, 55);
      return true;
    },
  },
  crusader: {
    id: 'vanguard', minDistance: 4, damageMultiplier: 1.55, stunDuration: .6, affectsAlliesOnSiege: true,
    text: 'Charge 4m for a 155% first hit and 0.6s stun. Shield yourself and the nearest ally within 5m for 24 HP for 4s.',
    impact({ source, attack, braced }, dealt, { nearby, distance, ward }) {
      if (!attack.charge || braced || !(source.hp > 0)) return;
      ward(source, source, 24, 4);
      const ally = closest(nearby(source, source.team, 5).filter(t => t !== source), source, distance);
      if (ally) ward(source, ally, 24, 4);
    },
  },
  belfry: {
    id: 'resonance', area: true, radius: 3.5, damageRatio: .55,
    text: 'Tolls deal 55% ground splash within 3.5m. All troops hit lose haste and rally.',
    impact({ target }) {
      if (target.hp > 0) target.hasteTime = target.rallyTime = 0;
    },
  },
  seraph: {
    id: 'angelicGrace', sustain: true,
    text: 'Each hit on a troop restores 30 HP to the weakest ally within 5m of the target.',
    impact({ source, target }, dealt, { nearby, healGroup }) {
      const ally = weakest(nearby(target, source.team, 5));
      if (ally) healGroup(source, [ally], 30);
    },
  },
  iselle: {
    id: 'unbending', cancelsCharge: true, braceHold: .5, braceFacingDot: .5, interceptRadius: 4, affectsAlliesOnSiege: true,
    text: 'Stop head-on charges after 0.5s still. +40% vs cavalry. While shielded, hits ward an unshielded ally within 5m for 18 HP for 3s.',
    strike(p, packets, { def }) {
      if (def(p.target)?.role === 'cavalry') p.damage *= 1.4;
    },
    impact({ source }, dealt, { nearby, distance, ward }) {
      if (!(source.hp > 0 && source.shield > 0)) return;
      const ally = closest(nearby(source, source.team, 5).filter(t => !t.shield), source, distance);
      if (ally) ward(source, ally, 18, 3);
    },
  },
  censor: {
    id: 'penance',
    text: 'Cut troop damage by 22% for 3s. Hitting a cursed troop spreads the curse to one more foe within 3m.',
    impact({ target }, dealt, { nearby, distance }) {
      if (target.hp <= 0) return;
      if (target.curseTime > 0) {
        const next = closest(nearby(target, target.team, 3).filter(t => !t.curseTime), target, distance);
        if (next) next.curseTime = 3;
      }
      target.curseTime = Math.max(target.curseTime, 3);
    },
  },
};

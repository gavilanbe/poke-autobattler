export const LANE_ROLES = [
  {
    id: 'front',
    short: 'FRONT',
    label: 'Muro',
    desc: '+20% HP · -10% Vel',
    apply(fighter) {
      fighter.maxHp = Math.round(fighter.maxHp * 1.2);
      fighter.hp = fighter.maxHp;
      fighter.spd = Math.max(1, Math.round(fighter.spd * 0.9));
    },
  },
  {
    id: 'guard',
    short: 'GUARD',
    label: 'Guardia',
    desc: '-12% daño recibido',
    apply(fighter) {
      fighter.defense *= 0.88;
    },
  },
  {
    id: 'core',
    short: 'CORE',
    label: 'Núcleo',
    desc: '+12% Ataque',
    apply(fighter) {
      fighter.atk = Math.round(fighter.atk * 1.12);
    },
  },
  {
    id: 'flex',
    short: 'FLEX',
    label: 'Tempo',
    desc: '+15% Vel',
    apply(fighter) {
      fighter.spd = Math.round(fighter.spd * 1.15);
    },
  },
  {
    id: 'anchor',
    short: 'ANCHOR',
    label: 'Remate',
    desc: '+10% crítico',
    apply(fighter) {
      fighter.critChance += 0.1;
    },
  },
];

export function laneRole(idx) {
  return LANE_ROLES[idx] ?? {
    id: `slot-${idx + 1}`,
    short: `S${idx + 1}`,
    label: `Slot ${idx + 1}`,
    desc: 'Sin rol',
    apply() {},
  };
}

// Type synergies — N or more Pokémon of a given type on the bench unlocks
// a team-wide passive effect. Inspired by TFT "traits" and SAP packs.
//
// Effects are applied at battle start by mutating each fighter on the team.

import { SPECIES } from './pokemon.js';

/** @typedef {{
 *   type: string,
 *   icon: string,            // emoji or key
 *   tiers: { count: number, label: string, apply: (team: any[]) => void }[]
 * }} Synergy */

const buffAtk = (pct) => (team) => team.forEach((f) => { f.atk = Math.round(f.atk * (1 + pct)); });
const buffHp  = (pct) => (team) => team.forEach((f) => { f.hp = Math.round(f.hp * (1 + pct)); f.maxHp = f.hp; });
const buffSpd = (pct) => (team) => team.forEach((f) => { f.spd = Math.round(f.spd * (1 + pct)); });

/** @type {Synergy[]} */
export const SYNERGIES = [
  {
    type: 'normal',
    icon: '●',
    tiers: [
      { count: 2, label: '+10% Ataque y +10% HP: base estable', apply: (team) => { buffAtk(0.10)(team); buffHp(0.10)(team); } },
      { count: 4, label: '+22% Ataque y +22% HP: núcleo flexible', apply: (team) => { buffAtk(0.22)(team); buffHp(0.22)(team); } },
    ],
  },
  {
    type: 'fire',
    icon: '🔥',
    tiers: [
      { count: 2, label: '+15% Ataque a todo el equipo', apply: buffAtk(0.15) },
      { count: 4, label: '+35% Ataque a todo el equipo', apply: buffAtk(0.35) },
    ],
  },
  {
    type: 'water',
    icon: '💧',
    tiers: [
      { count: 2, label: '+20% HP a todo el equipo', apply: buffHp(0.20) },
      { count: 4, label: '+45% HP a todo el equipo', apply: buffHp(0.45) },
    ],
  },
  {
    type: 'ice',
    icon: '❄',
    tiers: [
      { count: 2, label: '+18% Ataque y +12% Velocidad: castiga Dragón y Volador', apply: (team) => { buffAtk(0.18)(team); buffSpd(0.12)(team); } },
    ],
  },
  {
    type: 'electric',
    icon: '⚡',
    tiers: [
      { count: 2, label: '+25% Velocidad', apply: buffSpd(0.25) },
      { count: 3, label: '+25% Vel. + parálisis al primer golpe', apply: (team) => { buffSpd(0.25)(team); team.forEach((f) => f.tags.push('paralyzeOnFirstHit')); } },
    ],
  },
  {
    type: 'grass',
    icon: '🌿',
    tiers: [
      { count: 2, label: 'Cura 6% HP máx por turno', apply: (team) => team.forEach((f) => f.tags.push('regen6')) },
      { count: 3, label: 'Cura 12% HP máx por turno', apply: (team) => team.forEach((f) => { f.tags = f.tags.filter((t) => t !== 'regen6'); f.tags.push('regen12'); }) },
    ],
  },
  {
    type: 'poison',
    icon: '☠',
    tiers: [
      { count: 2, label: 'Envenena al golpear: daño por desgaste', apply: (team) => team.forEach((f) => f.tags.push('poisonOnHit')) },
      { count: 3, label: 'Veneno fuerte: más presión por turno', apply: (team) => team.forEach((f) => { f.tags = f.tags.filter((t) => t !== 'poisonOnHit'); f.tags.push('toxicOnHit'); }) },
    ],
  },
  {
    type: 'ground',
    icon: '▰',
    tiers: [
      { count: 2, label: 'Fango: el primer golpe reduce Velocidad', apply: (team) => team.forEach((f) => f.tags.push('mudOnFirstHit')) },
    ],
  },
  {
    type: 'bug',
    icon: '◆',
    tiers: [
      { count: 2, label: 'Enjambre: +35% daño si está bajo 50% HP', apply: (team) => team.forEach((f) => f.tags.push('swarm')) },
    ],
  },
  {
    type: 'psychic',
    icon: '🔮',
    tiers: [
      { count: 2, label: 'Ignora 30% de la defensa enemiga', apply: (team) => team.forEach((f) => f.tags.push('penetrate30')) },
    ],
  },
  {
    type: 'rock',
    icon: '🪨',
    tiers: [
      { count: 2, label: '-20% daño recibido', apply: (team) => team.forEach((f) => { f.defense *= 0.8; }) },
      { count: 3, label: '-35% daño recibido', apply: (team) => team.forEach((f) => { f.defense *= 0.65; }) },
    ],
  },
  {
    type: 'steel',
    icon: '▣',
    tiers: [
      { count: 2, label: '+15% HP y -15% daño recibido: núcleo defensivo', apply: (team) => { buffHp(0.15)(team); team.forEach((f) => { f.defense *= 0.85; }); } },
    ],
  },
  {
    type: 'ghost',
    icon: '👻',
    tiers: [
      { count: 2, label: '20% prob. de esquivar', apply: (team) => team.forEach((f) => { f.dodge = (f.dodge ?? 0) + 0.2; }) },
    ],
  },
  {
    type: 'flying',
    icon: '🪶',
    tiers: [
      { count: 2, label: '+1 ataque extra al inicio', apply: (team) => team.forEach((f) => f.tags.push('firstStrike')) },
    ],
  },
  {
    type: 'dragon',
    icon: '🐉',
    tiers: [
      { count: 2, label: '+25% Ataque y +25% HP', apply: (team) => { buffAtk(0.25)(team); buffHp(0.25)(team); } },
    ],
  },
  {
    type: 'fighting',
    icon: '🥊',
    tiers: [
      { count: 2, label: 'Crítico ×1.5 con 30% de probabilidad', apply: (team) => team.forEach((f) => { f.critChance = 0.3; f.critMult = 1.5; }) },
    ],
  },
];

export const SYNERGIES_BY_TYPE = Object.fromEntries(SYNERGIES.map((s) => [s.type, s]));

/**
 * Computes which synergies are active and at which tier given a list of
 * Pokémon. Unique species count as 1.0 toward each of their types; an
 * additional copy of an already-seen species adds 0.5 (so duplicates do
 * advance synergy progress, just not as fast as variety). Tier counts
 * round down (Math.floor) so partial progress still encourages buying
 * for evolution lines.
 *
 * Accepts either bench instances ({speciesId,...}) or fighter shapes ({species:...}).
 * @returns {{type: string, count: number, activeTier: number, tier: any | null}[]}
 */
export function computeSynergies(bench) {
  const seenSpecies = new Set();
  const counts = {};
  for (const slot of bench) {
    if (!slot) continue;
    const sp = slot.species ?? SPECIES[slot.speciesId];
    if (!sp) continue;
    const weight = seenSpecies.has(sp.name) ? 0.5 : 1;
    seenSpecies.add(sp.name);
    for (const t of sp.types) {
      counts[t] = (counts[t] ?? 0) + weight;
    }
  }

  return SYNERGIES.map((syn) => {
    const raw = counts[syn.type] ?? 0;
    const c = Math.floor(raw);
    let active = null;
    let activeTierIdx = -1;
    for (let i = 0; i < syn.tiers.length; i++) {
      if (c >= syn.tiers[i].count) {
        active = syn.tiers[i];
        activeTierIdx = i;
      }
    }
    return { type: syn.type, count: c, activeTier: activeTierIdx, tier: active };
  });
}

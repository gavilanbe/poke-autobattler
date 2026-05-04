// Badge rewards. After defeating a leader the player drafts one modifier.
// Effects are applied in battle-realtime.js so data stays readable.

export const BADGES = [
  {
    id: 'badge-vanguard',
    name: 'Insignia Vanguardia',
    theme: 'rock',
    text: 'FRONT y GUARD reciben -8% daño.',
  },
  {
    id: 'badge-current',
    name: 'Insignia Corriente',
    theme: 'water',
    text: 'Los Pokémon de Agua ganan +10% HP y +10% Vel.',
  },
  {
    id: 'badge-spark',
    name: 'Insignia Chispa',
    theme: 'electric',
    text: 'Tu Pokémon más rápido obtiene Iniciativa.',
  },
  {
    id: 'badge-garden',
    name: 'Insignia Jardín',
    theme: 'grass',
    text: 'Todo el equipo regenera 5% HP por ronda.',
  },
  {
    id: 'badge-venom',
    name: 'Insignia Veneno',
    theme: 'poison',
    text: 'El primer golpe de cada aliado aplica veneno.',
  },
  {
    id: 'badge-mind',
    name: 'Insignia Mente',
    theme: 'psychic',
    text: '+6% crítico y +4% esquiva para todo el equipo.',
  },
  {
    id: 'badge-volcano',
    name: 'Insignia Volcán',
    theme: 'fire',
    text: 'Aliados sin Corazón Ígneo hacen +20% daño bajo 50% HP.',
  },
  {
    id: 'badge-earth',
    name: 'Insignia Tierra',
    theme: 'ground',
    text: 'Si luchas con 5 activos, todo el equipo gana +8% HP.',
  },
  {
    id: 'badge-champion',
    name: 'Sello de Campeón',
    theme: 'dragon',
    text: 'Dragón y Volador ganan +12% Ataque.',
  },
];

export const BADGES_BY_ID = Object.fromEntries(BADGES.map((b) => [b.id, b]));

export const BADGE_POOLS_BY_ROUND = {
  1: ['badge-vanguard', 'badge-current', 'badge-spark'],
  2: ['badge-current', 'badge-garden', 'badge-mind'],
  3: ['badge-spark', 'badge-volcano', 'badge-vanguard'],
  4: ['badge-garden', 'badge-venom', 'badge-earth'],
  5: ['badge-venom', 'badge-mind', 'badge-volcano'],
  6: ['badge-mind', 'badge-spark', 'badge-champion'],
  7: ['badge-volcano', 'badge-earth', 'badge-current'],
  8: ['badge-earth', 'badge-vanguard', 'badge-champion'],
  9: ['badge-champion', 'badge-mind', 'badge-volcano'],
};

export function badgeChoicesForRound(round, owned = []) {
  const ownedSet = new Set(owned);
  const primary = BADGE_POOLS_BY_ROUND[round] ?? BADGE_POOLS_BY_ROUND[9];
  const fallback = BADGES.map((b) => b.id);
  const choices = [...primary, ...fallback].filter((id) => !ownedSet.has(id));
  return [...new Set(choices)].slice(0, 3).map((id) => BADGES_BY_ID[id]);
}

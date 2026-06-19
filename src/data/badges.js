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
    text: 'FRONT y GUARD ganan +10% HP. Con 5 activos, todo el equipo gana +6% HP.',
  },
  {
    id: 'badge-champion',
    name: 'Sello de Campeón',
    theme: 'dragon',
    text: 'Dragón y Volador ganan +12% Ataque.',
  },
  {
    id: 'badge-cobweb',
    name: 'Insignia Maraña',
    theme: 'bug',
    text: 'Bicho y Veneno ganan +8% crítico y +6% esquiva.',
  },
  {
    id: 'badge-breeze',
    name: 'Insignia Brisa',
    theme: 'flying',
    text: 'Volador y Hada: +10% esquiva y +6% Velocidad.',
  },
  {
    id: 'badge-forge',
    name: 'Insignia Forja',
    theme: 'steel',
    text: 'Acero y Roca reciben -10% daño y ganan +6% HP.',
  },
  {
    id: 'badge-treasure',
    name: 'Insignia Tesoro',
    theme: 'normal',
    text: '+1 oro al iniciar cada preparación. Sin bonus de combate.',
  },
];

export const BADGES_BY_ID = Object.fromEntries(BADGES.map((b) => [b.id, b]));

export const BADGE_POOLS_BY_ROUND = {
  1: ['badge-vanguard', 'badge-current', 'badge-treasure'],   // intro: defensa, agua, economía
  2: ['badge-spark', 'badge-cobweb', 'badge-garden'],         // tras Misty: speed, bug, regen
  3: ['badge-volcano', 'badge-breeze', 'badge-mind'],         // tras Surge: contra-eléctrico
  4: ['badge-venom', 'badge-cobweb', 'badge-earth'],          // tras Erika: presión vs grass
  5: ['badge-mind', 'badge-forge', 'badge-volcano'],          // tras Koga: counter veneno
  6: ['badge-champion', 'badge-spark', 'badge-treasure'],     // tras Sabrina: tempo + econ
  7: ['badge-current', 'badge-forge', 'badge-volcano'],       // tras Blaine: agua + acero
  8: ['badge-earth', 'badge-vanguard', 'badge-breeze'],       // tras Giovanni: defensa + esquiva
  9: ['badge-champion', 'badge-treasure', 'badge-mind'],      // pre-Lance: dragones + endgame
};

export function badgeChoicesForRound(round, owned = []) {
  const ownedSet = new Set(owned);
  const primary = BADGE_POOLS_BY_ROUND[round] ?? BADGE_POOLS_BY_ROUND[9];
  const fallback = BADGES.map((b) => b.id);
  const choices = [...primary, ...fallback].filter((id) => !ownedSet.has(id));
  return [...new Set(choices)].slice(0, 3).map((id) => BADGES_BY_ID[id]);
}

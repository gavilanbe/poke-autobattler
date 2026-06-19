import { SPECIES } from './pokemon.js';

// Gym leader / boss progression — one fixed encounter per round.
// Each entry defines the round number, the trainer sprite (Showdown CDN
// trainer key), a flavour tagline, and the team they bring (as species IDs).
// Champion teams are trimmed to the game's 5-slot board limit when needed.

/** @typedef {{
 *   round: number,
 *   name: string,
 *   sprite: string,           // PS trainer key
 *   tagline: string,
 *   theme: string,             // dominant type for flavour
 *   team: string[],            // species IDs (max 5)
 *   teamSlots?: { speciesId: string, item?: string | null, boardIdx: number, move?: any | null }[],
 *   itemsByIdx?: Record<number, string>, // optional held items keyed by team idx
 *   rule?: { id: string, name: string, text: string },
 * }} Trainer */

export const TRAINER_TEAM_SIZE_BY_ROUND = {
  1: 2,
  2: 3,
  3: 3,
  4: 4,
  5: 4,
  6: 5,
  7: 5,
  8: 5,
  9: 5,
};

/** @type {Trainer[]} */
export const TRAINERS = [
  {
    round: 1, name: 'Brock', sprite: 'brock', theme: 'rock',
    tagline: 'El Líder de Roca de Plateada',
    team: ['geodude', 'onix'],
    rule: { id: 'rock_wall', name: 'Roca Viva', text: 'Sus Pokémon reciben -12% daño.' },
  },
  {
    round: 2, name: 'Misty', sprite: 'misty', theme: 'water',
    tagline: 'La Sirena de Celeste',
    team: ['poliwag', 'staryu', 'starmie'],
    rule: { id: 'misty_current', name: 'Corriente', text: 'Sus Agua ganan +15% Vel.' },
  },
  {
    round: 3, name: 'Lt. Surge', sprite: 'ltsurge', theme: 'electric',
    tagline: 'El Teniente Eléctrico',
    team: ['voltorb', 'pikachu', 'raichu'],
    itemsByIdx: { 2: 'choice-scarf' },
    rule: { id: 'surge_initiative', name: 'Alto Voltaje', text: 'Sus Eléctricos atacan primero.' },
  },
  {
    round: 4, name: 'Erika', sprite: 'erika', theme: 'grass',
    tagline: 'La Princesa Naturaleza',
    team: ['oddish', 'tangela', 'victreebel', 'vileplume'],
    rule: { id: 'erika_growth', name: 'Jardín Vivo', text: 'Su equipo regenera 6% HP por ronda.' },
  },
  {
    round: 5, name: 'Koga', sprite: 'koga', theme: 'poison',
    tagline: 'El Maestro Ninja',
    team: ['koffing', 'grimer', 'muk', 'weezing'],
    itemsByIdx: { 3: 'life-orb' },
    rule: { id: 'koga_toxic', name: 'Técnica Tóxica', text: 'Sus golpes pueden envenenar.' },
  },
  {
    round: 6, name: 'Sabrina', sprite: 'sabrina', theme: 'psychic',
    tagline: 'La Maestra Psíquica',
    team: ['abra', 'kadabra', 'mrmime', 'venomoth', 'alakazam'],
    itemsByIdx: { 4: 'choice-scarf' },
    rule: { id: 'sabrina_focus', name: 'Premonición', text: 'Su equipo gana crítico y esquiva.' },
  },
  {
    round: 7, name: 'Blaine', sprite: 'blaine', theme: 'fire',
    tagline: 'El Quemador',
    team: ['vulpix', 'growlithe', 'ponyta', 'rapidash', 'arcanine'],
    itemsByIdx: { 4: 'choice-band' },
    rule: { id: 'blaine_overheat', name: 'Sobrecalentar', text: 'Sus Fuego ganan +18% Ataque.' },
  },
  {
    round: 8, name: 'Giovanni', sprite: 'giovanni', theme: 'ground',
    tagline: 'El Jefe del Team Rocket',
    team: ['diglett', 'rhyhorn', 'dugtrio', 'nidoqueen', 'rhydon'],
    itemsByIdx: { 1: 'eviolite', 4: 'leftovers' },
    rule: { id: 'giovanni_boss', name: 'Jefe Final', text: 'Sus tanques ganan HP y defensa.' },
  },
  {
    round: 9, name: 'Lance', sprite: 'lance', theme: 'dragon',
    tagline: 'Campeón de los Dragones',
    team: ['gyarados', 'dragonair', 'dragonite', 'aerodactyl', 'charizard'],
    itemsByIdx: { 2: 'life-orb', 3: 'choice-band', 4: 'focus-sash' },
    rule: { id: 'lance_champion', name: 'Campeón', text: 'Dragones y Voladores ganan Ataque y Vel.' },
  },
];

/** @type {Record<number, Trainer[]>} */
export const TRAINERS_BY_GENERATION = {
  1: TRAINERS,
  2: [
    {
      round: 1, name: 'Falkner', sprite: 'falkner', theme: 'flying',
      tagline: 'Viento de Ciudad Malva',
      team: ['pidgey', 'pidgeotto'],
      rule: { id: 'rock_wall', name: 'Nido Alto', text: 'Su apertura aguanta -12% daño.' },
    },
    {
      round: 2, name: 'Bugsy', sprite: 'bugsy', theme: 'bug',
      tagline: 'Ritmo del Encinar',
      team: ['spinarak', 'metapod', 'scyther'],
      rule: { id: 'erika_growth', name: 'Enjambre', text: 'Su equipo regenera 6% HP por ronda.' },
    },
    {
      round: 3, name: 'Whitney', sprite: 'whitney', theme: 'normal',
      tagline: 'La presión rosa de Trigal',
      team: ['sentret', 'clefairy', 'miltank'],
      itemsByIdx: { 1: 'choice-band' },
      rule: { id: 'giovanni_boss', name: 'Rodillo Rosa', text: 'Sus tanques ganan HP y defensa.' },
    },
    {
      round: 4, name: 'Morty', sprite: 'morty', theme: 'ghost',
      tagline: 'Niebla de Ciudad Iris',
      team: ['gastly', 'haunter', 'misdreavus', 'gengar'],
      rule: { id: 'sabrina_focus', name: 'Bruma Espectral', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 5, name: 'Chuck', sprite: 'chuck', theme: 'fighting',
      tagline: 'Golpe de Isla Orquídea',
      team: ['tyrogue', 'primeape', 'poliwrath', 'hitmontop'],
      itemsByIdx: { 2: 'life-orb' },
      rule: { id: 'koga_toxic', name: 'Golpes Sucios', text: 'Sus golpes pueden envenenar.' },
    },
    {
      round: 6, name: 'Jasmine', sprite: 'jasmine', theme: 'steel',
      tagline: 'Muralla de Olivo',
      team: ['magnemite', 'magneton', 'skarmory', 'steelix', 'ampharos'],
      itemsByIdx: { 3: 'leftovers', 4: 'choice-scarf' },
      rule: { id: 'rock_wall', name: 'Pulso de Acero', text: 'Sus Pokémon reciben -12% daño.' },
    },
    {
      round: 7, name: 'Pryce', sprite: 'pryce', theme: 'ice',
      tagline: 'Frío de Caoba',
      team: ['swinub', 'sneasel', 'dewgong', 'piloswine', 'lapras'],
      itemsByIdx: { 2: 'choice-band', 3: 'leftovers' },
      rule: { id: 'sabrina_focus', name: 'Frío Preciso', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 8, name: 'Clair', sprite: 'clair', theme: 'dragon',
      tagline: 'Colmillo de Endrino',
      team: ['dratini', 'dragonair', 'dragonair', 'kingdra', 'gyarados'],
      itemsByIdx: { 1: 'eviolite', 3: 'focus-sash' },
      rule: { id: 'lance_champion', name: 'Linaje Dragón', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
    {
      round: 9, name: 'Lance', sprite: 'lance', theme: 'dragon',
      tagline: 'Campeón de Johto',
      team: ['gyarados', 'dragonair', 'dragonite', 'aerodactyl', 'charizard'],
      itemsByIdx: { 0: 'life-orb', 1: 'choice-band', 3: 'focus-sash' },
      rule: { id: 'lance_champion', name: 'Campeón', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
  ],
  3: [
    {
      round: 1, name: 'Roxanne', sprite: 'roxanne', theme: 'rock',
      tagline: 'Aula de Ciudad Férrica',
      team: ['geodude', 'nosepass'],
      rule: { id: 'rock_wall', name: 'Pizarra Roca', text: 'Sus Pokémon reciben -12% daño.' },
    },
    {
      round: 2, name: 'Brawly', sprite: 'brawly', theme: 'fighting',
      tagline: 'Ola de Pueblo Azuliza',
      team: ['machop', 'makuhita', 'meditite'],
      rule: { id: 'sabrina_focus', name: 'Marea Interior', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 3, name: 'Wattson', sprite: 'wattson', theme: 'electric',
      tagline: 'Central de Malvalona',
      team: ['voltorb', 'electrike', 'manectric'],
      itemsByIdx: { 2: 'choice-scarf' },
      rule: { id: 'surge_initiative', name: 'Interruptor', text: 'Sus Eléctricos atacan primero.' },
    },
    {
      round: 4, name: 'Flannery', sprite: 'flannery', theme: 'fire',
      tagline: 'Caldera de Lavacalda',
      team: ['numel', 'slugma', 'camerupt', 'torkoal'],
      rule: { id: 'blaine_overheat', name: 'Vapor Vivo', text: 'Sus Fuego ganan +18% Ataque.' },
    },
    {
      round: 5, name: 'Norman', sprite: 'norman', theme: 'normal',
      tagline: 'Examen de Petalia',
      team: ['spinda', 'linoone', 'vigoroth', 'slaking'],
      itemsByIdx: { 2: 'life-orb', 3: 'choice-band' },
      rule: { id: 'giovanni_boss', name: 'Ritmo Firme', text: 'Sus tanques ganan HP y defensa.' },
    },
    {
      round: 6, name: 'Winona', sprite: 'winona', theme: 'flying',
      tagline: 'Cielo de Arborada',
      team: ['taillow', 'tropius', 'pelipper', 'skarmory', 'altaria'],
      itemsByIdx: { 4: 'choice-scarf' },
      rule: { id: 'lance_champion', name: 'Vista Aérea', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
    {
      round: 7, name: 'Tate & Liza', sprite: 'tateandliza', theme: 'psychic',
      tagline: 'Órbita de Algaria',
      team: ['ralts', 'xatu', 'claydol', 'lunatone', 'solrock'],
      itemsByIdx: { 3: 'choice-scarf', 4: 'focus-sash' },
      rule: { id: 'sabrina_focus', name: 'Doble Sol', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 8, name: 'Wallace', sprite: 'wallace', theme: 'water',
      tagline: 'Ritual de Arrecípolis',
      team: ['lotad', 'whiscash', 'sealeo', 'seaking', 'milotic'],
      itemsByIdx: { 2: 'life-orb', 3: 'focus-sash', 4: 'leftovers' },
      rule: { id: 'misty_current', name: 'Marea Final', text: 'Sus Agua ganan +15% Vel.' },
    },
    {
      round: 9, name: 'Steven', sprite: 'steven', theme: 'steel',
      tagline: 'Campeón de Hoenn',
      team: ['aron', 'skarmory', 'claydol', 'aggron', 'metagross'],
      itemsByIdx: { 2: 'leftovers', 3: 'choice-band', 4: 'life-orb' },
      rule: { id: 'giovanni_boss', name: 'Campeón', text: 'Sus tanques ganan HP y defensa.' },
    },
  ],
  4: [
    {
      round: 1, name: 'Roark', sprite: 'roark', theme: 'rock',
      tagline: 'Mina de Pirita',
      team: ['geodude', 'cranidos'],
      rule: { id: 'rock_wall', name: 'Casco Minero', text: 'Sus Pokémon reciben -12% daño.' },
    },
    {
      round: 2, name: 'Gardenia', sprite: 'gardenia', theme: 'grass',
      tagline: 'Bosque de Vetusta',
      team: ['budew', 'turtwig', 'roselia'],
      rule: { id: 'erika_growth', name: 'Riego Vivo', text: 'Su equipo regenera 6% HP por ronda.' },
    },
    {
      round: 3, name: 'Maylene', sprite: 'maylene', theme: 'fighting',
      tagline: 'Dojo de Rocavelo',
      team: ['meditite', 'riolu', 'lucario'],
      itemsByIdx: { 2: 'choice-scarf' },
      rule: { id: 'sabrina_focus', name: 'Primer Paso', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 4, name: 'Wake', sprite: 'crasherwake', theme: 'water',
      tagline: 'Pantano de Pastoria',
      team: ['buizel', 'quagsire', 'gyarados', 'floatzel'],
      rule: { id: 'misty_current', name: 'Aguante Pantano', text: 'Sus Agua ganan +15% Vel.' },
    },
    {
      round: 5, name: 'Fantina', sprite: 'fantina', theme: 'ghost',
      tagline: 'Escenario de Corazón',
      team: ['duskull', 'drifblim', 'haunter', 'mismagius'],
      itemsByIdx: { 3: 'life-orb' },
      rule: { id: 'sabrina_focus', name: 'Danza Oscura', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 6, name: 'Byron', sprite: 'byron', theme: 'steel',
      tagline: 'Forja de Canal',
      team: ['bronzor', 'steelix', 'bastiodon', 'magnemite', 'bronzong'],
      itemsByIdx: { 1: 'leftovers', 2: 'choice-band' },
      rule: { id: 'rock_wall', name: 'Pulso de Mina', text: 'Sus Pokémon reciben -12% daño.' },
    },
    {
      round: 7, name: 'Candice', sprite: 'candice', theme: 'ice',
      tagline: 'Nieve de Puntaneva',
      team: ['snover', 'sneasel', 'piloswine', 'froslass', 'abomasnow'],
      itemsByIdx: { 2: 'life-orb', 3: 'leftovers' },
      rule: { id: 'sabrina_focus', name: 'Nieve Precisa', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 8, name: 'Volkner', sprite: 'volkner', theme: 'electric',
      tagline: 'Faro de Marina',
      team: ['shinx', 'jolteon', 'raichu', 'luxray', 'electivire'],
      itemsByIdx: { 1: 'choice-scarf', 3: 'eviolite', 4: 'life-orb' },
      rule: { id: 'surge_initiative', name: 'Circuito Maestro', text: 'Sus Eléctricos atacan primero.' },
    },
    {
      round: 9, name: 'Cynthia', sprite: 'cynthia', theme: 'dragon',
      tagline: 'Campeona de Sinnoh',
      team: ['spiritomb', 'roserade', 'lucario', 'milotic', 'garchomp'],
      itemsByIdx: { 2: 'choice-band', 3: 'leftovers', 4: 'life-orb' },
      rule: { id: 'lance_champion', name: 'Campeona', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
  ],
  5: [
    {
      round: 1, name: 'Trío Gres', sprite: 'cilan', theme: 'normal',
      tagline: 'Primer reto de Teselia',
      team: ['lillipup', 'pansage'],
      rule: { id: 'rock_wall', name: 'Orden Básico', text: 'Sus Pokémon reciben -12% daño.' },
    },
    {
      round: 2, name: 'Lenora', sprite: 'lenora', theme: 'normal',
      tagline: 'Museo de Ciudad Esmalte',
      team: ['patrat', 'herdier', 'watchog'],
      rule: { id: 'giovanni_boss', name: 'Lectura Firme', text: 'Sus tanques ganan HP y defensa.' },
    },
    {
      round: 3, name: 'Burgh', sprite: 'burgh', theme: 'bug',
      tagline: 'Galería de Porcelana',
      team: ['sewaddle', 'dwebble', 'whirlipede'],
      itemsByIdx: { 2: 'choice-band' },
      rule: { id: 'erika_growth', name: 'Trazo Vivo', text: 'Su equipo regenera 6% HP por ronda.' },
    },
    {
      round: 4, name: 'Elesa', sprite: 'elesa', theme: 'electric',
      tagline: 'Pasarela de Mayólica',
      team: ['blitzle', 'emolga', 'emolga', 'zebstrika'],
      itemsByIdx: { 3: 'choice-scarf' },
      rule: { id: 'surge_initiative', name: 'Show de Luces', text: 'Sus Eléctricos atacan primero.' },
    },
    {
      round: 5, name: 'Clay', sprite: 'clay', theme: 'ground',
      tagline: 'Mina del Driftveil',
      team: ['sandile', 'palpitoad', 'krokorok', 'excadrill'],
      itemsByIdx: { 1: 'leftovers', 3: 'life-orb' },
      rule: { id: 'giovanni_boss', name: 'Mano Dura', text: 'Sus tanques ganan HP y defensa.' },
    },
    {
      round: 6, name: 'Skyla', sprite: 'skyla', theme: 'flying',
      tagline: 'Pista de Loza',
      team: ['pidove', 'emolga', 'swoobat', 'unfezant', 'swanna'],
      itemsByIdx: { 3: 'choice-scarf', 4: 'life-orb' },
      rule: { id: 'lance_champion', name: 'Control Aéreo', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
    {
      round: 7, name: 'Brycen', sprite: 'brycen', theme: 'ice',
      tagline: 'Teatro de Teja',
      team: ['cubchoo', 'vanillish', 'cryogonal', 'beartic', 'vanilluxe'],
      itemsByIdx: { 3: 'choice-band', 4: 'focus-sash' },
      rule: { id: 'sabrina_focus', name: 'Escena Helada', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 8, name: 'Drayden', sprite: 'drayden', theme: 'dragon',
      tagline: 'Dragón de Caolín',
      team: ['axew', 'fraxure', 'druddigon', 'zweilous', 'haxorus'],
      itemsByIdx: { 1: 'eviolite', 4: 'life-orb' },
      rule: { id: 'lance_champion', name: 'Mandíbula Antigua', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
    {
      round: 9, name: 'Alder', sprite: 'alder', theme: 'bug',
      tagline: 'Campeón de Teselia',
      team: ['accelgor', 'bouffalant', 'druddigon', 'escavalier', 'volcarona'],
      itemsByIdx: { 1: 'choice-band', 3: 'leftovers', 4: 'life-orb' },
      rule: { id: 'sabrina_focus', name: 'Campeón', text: 'Su equipo gana crítico y esquiva.' },
    },
  ],
};

const LANES_BY_TEAM_SIZE = {
  1: [2],
  2: [0, 2],
  3: [0, 2, 4],
  4: [0, 1, 2, 4],
  5: [0, 1, 2, 3, 4],
};

function laneScore(species, laneIdx, trainerTheme = null) {
  const hp = species.stats.hp;
  const atk = species.stats.atk;
  const spd = species.stats.spd;
  const power = species.move.power;
  const stage = species.stage ?? 1;
  const offense = atk + power * 0.72 + stage * 8;
  const durability = hp + stage * 10;
  const themeBonus = trainerTheme && species.types.includes(trainerTheme) ? 8 : 0;
  const toughTypeBonus = species.types.some((type) => ['rock', 'steel', 'ground', 'water', 'normal'].includes(type)) ? 8 : 0;
  const pressureTypeBonus = species.types.some((type) => ['dragon', 'fire', 'fighting', 'psychic', 'dark'].includes(type)) ? 7 : 0;

  switch (laneIdx) {
    case 0:
      return durability * 1.35 + toughTypeBonus + themeBonus - spd * 0.05;
    case 1:
      return durability * 1.05 + toughTypeBonus * 1.4 + offense * 0.25 + themeBonus;
    case 2:
      return offense * 1.35 + themeBonus + pressureTypeBonus;
    case 3:
      return spd * 1.15 + offense * 0.6 + themeBonus;
    case 4:
      return offense * 1.1 + spd * 0.45 + stage * 12 + pressureTypeBonus + themeBonus;
    default:
      return offense + durability;
  }
}

function clampLane(idx) {
  return Math.max(0, Math.min(4, Number(idx) || 0));
}

/**
 * Returns battle slots for a trainer while preserving intentional board lanes.
 * Smaller teams do not get compacted into the first positions: a 2-mon leader
 * can still place a wall in FRONT and a damage threat in CORE.
 */
export function trainerBattleSlots(trainer) {
  if (!trainer) return [];
  if (Array.isArray(trainer.teamSlots) && trainer.teamSlots.length) {
    return trainer.teamSlots
      .map((slot, idx) => {
        const speciesId = slot?.speciesId;
        if (!SPECIES[speciesId]) return null;
        const boardIdx = clampLane(slot.boardIdx ?? idx);
        return {
          speciesId,
          item: slot.item ?? trainer.itemsByIdx?.[idx] ?? null,
          move: slot.move ?? null,
          boardIdx,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.boardIdx - b.boardIdx);
  }

  const entries = (trainer.team ?? [])
    .map((speciesId, originalIdx) => ({ speciesId, originalIdx, species: SPECIES[speciesId] }))
    .filter((entry) => entry.species)
    .slice(0, 5);
  const lanes = [...(LANES_BY_TEAM_SIZE[entries.length] ?? LANES_BY_TEAM_SIZE[5])];
  const assignments = [];

  while (entries.length && lanes.length) {
    let best = null;
    for (let entryIdx = 0; entryIdx < entries.length; entryIdx += 1) {
      for (let laneIdx = 0; laneIdx < lanes.length; laneIdx += 1) {
        const score = laneScore(entries[entryIdx].species, lanes[laneIdx], trainer.theme);
        if (!best || score > best.score) best = { score, entryIdx, laneIdx };
      }
    }
    const [entry] = entries.splice(best.entryIdx, 1);
    const [boardIdx] = lanes.splice(best.laneIdx, 1);
    assignments.push({
      speciesId: entry.speciesId,
      item: trainer.itemsByIdx?.[entry.originalIdx] ?? null,
      boardIdx,
    });
  }

  return assignments.sort((a, b) => a.boardIdx - b.boardIdx);
}

export function trainersForGeneration(generation = 1) {
  return TRAINERS_BY_GENERATION[generation] ?? TRAINERS;
}

export const TRAINER_SPRITE = (key) =>
  `https://play.pokemonshowdown.com/sprites/trainers/${key}.png`;

export const MAX_ROUND = TRAINERS.length;

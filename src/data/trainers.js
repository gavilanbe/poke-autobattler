// Gym leader / boss progression — one fixed encounter per round.
// Each entry defines the round number, the trainer sprite (Showdown CDN
// trainer key), a flavour tagline, and the team they bring (as species IDs).

/** @typedef {{
 *   round: number,
 *   name: string,
 *   sprite: string,           // PS trainer key
 *   tagline: string,
 *   theme: string,             // dominant type for flavour
 *   team: string[],            // species IDs (max 5)
 *   itemsByIdx?: Record<number, string>, // optional held items keyed by team idx
 *   rule?: { id: string, name: string, text: string },
 * }} Trainer */

/** @type {Trainer[]} */
export const TRAINERS = [
  {
    round: 1, name: 'Brock', sprite: 'brock', theme: 'rock',
    tagline: 'El Líder de Roca de Plateada',
    team: ['geodude', 'geodude'],
    rule: { id: 'rock_wall', name: 'Roca Viva', text: 'Sus Pokémon reciben -12% daño.' },
  },
  {
    round: 2, name: 'Misty', sprite: 'misty', theme: 'water',
    tagline: 'La Sirena de Celeste',
    team: ['magikarp', 'squirtle', 'squirtle'],
    rule: { id: 'misty_current', name: 'Corriente', text: 'Sus Agua ganan +15% Vel.' },
  },
  {
    round: 3, name: 'Lt. Surge', sprite: 'ltsurge', theme: 'electric',
    tagline: 'El Teniente Eléctrico',
    team: ['pikachu', 'pikachu', 'raichu'],
    itemsByIdx: { 2: 'choice-scarf' },
    rule: { id: 'surge_initiative', name: 'Alto Voltaje', text: 'Sus Eléctricos atacan primero.' },
  },
  {
    round: 4, name: 'Erika', sprite: 'erika', theme: 'grass',
    tagline: 'La Princesa Naturaleza',
    team: ['bulbasaur', 'ivysaur', 'caterpie', 'butterfree'],
    rule: { id: 'erika_growth', name: 'Jardín Vivo', text: 'Su equipo regenera 6% HP por ronda.' },
  },
  {
    round: 5, name: 'Koga', sprite: 'koga', theme: 'poison',
    tagline: 'El Maestro Ninja',
    team: ['gastly', 'haunter', 'rattata', 'bulbasaur', 'ivysaur'],
    itemsByIdx: { 1: 'life-orb' },
    rule: { id: 'koga_toxic', name: 'Técnica Tóxica', text: 'Sus golpes pueden envenenar.' },
  },
  {
    round: 6, name: 'Sabrina', sprite: 'sabrina', theme: 'psychic',
    tagline: 'La Maestra Psíquica',
    team: ['abra', 'kadabra', 'alakazam', 'gastly', 'snorlax'],
    itemsByIdx: { 2: 'choice-scarf' },
    rule: { id: 'sabrina_focus', name: 'Premonición', text: 'Su equipo gana crítico y esquiva.' },
  },
  {
    round: 7, name: 'Blaine', sprite: 'blaine', theme: 'fire',
    tagline: 'El Quemador',
    team: ['vulpix', 'ninetales', 'charmander', 'charmeleon', 'pidgeot'],
    itemsByIdx: { 3: 'choice-band' },
    rule: { id: 'blaine_overheat', name: 'Sobrecalentar', text: 'Sus Fuego ganan +18% Ataque.' },
  },
  {
    round: 8, name: 'Giovanni', sprite: 'giovanni', theme: 'ground',
    tagline: 'El Jefe del Team Rocket',
    team: ['sandshrew', 'sandslash', 'graveler', 'golem', 'onix'],
    itemsByIdx: { 3: 'leftovers', 4: 'eviolite' },
    rule: { id: 'giovanni_boss', name: 'Jefe Final', text: 'Sus tanques ganan HP y defensa.' },
  },
  {
    round: 9, name: 'Lance', sprite: 'lance', theme: 'dragon',
    tagline: 'Campeón de los Dragones',
    team: ['dratini', 'dragonair', 'dragonite', 'gyarados', 'charizard'],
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
      team: ['hoothoot', 'sentret'],
      rule: { id: 'rock_wall', name: 'Nido Alto', text: 'Su apertura aguanta -12% daño.' },
    },
    {
      round: 2, name: 'Bugsy', sprite: 'bugsy', theme: 'bug',
      tagline: 'Ritmo del Encinar',
      team: ['sentret', 'hoothoot', 'chikorita'],
      rule: { id: 'misty_current', name: 'Patrulla Verde', text: 'Sus Agua ganan +15% Vel.' },
    },
    {
      round: 3, name: 'Whitney', sprite: 'whitney', theme: 'normal',
      tagline: 'La presión rosa de Trigal',
      team: ['sentret', 'furret', 'mareep'],
      itemsByIdx: { 1: 'choice-band' },
      rule: { id: 'surge_initiative', name: 'Salida Flash', text: 'Sus Eléctricos atacan primero.' },
    },
    {
      round: 4, name: 'Morty', sprite: 'morty', theme: 'ghost',
      tagline: 'Niebla de Ciudad Iris',
      team: ['hoothoot', 'noctowl', 'flaaffy', 'wooper'],
      rule: { id: 'erika_growth', name: 'Bruma Curativa', text: 'Su equipo regenera 6% HP por ronda.' },
    },
    {
      round: 5, name: 'Chuck', sprite: 'chuck', theme: 'fighting',
      tagline: 'Golpe de Isla Orquídea',
      team: ['quilava', 'croconaw', 'furret', 'mareep', 'wooper'],
      itemsByIdx: { 1: 'life-orb' },
      rule: { id: 'koga_toxic', name: 'Golpes Sucios', text: 'Sus golpes pueden envenenar.' },
    },
    {
      round: 6, name: 'Jasmine', sprite: 'jasmine', theme: 'steel',
      tagline: 'Muralla de Olivo',
      team: ['flaaffy', 'ampharos', 'quagsire', 'bayleef', 'noctowl'],
      itemsByIdx: { 1: 'leftovers' },
      rule: { id: 'sabrina_focus', name: 'Pulso de Acero', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 7, name: 'Pryce', sprite: 'pryce', theme: 'ice',
      tagline: 'Frío de Caoba',
      team: ['croconaw', 'feraligatr', 'quagsire', 'typhlosion', 'meganium'],
      itemsByIdx: { 1: 'choice-band', 3: 'life-orb' },
      rule: { id: 'blaine_overheat', name: 'Deshielo', text: 'Sus Fuego ganan +18% Ataque.' },
    },
    {
      round: 8, name: 'Clair', sprite: 'clair', theme: 'dragon',
      tagline: 'Colmillo de Endrino',
      team: ['larvitar', 'pupitar', 'feraligatr', 'ampharos', 'typhlosion'],
      itemsByIdx: { 1: 'eviolite', 2: 'choice-band', 4: 'focus-sash' },
      rule: { id: 'giovanni_boss', name: 'Linaje Dragón', text: 'Sus tanques ganan HP y defensa.' },
    },
    {
      round: 9, name: 'Lance', sprite: 'lance', theme: 'dragon',
      tagline: 'Campeón de Johto',
      team: ['tyranitar', 'feraligatr', 'meganium', 'typhlosion', 'ampharos'],
      itemsByIdx: { 0: 'life-orb', 1: 'choice-band', 3: 'focus-sash' },
      rule: { id: 'lance_champion', name: 'Campeón', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
  ],
  3: [
    {
      round: 1, name: 'Roxanne', sprite: 'roxanne', theme: 'rock',
      tagline: 'Aula de Ciudad Férrica',
      team: ['zigzagoon', 'taillow'],
      rule: { id: 'rock_wall', name: 'Pizarra Roca', text: 'Sus Pokémon reciben -12% daño.' },
    },
    {
      round: 2, name: 'Brawly', sprite: 'brawly', theme: 'fighting',
      tagline: 'Ola de Pueblo Azuliza',
      team: ['torchic', 'zigzagoon', 'ralts'],
      rule: { id: 'misty_current', name: 'Marea Surf', text: 'Sus Agua ganan +15% Vel.' },
    },
    {
      round: 3, name: 'Wattson', sprite: 'wattson', theme: 'electric',
      tagline: 'Central de Malvalona',
      team: ['taillow', 'linoone', 'ralts'],
      itemsByIdx: { 1: 'choice-scarf' },
      rule: { id: 'surge_initiative', name: 'Interruptor', text: 'Sus Eléctricos atacan primero.' },
    },
    {
      round: 4, name: 'Flannery', sprite: 'flannery', theme: 'fire',
      tagline: 'Caldera de Lavacalda',
      team: ['combusken', 'marshtomp', 'grovyle', 'taillow'],
      rule: { id: 'erika_growth', name: 'Vapor Vivo', text: 'Su equipo regenera 6% HP por ronda.' },
    },
    {
      round: 5, name: 'Norman', sprite: 'norman', theme: 'normal',
      tagline: 'Examen de Petalia',
      team: ['linoone', 'swellow', 'kirlia', 'marshtomp', 'treecko'],
      itemsByIdx: { 0: 'life-orb', 1: 'choice-band' },
      rule: { id: 'koga_toxic', name: 'Ritmo Firme', text: 'Sus golpes pueden envenenar.' },
    },
    {
      round: 6, name: 'Winona', sprite: 'winona', theme: 'flying',
      tagline: 'Cielo de Arborada',
      team: ['swellow', 'grovyle', 'combusken', 'swampert', 'ralts'],
      itemsByIdx: { 0: 'choice-scarf' },
      rule: { id: 'sabrina_focus', name: 'Vista Aérea', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 7, name: 'Tate & Liza', sprite: 'tateandliza', theme: 'psychic',
      tagline: 'Órbita de Algaria',
      team: ['kirlia', 'gardevoir', 'vibrava', 'swellow', 'sceptile'],
      itemsByIdx: { 1: 'choice-scarf', 2: 'eviolite' },
      rule: { id: 'blaine_overheat', name: 'Doble Sol', text: 'Sus Fuego ganan +18% Ataque.' },
    },
    {
      round: 8, name: 'Wallace', sprite: 'wallace', theme: 'water',
      tagline: 'Ritual de Arrecípolis',
      team: ['swampert', 'sceptile', 'blaziken', 'flygon', 'gardevoir'],
      itemsByIdx: { 0: 'leftovers', 2: 'life-orb', 3: 'focus-sash' },
      rule: { id: 'giovanni_boss', name: 'Marea Final', text: 'Sus tanques ganan HP y defensa.' },
    },
    {
      round: 9, name: 'Steven', sprite: 'steven', theme: 'steel',
      tagline: 'Campeón de Hoenn',
      team: ['flygon', 'swampert', 'sceptile', 'blaziken', 'gardevoir'],
      itemsByIdx: { 0: 'life-orb', 1: 'leftovers', 3: 'choice-band' },
      rule: { id: 'lance_champion', name: 'Campeón', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
  ],
  4: [
    {
      round: 1, name: 'Roark', sprite: 'roark', theme: 'rock',
      tagline: 'Mina de Pirita',
      team: ['bidoof', 'starly'],
      rule: { id: 'rock_wall', name: 'Casco Minero', text: 'Sus Pokémon reciben -12% daño.' },
    },
    {
      round: 2, name: 'Gardenia', sprite: 'gardenia', theme: 'grass',
      tagline: 'Bosque de Vetusta',
      team: ['turtwig', 'bidoof', 'shinx'],
      rule: { id: 'misty_current', name: 'Riego Vivo', text: 'Sus Agua ganan +15% Vel.' },
    },
    {
      round: 3, name: 'Maylene', sprite: 'maylene', theme: 'fighting',
      tagline: 'Dojo de Rocavelo',
      team: ['chimchar', 'staravia', 'luxio'],
      itemsByIdx: { 2: 'choice-scarf' },
      rule: { id: 'surge_initiative', name: 'Primer Paso', text: 'Sus Eléctricos atacan primero.' },
    },
    {
      round: 4, name: 'Wake', sprite: 'crasherwake', theme: 'water',
      tagline: 'Pantano de Pastoria',
      team: ['piplup', 'prinplup', 'bibarel', 'grotle'],
      rule: { id: 'erika_growth', name: 'Aguante Pantano', text: 'Su equipo regenera 6% HP por ronda.' },
    },
    {
      round: 5, name: 'Fantina', sprite: 'fantina', theme: 'ghost',
      tagline: 'Escenario de Corazón',
      team: ['luxio', 'staravia', 'monferno', 'grotle', 'gabite'],
      itemsByIdx: { 2: 'life-orb', 4: 'eviolite' },
      rule: { id: 'koga_toxic', name: 'Danza Oscura', text: 'Sus golpes pueden envenenar.' },
    },
    {
      round: 6, name: 'Byron', sprite: 'byron', theme: 'steel',
      tagline: 'Forja de Canal',
      team: ['prinplup', 'empoleon', 'luxray', 'staraptor', 'grotle'],
      itemsByIdx: { 1: 'leftovers', 2: 'choice-band' },
      rule: { id: 'sabrina_focus', name: 'Pulso de Mina', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 7, name: 'Candice', sprite: 'candice', theme: 'ice',
      tagline: 'Nieve de Puntaneva',
      team: ['torterra', 'infernape', 'empoleon', 'luxray', 'gible'],
      itemsByIdx: { 1: 'life-orb', 2: 'leftovers' },
      rule: { id: 'blaine_overheat', name: 'Chispa Invernal', text: 'Sus Fuego ganan +18% Ataque.' },
    },
    {
      round: 8, name: 'Volkner', sprite: 'volkner', theme: 'electric',
      tagline: 'Faro de Marina',
      team: ['luxray', 'staraptor', 'gabite', 'infernape', 'empoleon'],
      itemsByIdx: { 0: 'choice-scarf', 2: 'eviolite', 3: 'life-orb' },
      rule: { id: 'giovanni_boss', name: 'Circuito Maestro', text: 'Sus tanques ganan HP y defensa.' },
    },
    {
      round: 9, name: 'Cynthia', sprite: 'cynthia', theme: 'dragon',
      tagline: 'Campeona de Sinnoh',
      team: ['garchomp', 'torterra', 'infernape', 'empoleon', 'luxray'],
      itemsByIdx: { 0: 'life-orb', 2: 'choice-band', 3: 'leftovers' },
      rule: { id: 'lance_champion', name: 'Campeona', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
  ],
  5: [
    {
      round: 1, name: 'Cheren', sprite: 'cheren', theme: 'normal',
      tagline: 'Clase de Engobe',
      team: ['patrat', 'pidove'],
      rule: { id: 'rock_wall', name: 'Orden Básico', text: 'Sus Pokémon reciben -12% daño.' },
    },
    {
      round: 2, name: 'Roxie', sprite: 'roxie', theme: 'poison',
      tagline: 'Bajo de Hormigón',
      team: ['tepig', 'patrat', 'blitzle'],
      rule: { id: 'misty_current', name: 'Riff Rápido', text: 'Sus Agua ganan +15% Vel.' },
    },
    {
      round: 3, name: 'Burgh', sprite: 'burgh', theme: 'bug',
      tagline: 'Galería de Porcelana',
      team: ['snivy', 'pidove', 'watchog'],
      itemsByIdx: { 2: 'choice-band' },
      rule: { id: 'surge_initiative', name: 'Trazo Relámpago', text: 'Sus Eléctricos atacan primero.' },
    },
    {
      round: 4, name: 'Elesa', sprite: 'elesa', theme: 'electric',
      tagline: 'Pasarela de Mayólica',
      team: ['blitzle', 'zebstrika', 'dewott', 'servine'],
      itemsByIdx: { 1: 'choice-scarf' },
      rule: { id: 'erika_growth', name: 'Show de Luces', text: 'Su equipo regenera 6% HP por ronda.' },
    },
    {
      round: 5, name: 'Clay', sprite: 'clay', theme: 'ground',
      tagline: 'Mina del Driftveil',
      team: ['pignite', 'watchog', 'tranquill', 'oshawott', 'blitzle'],
      itemsByIdx: { 0: 'life-orb', 1: 'leftovers' },
      rule: { id: 'koga_toxic', name: 'Mano Dura', text: 'Sus golpes pueden envenenar.' },
    },
    {
      round: 6, name: 'Skyla', sprite: 'skyla', theme: 'flying',
      tagline: 'Pista de Loza',
      team: ['tranquill', 'unfezant', 'zebstrika', 'servine', 'dewott'],
      itemsByIdx: { 1: 'choice-scarf', 2: 'life-orb' },
      rule: { id: 'sabrina_focus', name: 'Control Aéreo', text: 'Su equipo gana crítico y esquiva.' },
    },
    {
      round: 7, name: 'Brycen', sprite: 'brycen', theme: 'ice',
      tagline: 'Teatro de Teja',
      team: ['samurott', 'emboar', 'serperior', 'zebstrika', 'watchog'],
      itemsByIdx: { 0: 'leftovers', 1: 'choice-band' },
      rule: { id: 'blaine_overheat', name: 'Escena Ardiente', text: 'Sus Fuego ganan +18% Ataque.' },
    },
    {
      round: 8, name: 'Drayden', sprite: 'drayden', theme: 'dragon',
      tagline: 'Dragón de Caolín',
      team: ['axew', 'fraxure', 'haxorus', 'samurott', 'emboar'],
      itemsByIdx: { 1: 'eviolite', 2: 'life-orb', 4: 'choice-band' },
      rule: { id: 'giovanni_boss', name: 'Mandíbula Antigua', text: 'Sus tanques ganan HP y defensa.' },
    },
    {
      round: 9, name: 'Alder', sprite: 'alder', theme: 'bug',
      tagline: 'Campeón de Teselia',
      team: ['haxorus', 'serperior', 'emboar', 'samurott', 'unfezant'],
      itemsByIdx: { 0: 'life-orb', 1: 'choice-scarf', 2: 'choice-band', 3: 'leftovers' },
      rule: { id: 'lance_champion', name: 'Campeón', text: 'Dragones y Voladores ganan Ataque y Vel.' },
    },
  ],
};

export function trainersForGeneration(generation = 1) {
  return TRAINERS_BY_GENERATION[generation] ?? TRAINERS;
}

export const TRAINER_SPRITE = (key) =>
  `https://play.pokemonshowdown.com/sprites/trainers/${key}.png`;

export const MAX_ROUND = TRAINERS.length;

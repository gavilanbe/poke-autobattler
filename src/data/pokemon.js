import { EFFECT, effectiveness } from './types.js';

// Pokémon roster — draftable evolution lines plus trainer-only bosses.
// Each entry uses the Pokémon Showdown lowercase species ID as key.
//
// Mechanic: buying copies of an evolutionary line fills an evolution meter.
// Copy requirements are economy-tuned from the line's rarity and final power:
// cheap tempo lines evolve quickly, premium payoffs and legendary-tier lines
// ask for more commitment.
//
// Rarity controls when a base form first appears in the shop. Evolved
// forms are not buyable directly — you reach them via merging.

/** @typedef {{name:string,type:string,power:number}} Move */
/** @typedef {{
 *   name: string,
 *   types: string[],
 *   stats: { hp: number, atk: number, spd: number },
 *   move: Move,
 *   evolvesTo: string | null,
 *   stage: 1 | 2 | 3,
 *   rarity?: 1 | 2 | 3 | 4 | 5,
 * }} Species */

/** @type {Record<string, Species>} */
export const SPECIES = {
  // ── Bug line: weak start, strong payoff ───────────────────────────────
  caterpie:    { name: 'Caterpie',   types: ['bug'],            stats: { hp: 35, atk: 18, spd: 35 }, move: { name: 'Tackle',      type: 'normal', power: 18 }, evolvesTo: 'metapod',    stage: 1, rarity: 1 },
  metapod:     { name: 'Metapod',    types: ['bug'],            stats: { hp: 60, atk: 22, spd: 25 }, move: { name: 'Harden',      type: 'normal', power: 12 }, evolvesTo: 'butterfree', stage: 2 },
  butterfree:  { name: 'Butterfree', types: ['bug', 'flying'],  stats: { hp: 75, atk: 50, spd: 70 }, move: { name: 'Bug Buzz',    type: 'bug',    power: 55 }, evolvesTo: null,         stage: 3 },

  // ── Pidgey line ──────────────────────────────────────────────────────
  pidgey:      { name: 'Pidgey',     types: ['normal', 'flying'], stats: { hp: 40, atk: 28, spd: 50 }, move: { name: 'Quick Attack', type: 'normal', power: 22 }, evolvesTo: 'pidgeotto', stage: 1, rarity: 1 },
  pidgeotto:   { name: 'Pidgeotto',  types: ['normal', 'flying'], stats: { hp: 60, atk: 45, spd: 65 }, move: { name: 'Wing Attack',  type: 'flying', power: 38 }, evolvesTo: 'pidgeot',  stage: 2 },
  pidgeot:     { name: 'Pidgeot',    types: ['normal', 'flying'], stats: { hp: 85, atk: 65, spd: 85 }, move: { name: 'Drill Peck',   type: 'flying', power: 60 }, evolvesTo: null,        stage: 3 },

  // ── Rattata line ─────────────────────────────────────────────────────
  rattata:     { name: 'Rattata',    types: ['normal'],         stats: { hp: 38, atk: 30, spd: 55 }, move: { name: 'Bite',        type: 'dark',   power: 22 }, evolvesTo: 'raticate',   stage: 1, rarity: 1 },
  raticate:    { name: 'Raticate',   types: ['normal'],         stats: { hp: 65, atk: 55, spd: 75 }, move: { name: 'Hyper Fang',  type: 'normal', power: 50 }, evolvesTo: null,         stage: 2 },

  // ── Magikarp → Gyarados (huge payoff) ────────────────────────────────
  magikarp:    { name: 'Magikarp',   types: ['water'],          stats: { hp: 30, atk: 8,  spd: 50 }, move: { name: 'Splash',      type: 'normal', power: 5  }, evolvesTo: 'gyarados',   stage: 1, rarity: 1 },
  gyarados:    { name: 'Gyarados',   types: ['water', 'flying'], stats: { hp: 95, atk: 80, spd: 70 }, move: { name: 'Hydro Pump', type: 'water',  power: 75 }, evolvesTo: null,         stage: 3 },

  // ── Bulbasaur line ───────────────────────────────────────────────────
  bulbasaur:   { name: 'Bulbasaur',  types: ['grass', 'poison'], stats: { hp: 45, atk: 32, spd: 45 }, move: { name: 'Vine Whip',   type: 'grass',  power: 28 }, evolvesTo: 'ivysaur',  stage: 1, rarity: 2 },
  ivysaur:     { name: 'Ivysaur',    types: ['grass', 'poison'], stats: { hp: 60, atk: 48, spd: 60 }, move: { name: 'Razor Leaf',  type: 'grass',  power: 42 }, evolvesTo: 'venusaur', stage: 2 },
  venusaur:    { name: 'Venusaur',   types: ['grass', 'poison'], stats: { hp: 85, atk: 70, spd: 80 }, move: { name: 'Solar Beam',  type: 'grass',  power: 65 }, evolvesTo: null,        stage: 3 },

  // ── Charmander line ──────────────────────────────────────────────────
  charmander:  { name: 'Charmander', types: ['fire'],           stats: { hp: 40, atk: 35, spd: 55 }, move: { name: 'Ember',       type: 'fire',   power: 28 }, evolvesTo: 'charmeleon', stage: 1, rarity: 2 },
  charmeleon:  { name: 'Charmeleon', types: ['fire'],           stats: { hp: 60, atk: 52, spd: 70 }, move: { name: 'Flame Wheel', type: 'fire',   power: 45 }, evolvesTo: 'charizard',  stage: 2 },
  charizard:   { name: 'Charizard',  types: ['fire', 'flying'], stats: { hp: 85, atk: 75, spd: 85 }, move: { name: 'Flamethrower', type: 'fire',  power: 68 }, evolvesTo: null,         stage: 3 },

  // ── Squirtle line ────────────────────────────────────────────────────
  squirtle:    { name: 'Squirtle',   types: ['water'],          stats: { hp: 45, atk: 32, spd: 40 }, move: { name: 'Water Gun',   type: 'water',  power: 28 }, evolvesTo: 'wartortle',  stage: 1, rarity: 2 },
  wartortle:   { name: 'Wartortle',  types: ['water'],          stats: { hp: 65, atk: 48, spd: 55 }, move: { name: 'Bubble Beam', type: 'water',  power: 42 }, evolvesTo: 'blastoise',  stage: 2 },
  blastoise:   { name: 'Blastoise',  types: ['water'],          stats: { hp: 90, atk: 70, spd: 70 }, move: { name: 'Hydro Pump',  type: 'water',  power: 65 }, evolvesTo: null,         stage: 3 },

  // ── Pikachu line ─────────────────────────────────────────────────────
  pikachu:     { name: 'Pikachu',    types: ['electric'],       stats: { hp: 40, atk: 38, spd: 75 }, move: { name: 'Thunder Shock', type: 'electric', power: 30 }, evolvesTo: 'raichu', stage: 1, rarity: 2 },
  raichu:      { name: 'Raichu',     types: ['electric'],       stats: { hp: 70, atk: 65, spd: 90 }, move: { name: 'Thunderbolt',   type: 'electric', power: 60 }, evolvesTo: null,     stage: 2 },

  // ── Vulpix line ──────────────────────────────────────────────────────
  vulpix:      { name: 'Vulpix',     types: ['fire'],           stats: { hp: 42, atk: 30, spd: 60 }, move: { name: 'Ember',       type: 'fire',   power: 26 }, evolvesTo: 'ninetales',  stage: 1, rarity: 2 },
  ninetales:   { name: 'Ninetales',  types: ['fire'],           stats: { hp: 75, atk: 55, spd: 85 }, move: { name: 'Fire Blast',  type: 'fire',   power: 62 }, evolvesTo: null,         stage: 2 },

  // ── Geodude line ─────────────────────────────────────────────────────
  geodude:     { name: 'Geodude',    types: ['rock', 'ground'], stats: { hp: 50, atk: 38, spd: 25 }, move: { name: 'Rock Throw',  type: 'rock',   power: 30 }, evolvesTo: 'graveler',   stage: 1, rarity: 2 },
  graveler:    { name: 'Graveler',   types: ['rock', 'ground'], stats: { hp: 70, atk: 55, spd: 35 }, move: { name: 'Magnitude',   type: 'ground', power: 48 }, evolvesTo: 'golem',      stage: 2 },
  golem:       { name: 'Golem',      types: ['rock', 'ground'], stats: { hp: 95, atk: 75, spd: 50 }, move: { name: 'Earthquake',  type: 'ground', power: 70 }, evolvesTo: null,         stage: 3 },

  // ── Machop line ──────────────────────────────────────────────────────
  machop:      { name: 'Machop',     types: ['fighting'],       stats: { hp: 50, atk: 40, spd: 40 }, move: { name: 'Karate Chop', type: 'fighting', power: 30 }, evolvesTo: 'machoke',  stage: 1, rarity: 2 },
  machoke:     { name: 'Machoke',    types: ['fighting'],       stats: { hp: 70, atk: 58, spd: 50 }, move: { name: 'Cross Chop',  type: 'fighting', power: 48 }, evolvesTo: 'machamp',  stage: 2 },
  machamp:     { name: 'Machamp',    types: ['fighting'],       stats: { hp: 95, atk: 80, spd: 60 }, move: { name: 'Dynamic Punch', type: 'fighting', power: 70 }, evolvesTo: null,     stage: 3 },

  // ── Sandshrew line ───────────────────────────────────────────────────
  sandshrew:   { name: 'Sandshrew',  types: ['ground'],         stats: { hp: 50, atk: 38, spd: 40 }, move: { name: 'Sand Attack', type: 'ground', power: 26 }, evolvesTo: 'sandslash', stage: 1, rarity: 3 },
  sandslash:   { name: 'Sandslash',  types: ['ground'],         stats: { hp: 75, atk: 60, spd: 65 }, move: { name: 'Slash',       type: 'normal', power: 50 }, evolvesTo: null,         stage: 2 },

  // ── Abra line ────────────────────────────────────────────────────────
  abra:        { name: 'Abra',       types: ['psychic'],        stats: { hp: 25, atk: 25, spd: 90 }, move: { name: 'Confusion',   type: 'psychic', power: 28 }, evolvesTo: 'kadabra',   stage: 1, rarity: 3 },
  kadabra:     { name: 'Kadabra',    types: ['psychic'],        stats: { hp: 45, atk: 50, spd: 105 }, move: { name: 'Psybeam',    type: 'psychic', power: 48 }, evolvesTo: 'alakazam',  stage: 2 },
  alakazam:    { name: 'Alakazam',   types: ['psychic'],        stats: { hp: 65, atk: 75, spd: 120 }, move: { name: 'Psychic',    type: 'psychic', power: 70 }, evolvesTo: null,        stage: 3 },

  // ── Gastly line ──────────────────────────────────────────────────────
  gastly:      { name: 'Gastly',     types: ['ghost', 'poison'], stats: { hp: 30, atk: 35, spd: 80 }, move: { name: 'Lick',       type: 'ghost',  power: 25 }, evolvesTo: 'haunter',   stage: 1, rarity: 3 },
  haunter:     { name: 'Haunter',    types: ['ghost', 'poison'], stats: { hp: 50, atk: 55, spd: 95 }, move: { name: 'Shadow Ball', type: 'ghost', power: 48 }, evolvesTo: 'gengar',    stage: 2 },
  gengar:      { name: 'Gengar',     types: ['ghost', 'poison'], stats: { hp: 70, atk: 80, spd: 110 }, move: { name: 'Shadow Ball', type: 'ghost', power: 70 }, evolvesTo: null,        stage: 3 },

  // ── Eevee → Vaporeon (single branch) ────────────────────────────────
  eevee:       { name: 'Eevee',      types: ['normal'],         stats: { hp: 55, atk: 35, spd: 55 }, move: { name: 'Tackle',      type: 'normal', power: 26 }, evolvesTo: 'vaporeon',   stage: 1, rarity: 3 },
  vaporeon:    { name: 'Vaporeon',   types: ['water'],          stats: { hp: 100, atk: 60, spd: 65 }, move: { name: 'Surf',       type: 'water',  power: 60 }, evolvesTo: null,         stage: 2 },

  // ── Standalones (no evolution) ──────────────────────────────────────
  onix:        { name: 'Onix',       types: ['rock', 'ground'], stats: { hp: 80, atk: 45, spd: 70 }, move: { name: 'Rock Slide',  type: 'rock',   power: 50 }, evolvesTo: null,         stage: 1, rarity: 4 },
  snorlax:     { name: 'Snorlax',    types: ['normal'],         stats: { hp: 110, atk: 70, spd: 30 }, move: { name: 'Body Slam',  type: 'normal', power: 60 }, evolvesTo: null,         stage: 1, rarity: 4 },
  lapras:      { name: 'Lapras',     types: ['water', 'ice'],   stats: { hp: 95, atk: 60, spd: 60 }, move: { name: 'Ice Beam',    type: 'ice',    power: 60 }, evolvesTo: null,         stage: 1, rarity: 4 },

  // ── Dratini line (legendary) ─────────────────────────────────────────
  dratini:     { name: 'Dratini',    types: ['dragon'],         stats: { hp: 50, atk: 38, spd: 60 }, move: { name: 'Wrap',        type: 'normal', power: 25 }, evolvesTo: 'dragonair',  stage: 1, rarity: 5 },
  dragonair:   { name: 'Dragonair',  types: ['dragon'],         stats: { hp: 70, atk: 55, spd: 75 }, move: { name: 'Dragon Rage', type: 'dragon', power: 50 }, evolvesTo: 'dragonite',  stage: 2 },
  dragonite:   { name: 'Dragonite',  types: ['dragon', 'flying'], stats: { hp: 100, atk: 90, spd: 80 }, move: { name: 'Outrage',  type: 'dragon', power: 75 }, evolvesTo: null,         stage: 3 },

  // ── Gen 2 mirror pool ────────────────────────────────────────────────
  chikorita:   { name: 'Chikorita',  types: ['grass'],          stats: { hp: 45, atk: 31, spd: 43 }, move: { name: 'Vine Whip',   type: 'grass', power: 27 }, evolvesTo: 'bayleef',    stage: 1, rarity: 2 },
  bayleef:     { name: 'Bayleef',    types: ['grass'],          stats: { hp: 62, atk: 47, spd: 56 }, move: { name: 'Razor Leaf',  type: 'grass', power: 42 }, evolvesTo: 'meganium',   stage: 2 },
  meganium:    { name: 'Meganium',   types: ['grass'],          stats: { hp: 88, atk: 68, spd: 78 }, move: { name: 'Petal Dance', type: 'grass', power: 64 }, evolvesTo: null,         stage: 3 },
  cyndaquil:   { name: 'Cyndaquil',  types: ['fire'],           stats: { hp: 39, atk: 36, spd: 58 }, move: { name: 'Ember',       type: 'fire', power: 28 }, evolvesTo: 'quilava',     stage: 1, rarity: 2 },
  quilava:     { name: 'Quilava',    types: ['fire'],           stats: { hp: 58, atk: 53, spd: 72 }, move: { name: 'Flame Wheel', type: 'fire', power: 45 }, evolvesTo: 'typhlosion',  stage: 2 },
  typhlosion:  { name: 'Typhlosion', types: ['fire'],           stats: { hp: 84, atk: 76, spd: 87 }, move: { name: 'Eruption',    type: 'fire', power: 68 }, evolvesTo: null,         stage: 3 },
  totodile:    { name: 'Totodile',   types: ['water'],          stats: { hp: 45, atk: 34, spd: 42 }, move: { name: 'Water Gun',   type: 'water', power: 28 }, evolvesTo: 'croconaw',   stage: 1, rarity: 2 },
  croconaw:    { name: 'Croconaw',   types: ['water'],          stats: { hp: 66, atk: 51, spd: 56 }, move: { name: 'Bubble Beam', type: 'water', power: 42 }, evolvesTo: 'feraligatr', stage: 2 },
  feraligatr:  { name: 'Feraligatr', types: ['water'],          stats: { hp: 91, atk: 73, spd: 72 }, move: { name: 'Aqua Tail',   type: 'water', power: 65 }, evolvesTo: null,         stage: 3 },
  sentret:     { name: 'Sentret',    types: ['normal'],         stats: { hp: 38, atk: 29, spd: 54 }, move: { name: 'Quick Attack', type: 'normal', power: 22 }, evolvesTo: 'furret',    stage: 1, rarity: 1 },
  furret:      { name: 'Furret',     types: ['normal'],         stats: { hp: 66, atk: 54, spd: 76 }, move: { name: 'Slam',        type: 'normal', power: 50 }, evolvesTo: null,         stage: 2 },
  hoothoot:    { name: 'Hoothoot',   types: ['normal', 'flying'], stats: { hp: 40, atk: 27, spd: 50 }, move: { name: 'Peck',      type: 'flying', power: 22 }, evolvesTo: 'noctowl',    stage: 1, rarity: 1 },
  noctowl:     { name: 'Noctowl',    types: ['normal', 'flying'], stats: { hp: 86, atk: 56, spd: 70 }, move: { name: 'Air Slash', type: 'flying', power: 58 }, evolvesTo: null,         stage: 2 },
  mareep:      { name: 'Mareep',     types: ['electric'],       stats: { hp: 42, atk: 37, spd: 60 }, move: { name: 'Thunder Shock', type: 'electric', power: 30 }, evolvesTo: 'flaaffy', stage: 1, rarity: 2 },
  flaaffy:     { name: 'Flaaffy',    types: ['electric'],       stats: { hp: 64, atk: 54, spd: 69 }, move: { name: 'Spark',       type: 'electric', power: 45 }, evolvesTo: 'ampharos', stage: 2 },
  ampharos:    { name: 'Ampharos',   types: ['electric'],       stats: { hp: 88, atk: 76, spd: 84 }, move: { name: 'Thunderbolt', type: 'electric', power: 64 }, evolvesTo: null,       stage: 3 },
  wooper:      { name: 'Wooper',     types: ['water', 'ground'], stats: { hp: 52, atk: 37, spd: 30 }, move: { name: 'Mud Shot',   type: 'ground', power: 29 }, evolvesTo: 'quagsire',   stage: 1, rarity: 3 },
  quagsire:    { name: 'Quagsire',   types: ['water', 'ground'], stats: { hp: 92, atk: 64, spd: 52 }, move: { name: 'Earth Power', type: 'ground', power: 62 }, evolvesTo: null,        stage: 2 },
  larvitar:    { name: 'Larvitar',   types: ['rock', 'ground'], stats: { hp: 52, atk: 39, spd: 58 }, move: { name: 'Rock Throw',  type: 'rock', power: 30 }, evolvesTo: 'pupitar',      stage: 1, rarity: 5 },
  pupitar:     { name: 'Pupitar',    types: ['rock', 'ground'], stats: { hp: 72, atk: 58, spd: 72 }, move: { name: 'Rock Slide',  type: 'rock', power: 50 }, evolvesTo: 'tyranitar',    stage: 2 },
  tyranitar:   { name: 'Tyranitar',  types: ['rock', 'dark'],   stats: { hp: 102, atk: 90, spd: 82 }, move: { name: 'Stone Edge', type: 'rock', power: 75 }, evolvesTo: null,           stage: 3 },

  // ── Gen 3 mirror pool ────────────────────────────────────────────────
  treecko:     { name: 'Treecko',    types: ['grass'],          stats: { hp: 40, atk: 33, spd: 58 }, move: { name: 'Absorb',      type: 'grass', power: 27 }, evolvesTo: 'grovyle',    stage: 1, rarity: 2 },
  grovyle:     { name: 'Grovyle',    types: ['grass'],          stats: { hp: 58, atk: 50, spd: 76 }, move: { name: 'Leaf Blade',  type: 'grass', power: 45 }, evolvesTo: 'sceptile',   stage: 2 },
  sceptile:    { name: 'Sceptile',   types: ['grass'],          stats: { hp: 82, atk: 72, spd: 96 }, move: { name: 'Leaf Storm',  type: 'grass', power: 68 }, evolvesTo: null,         stage: 3 },
  torchic:     { name: 'Torchic',    types: ['fire'],           stats: { hp: 42, atk: 35, spd: 50 }, move: { name: 'Ember',       type: 'fire', power: 28 }, evolvesTo: 'combusken',   stage: 1, rarity: 2 },
  combusken:   { name: 'Combusken',  types: ['fire', 'fighting'], stats: { hp: 62, atk: 54, spd: 66 }, move: { name: 'Double Kick', type: 'fighting', power: 44 }, evolvesTo: 'blaziken', stage: 2 },
  blaziken:    { name: 'Blaziken',   types: ['fire', 'fighting'], stats: { hp: 86, atk: 82, spd: 84 }, move: { name: 'Blaze Kick', type: 'fire', power: 68 }, evolvesTo: null,          stage: 3 },
  mudkip:      { name: 'Mudkip',     types: ['water'],          stats: { hp: 46, atk: 34, spd: 40 }, move: { name: 'Water Gun',   type: 'water', power: 28 }, evolvesTo: 'marshtomp',  stage: 1, rarity: 2 },
  marshtomp:   { name: 'Marshtomp',  types: ['water', 'ground'], stats: { hp: 68, atk: 51, spd: 55 }, move: { name: 'Mud Shot',   type: 'ground', power: 43 }, evolvesTo: 'swampert',   stage: 2 },
  swampert:    { name: 'Swampert',   types: ['water', 'ground'], stats: { hp: 94, atk: 74, spd: 70 }, move: { name: 'Muddy Water', type: 'water', power: 66 }, evolvesTo: null,         stage: 3 },
  zigzagoon:   { name: 'Zigzagoon',  types: ['normal'],         stats: { hp: 38, atk: 29, spd: 55 }, move: { name: 'Headbutt',    type: 'normal', power: 22 }, evolvesTo: 'linoone',    stage: 1, rarity: 1 },
  linoone:     { name: 'Linoone',    types: ['normal'],         stats: { hp: 64, atk: 54, spd: 82 }, move: { name: 'Slash',       type: 'normal', power: 50 }, evolvesTo: null,         stage: 2 },
  taillow:     { name: 'Taillow',    types: ['normal', 'flying'], stats: { hp: 38, atk: 29, spd: 54 }, move: { name: 'Wing Attack', type: 'flying', power: 24 }, evolvesTo: 'swellow', stage: 1, rarity: 1 },
  swellow:     { name: 'Swellow',    types: ['normal', 'flying'], stats: { hp: 72, atk: 62, spd: 94 }, move: { name: 'Aerial Ace', type: 'flying', power: 58 }, evolvesTo: null,        stage: 2 },
  ralts:       { name: 'Ralts',      types: ['psychic', 'fairy'], stats: { hp: 28, atk: 25, spd: 82 }, move: { name: 'Confusion', type: 'psychic', power: 28 }, evolvesTo: 'kirlia',    stage: 1, rarity: 3 },
  kirlia:      { name: 'Kirlia',     types: ['psychic', 'fairy'], stats: { hp: 48, atk: 50, spd: 96 }, move: { name: 'Psybeam',   type: 'psychic', power: 48 }, evolvesTo: 'gardevoir', stage: 2 },
  gardevoir:   { name: 'Gardevoir',  types: ['psychic', 'fairy'], stats: { hp: 70, atk: 76, spd: 112 }, move: { name: 'Psychic',  type: 'psychic', power: 70 }, evolvesTo: null,       stage: 3 },
  trapinch:    { name: 'Trapinch',   types: ['ground'],         stats: { hp: 50, atk: 39, spd: 45 }, move: { name: 'Mud Shot',    type: 'ground', power: 30 }, evolvesTo: 'vibrava',   stage: 1, rarity: 5 },
  vibrava:     { name: 'Vibrava',    types: ['ground', 'dragon'], stats: { hp: 70, atk: 58, spd: 76 }, move: { name: 'Dragon Breath', type: 'dragon', power: 50 }, evolvesTo: 'flygon', stage: 2 },
  flygon:      { name: 'Flygon',     types: ['ground', 'dragon'], stats: { hp: 96, atk: 86, spd: 90 }, move: { name: 'Earthquake', type: 'ground', power: 72 }, evolvesTo: null,       stage: 3 },

  // ── Gen 4 mirror pool ────────────────────────────────────────────────
  turtwig:     { name: 'Turtwig',    types: ['grass'],          stats: { hp: 48, atk: 33, spd: 38 }, move: { name: 'Razor Leaf',  type: 'grass', power: 28 }, evolvesTo: 'grotle',      stage: 1, rarity: 2 },
  grotle:      { name: 'Grotle',     types: ['grass'],          stats: { hp: 68, atk: 51, spd: 52 }, move: { name: 'Seed Bomb',   type: 'grass', power: 43 }, evolvesTo: 'torterra',    stage: 2 },
  torterra:    { name: 'Torterra',   types: ['grass', 'ground'], stats: { hp: 96, atk: 76, spd: 66 }, move: { name: 'Wood Hammer', type: 'grass', power: 66 }, evolvesTo: null,        stage: 3 },
  chimchar:    { name: 'Chimchar',   types: ['fire'],           stats: { hp: 39, atk: 35, spd: 58 }, move: { name: 'Ember',       type: 'fire', power: 28 }, evolvesTo: 'monferno',    stage: 1, rarity: 2 },
  monferno:    { name: 'Monferno',   types: ['fire', 'fighting'], stats: { hp: 60, atk: 53, spd: 72 }, move: { name: 'Mach Punch', type: 'fighting', power: 44 }, evolvesTo: 'infernape', stage: 2 },
  infernape:   { name: 'Infernape',  types: ['fire', 'fighting'], stats: { hp: 84, atk: 80, spd: 94 }, move: { name: 'Flare Blitz', type: 'fire', power: 68 }, evolvesTo: null,        stage: 3 },
  piplup:      { name: 'Piplup',     types: ['water'],          stats: { hp: 45, atk: 32, spd: 42 }, move: { name: 'Water Gun',   type: 'water', power: 28 }, evolvesTo: 'prinplup',    stage: 1, rarity: 2 },
  prinplup:    { name: 'Prinplup',   types: ['water'],          stats: { hp: 65, atk: 49, spd: 58 }, move: { name: 'Bubble Beam', type: 'water', power: 42 }, evolvesTo: 'empoleon',    stage: 2 },
  empoleon:    { name: 'Empoleon',   types: ['water', 'steel'], stats: { hp: 90, atk: 71, spd: 72 }, move: { name: 'Surf',        type: 'water', power: 65 }, evolvesTo: null,         stage: 3 },
  bidoof:      { name: 'Bidoof',     types: ['normal'],         stats: { hp: 40, atk: 29, spd: 52 }, move: { name: 'Tackle',      type: 'normal', power: 22 }, evolvesTo: 'bibarel',    stage: 1, rarity: 1 },
  bibarel:     { name: 'Bibarel',    types: ['normal', 'water'], stats: { hp: 68, atk: 55, spd: 72 }, move: { name: 'Headbutt',   type: 'normal', power: 50 }, evolvesTo: null,         stage: 2 },
  starly:      { name: 'Starly',     types: ['normal', 'flying'], stats: { hp: 39, atk: 29, spd: 54 }, move: { name: 'Quick Attack', type: 'normal', power: 22 }, evolvesTo: 'staravia', stage: 1, rarity: 1 },
  staravia:    { name: 'Staravia',   types: ['normal', 'flying'], stats: { hp: 60, atk: 48, spd: 68 }, move: { name: 'Wing Attack', type: 'flying', power: 40 }, evolvesTo: 'staraptor', stage: 2 },
  staraptor:   { name: 'Staraptor',  types: ['normal', 'flying'], stats: { hp: 86, atk: 76, spd: 88 }, move: { name: 'Brave Bird', type: 'flying', power: 66 }, evolvesTo: null,        stage: 3 },
  shinx:       { name: 'Shinx',      types: ['electric'],       stats: { hp: 42, atk: 38, spd: 60 }, move: { name: 'Spark',       type: 'electric', power: 30 }, evolvesTo: 'luxio',    stage: 1, rarity: 2 },
  luxio:       { name: 'Luxio',      types: ['electric'],       stats: { hp: 64, atk: 56, spd: 72 }, move: { name: 'Thunder Fang', type: 'electric', power: 46 }, evolvesTo: 'luxray',  stage: 2 },
  luxray:      { name: 'Luxray',     types: ['electric'],       stats: { hp: 90, atk: 82, spd: 86 }, move: { name: 'Wild Charge', type: 'electric', power: 66 }, evolvesTo: null,       stage: 3 },
  gible:       { name: 'Gible',      types: ['dragon', 'ground'], stats: { hp: 52, atk: 40, spd: 58 }, move: { name: 'Dragon Rage', type: 'dragon', power: 30 }, evolvesTo: 'gabite',  stage: 1, rarity: 5 },
  gabite:      { name: 'Gabite',     types: ['dragon', 'ground'], stats: { hp: 74, atk: 61, spd: 78 }, move: { name: 'Dragon Claw', type: 'dragon', power: 51 }, evolvesTo: 'garchomp', stage: 2 },
  garchomp:    { name: 'Garchomp',   types: ['dragon', 'ground'], stats: { hp: 104, atk: 90, spd: 90 }, move: { name: 'Earthquake', type: 'ground', power: 74 }, evolvesTo: null,       stage: 3 },

  // ── Gen 5 mirror pool ────────────────────────────────────────────────
  snivy:       { name: 'Snivy',      types: ['grass'],          stats: { hp: 42, atk: 32, spd: 58 }, move: { name: 'Vine Whip',   type: 'grass', power: 27 }, evolvesTo: 'servine',     stage: 1, rarity: 2 },
  servine:     { name: 'Servine',    types: ['grass'],          stats: { hp: 60, atk: 49, spd: 76 }, move: { name: 'Leaf Blade',  type: 'grass', power: 44 }, evolvesTo: 'serperior',   stage: 2 },
  serperior:   { name: 'Serperior',  types: ['grass'],          stats: { hp: 84, atk: 70, spd: 98 }, move: { name: 'Leaf Storm',  type: 'grass', power: 68 }, evolvesTo: null,         stage: 3 },
  tepig:       { name: 'Tepig',      types: ['fire'],           stats: { hp: 48, atk: 35, spd: 38 }, move: { name: 'Ember',       type: 'fire', power: 28 }, evolvesTo: 'pignite',     stage: 1, rarity: 2 },
  pignite:     { name: 'Pignite',    types: ['fire', 'fighting'], stats: { hp: 70, atk: 54, spd: 54 }, move: { name: 'Arm Thrust', type: 'fighting', power: 43 }, evolvesTo: 'emboar', stage: 2 },
  emboar:      { name: 'Emboar',     types: ['fire', 'fighting'], stats: { hp: 102, atk: 82, spd: 70 }, move: { name: 'Heat Crash', type: 'fire', power: 66 }, evolvesTo: null,         stage: 3 },
  oshawott:    { name: 'Oshawott',   types: ['water'],          stats: { hp: 45, atk: 33, spd: 42 }, move: { name: 'Water Gun',   type: 'water', power: 28 }, evolvesTo: 'dewott',      stage: 1, rarity: 2 },
  dewott:      { name: 'Dewott',     types: ['water'],          stats: { hp: 65, atk: 51, spd: 60 }, move: { name: 'Aqua Jet',    type: 'water', power: 43 }, evolvesTo: 'samurott',    stage: 2 },
  samurott:    { name: 'Samurott',   types: ['water'],          stats: { hp: 92, atk: 74, spd: 74 }, move: { name: 'Razor Shell', type: 'water', power: 66 }, evolvesTo: null,         stage: 3 },
  patrat:      { name: 'Patrat',     types: ['normal'],         stats: { hp: 38, atk: 29, spd: 54 }, move: { name: 'Bite',        type: 'dark', power: 22 }, evolvesTo: 'watchog',      stage: 1, rarity: 1 },
  watchog:     { name: 'Watchog',    types: ['normal'],         stats: { hp: 64, atk: 55, spd: 76 }, move: { name: 'Retaliate',   type: 'normal', power: 50 }, evolvesTo: null,        stage: 2 },
  pidove:      { name: 'Pidove',     types: ['normal', 'flying'], stats: { hp: 40, atk: 28, spd: 50 }, move: { name: 'Air Cutter', type: 'flying', power: 23 }, evolvesTo: 'tranquill', stage: 1, rarity: 1 },
  tranquill:   { name: 'Tranquill',  types: ['normal', 'flying'], stats: { hp: 60, atk: 46, spd: 66 }, move: { name: 'Air Slash', type: 'flying', power: 40 }, evolvesTo: 'unfezant',   stage: 2 },
  unfezant:    { name: 'Unfezant',   types: ['normal', 'flying'], stats: { hp: 85, atk: 74, spd: 86 }, move: { name: 'Sky Attack', type: 'flying', power: 65 }, evolvesTo: null,        stage: 3 },
  blitzle:     { name: 'Blitzle',    types: ['electric'],       stats: { hp: 40, atk: 38, spd: 74 }, move: { name: 'Spark',       type: 'electric', power: 30 }, evolvesTo: 'zebstrika', stage: 1, rarity: 2 },
  zebstrika:   { name: 'Zebstrika',  types: ['electric'],       stats: { hp: 76, atk: 75, spd: 98 }, move: { name: 'Wild Charge', type: 'electric', power: 64 }, evolvesTo: null,       stage: 2 },
  axew:        { name: 'Axew',       types: ['dragon'],         stats: { hp: 50, atk: 40, spd: 58 }, move: { name: 'Dragon Rage', type: 'dragon', power: 30 }, evolvesTo: 'fraxure',    stage: 1, rarity: 5 },
  fraxure:     { name: 'Fraxure',    types: ['dragon'],         stats: { hp: 72, atk: 62, spd: 78 }, move: { name: 'Dragon Claw', type: 'dragon', power: 52 }, evolvesTo: 'haxorus',    stage: 2 },
  haxorus:     { name: 'Haxorus',    types: ['dragon'],         stats: { hp: 100, atk: 92, spd: 90 }, move: { name: 'Outrage',    type: 'dragon', power: 74 }, evolvesTo: null,        stage: 3 },
};

function gymSpecies(name, types, hp, atk, spd, moveName, moveType, power, stage = 1) {
  return {
    name,
    types,
    stats: { hp, atk, spd },
    move: { name: moveName, type: moveType, power },
    evolvesTo: null,
    stage,
  };
}

// Trainer-only species for canonical gym/champion rosters. They are not added
// to generation shop pools, so the player's draft balance stays unchanged.
Object.assign(SPECIES, {
  staryu: gymSpecies('Staryu', ['water'], 45, 40, 85, 'Water Gun', 'water', 32),
  starmie: gymSpecies('Starmie', ['water', 'psychic'], 70, 65, 110, 'Bubble Beam', 'water', 58, 2),
  voltorb: gymSpecies('Voltorb', ['electric'], 38, 34, 85, 'Spark', 'electric', 30),
  victreebel: gymSpecies('Victreebel', ['grass', 'poison'], 80, 70, 70, 'Razor Leaf', 'grass', 58, 3),
  tangela: gymSpecies('Tangela', ['grass'], 80, 55, 60, 'Mega Drain', 'grass', 45),
  vileplume: gymSpecies('Vileplume', ['grass', 'poison'], 88, 72, 55, 'Petal Dance', 'grass', 62, 3),
  koffing: gymSpecies('Koffing', ['poison'], 50, 40, 35, 'Smog', 'poison', 28),
  muk: gymSpecies('Muk', ['poison'], 95, 70, 45, 'Sludge Bomb', 'poison', 58, 2),
  weezing: gymSpecies('Weezing', ['poison'], 80, 72, 60, 'Sludge Bomb', 'poison', 60, 2),
  mrmime: gymSpecies('Mr. Mime', ['psychic', 'fairy'], 60, 68, 90, 'Psybeam', 'psychic', 52),
  venomoth: gymSpecies('Venomoth', ['bug', 'poison'], 75, 62, 90, 'Bug Buzz', 'bug', 56, 2),
  growlithe: gymSpecies('Growlithe', ['fire'], 55, 42, 60, 'Ember', 'fire', 30),
  ponyta: gymSpecies('Ponyta', ['fire'], 55, 45, 75, 'Flame Wheel', 'fire', 42),
  rapidash: gymSpecies('Rapidash', ['fire'], 78, 68, 95, 'Fire Blast', 'fire', 60, 2),
  arcanine: gymSpecies('Arcanine', ['fire'], 95, 78, 85, 'Flamethrower', 'fire', 66, 2),
  rhyhorn: gymSpecies('Rhyhorn', ['ground', 'rock'], 80, 55, 35, 'Rock Blast', 'rock', 44),
  dugtrio: gymSpecies('Dugtrio', ['ground'], 65, 65, 100, 'Dig', 'ground', 52, 2),
  nidoqueen: gymSpecies('Nidoqueen', ['poison', 'ground'], 90, 74, 70, 'Earth Power', 'ground', 62, 3),
  nidoking: gymSpecies('Nidoking', ['poison', 'ground'], 86, 78, 85, 'Earth Power', 'ground', 64, 3),
  rhydon: gymSpecies('Rhydon', ['ground', 'rock'], 100, 82, 45, 'Rock Slide', 'rock', 64, 2),
  aerodactyl: gymSpecies('Aerodactyl', ['rock', 'flying'], 86, 80, 105, 'Rock Slide', 'rock', 64),
  scyther: gymSpecies('Scyther', ['bug', 'flying'], 78, 76, 105, 'Wing Attack', 'flying', 58),
  kakuna: gymSpecies('Kakuna', ['bug', 'poison'], 55, 18, 30, 'Harden', 'normal', 12, 2),
  clefairy: gymSpecies('Clefairy', ['fairy'], 70, 45, 45, 'Disarming Voice', 'fairy', 36),
  miltank: gymSpecies('Miltank', ['normal'], 105, 75, 85, 'Stomp', 'normal', 58),
  primeape: gymSpecies('Primeape', ['fighting'], 75, 72, 95, 'Karate Chop', 'fighting', 54, 2),
  poliwrath: gymSpecies('Poliwrath', ['water', 'fighting'], 95, 72, 70, 'Submission', 'fighting', 58, 3),
  magnemite: gymSpecies('Magnemite', ['electric', 'steel'], 42, 42, 45, 'Thunder Shock', 'electric', 30),
  magneton: gymSpecies('Magneton', ['electric', 'steel'], 72, 68, 70, 'Thunderbolt', 'electric', 58, 2),
  steelix: gymSpecies('Steelix', ['steel', 'ground'], 105, 72, 35, 'Iron Tail', 'steel', 62, 2),
  seel: gymSpecies('Seel', ['water'], 65, 40, 45, 'Aqua Jet', 'water', 30),
  dewgong: gymSpecies('Dewgong', ['water', 'ice'], 90, 65, 70, 'Ice Beam', 'ice', 58, 2),
  piloswine: gymSpecies('Piloswine', ['ice', 'ground'], 95, 74, 55, 'Ice Fang', 'ice', 56, 2),
  kingdra: gymSpecies('Kingdra', ['water', 'dragon'], 92, 78, 85, 'Dragon Breath', 'dragon', 66, 3),
  nosepass: gymSpecies('Nosepass', ['rock'], 70, 45, 35, 'Rock Throw', 'rock', 34),
  makuhita: gymSpecies('Makuhita', ['fighting'], 72, 45, 35, 'Arm Thrust', 'fighting', 34),
  electrike: gymSpecies('Electrike', ['electric'], 45, 42, 70, 'Spark', 'electric', 34),
  manectric: gymSpecies('Manectric', ['electric'], 82, 75, 105, 'Thunder Fang', 'electric', 62, 2),
  numel: gymSpecies('Numel', ['fire', 'ground'], 60, 48, 35, 'Ember', 'fire', 32),
  slugma: gymSpecies('Slugma', ['fire'], 55, 45, 25, 'Flame Burst', 'fire', 36),
  torkoal: gymSpecies('Torkoal', ['fire'], 95, 70, 25, 'Overheat', 'fire', 62),
  spinda: gymSpecies('Spinda', ['normal'], 60, 45, 60, 'Dizzy Punch', 'normal', 38),
  vigoroth: gymSpecies('Vigoroth', ['normal'], 80, 70, 90, 'Slash', 'normal', 52, 2),
  slaking: gymSpecies('Slaking', ['normal'], 120, 95, 70, 'Giga Impact', 'normal', 70, 3),
  swablu: gymSpecies('Swablu', ['normal', 'flying'], 45, 35, 55, 'Peck', 'flying', 28),
  tropius: gymSpecies('Tropius', ['grass', 'flying'], 95, 70, 55, 'Razor Leaf', 'grass', 54),
  pelipper: gymSpecies('Pelipper', ['water', 'flying'], 75, 62, 70, 'Water Pulse', 'water', 52, 2),
  skarmory: gymSpecies('Skarmory', ['steel', 'flying'], 85, 72, 75, 'Steel Wing', 'steel', 56),
  altaria: gymSpecies('Altaria', ['dragon', 'flying'], 88, 76, 80, 'Dragon Breath', 'dragon', 64, 2),
  xatu: gymSpecies('Xatu', ['psychic', 'flying'], 75, 70, 95, 'Psybeam', 'psychic', 56, 2),
  claydol: gymSpecies('Claydol', ['ground', 'psychic'], 90, 72, 55, 'Earth Power', 'ground', 58, 2),
  lunatone: gymSpecies('Lunatone', ['rock', 'psychic'], 80, 70, 70, 'Rock Slide', 'rock', 58),
  solrock: gymSpecies('Solrock', ['rock', 'psychic'], 80, 75, 70, 'Rock Slide', 'rock', 58),
  luvdisc: gymSpecies('Luvdisc', ['water'], 50, 38, 95, 'Water Gun', 'water', 32),
  whiscash: gymSpecies('Whiscash', ['water', 'ground'], 95, 70, 60, 'Muddy Water', 'water', 58, 2),
  sealeo: gymSpecies('Sealeo', ['ice', 'water'], 90, 68, 55, 'Ice Ball', 'ice', 54, 2),
  seaking: gymSpecies('Seaking', ['water'], 80, 68, 68, 'Aqua Tail', 'water', 54, 2),
  milotic: gymSpecies('Milotic', ['water'], 105, 82, 80, 'Surf', 'water', 66, 2),
  aggron: gymSpecies('Aggron', ['steel', 'rock'], 105, 85, 55, 'Iron Tail', 'steel', 64, 3),
  armaldo: gymSpecies('Armaldo', ['rock', 'bug'], 92, 84, 55, 'X-Scissor', 'bug', 62, 3),
  metagross: gymSpecies('Metagross', ['steel', 'psychic'], 110, 92, 70, 'Meteor Mash', 'steel', 72, 3),
  cranidos: gymSpecies('Cranidos', ['rock'], 65, 70, 58, 'Rock Slide', 'rock', 45),
  cherrim: gymSpecies('Cherrim', ['grass'], 70, 58, 85, 'Magical Leaf', 'grass', 46, 2),
  roserade: gymSpecies('Roserade', ['grass', 'poison'], 82, 78, 100, 'Petal Dance', 'grass', 62, 3),
  meditite: gymSpecies('Meditite', ['fighting', 'psychic'], 50, 45, 60, 'Force Palm', 'fighting', 36),
  lucario: gymSpecies('Lucario', ['fighting', 'steel'], 86, 82, 90, 'Aura Sphere', 'fighting', 64, 2),
  floatzel: gymSpecies('Floatzel', ['water'], 82, 75, 105, 'Aqua Jet', 'water', 56, 2),
  drifblim: gymSpecies('Drifblim', ['ghost', 'flying'], 105, 70, 80, 'Ominous Wind', 'ghost', 56, 2),
  mismagius: gymSpecies('Mismagius', ['ghost'], 78, 78, 105, 'Shadow Ball', 'ghost', 64, 2),
  bronzor: gymSpecies('Bronzor', ['steel', 'psychic'], 65, 50, 35, 'Gyro Ball', 'steel', 36),
  bastiodon: gymSpecies('Bastiodon', ['rock', 'steel'], 110, 60, 35, 'Iron Head', 'steel', 52, 2),
  sneasel: gymSpecies('Sneasel', ['dark', 'ice'], 70, 70, 110, 'Ice Shard', 'ice', 46),
  froslass: gymSpecies('Froslass', ['ice', 'ghost'], 78, 72, 110, 'Ice Beam', 'ice', 60, 2),
  abomasnow: gymSpecies('Abomasnow', ['grass', 'ice'], 105, 82, 60, 'Wood Hammer', 'grass', 64, 2),
  jolteon: gymSpecies('Jolteon', ['electric'], 72, 70, 120, 'Thunderbolt', 'electric', 60, 2),
  electivire: gymSpecies('Electivire', ['electric'], 92, 88, 95, 'Thunder Punch', 'electric', 64, 2),
  spiritomb: gymSpecies('Spiritomb', ['ghost', 'dark'], 90, 78, 45, 'Dark Pulse', 'dark', 60),
  lillipup: gymSpecies('Lillipup', ['normal'], 45, 34, 55, 'Tackle', 'normal', 24),
  pansage: gymSpecies('Pansage', ['grass'], 50, 38, 64, 'Vine Whip', 'grass', 30),
  pansear: gymSpecies('Pansear', ['fire'], 50, 38, 64, 'Ember', 'fire', 30),
  panpour: gymSpecies('Panpour', ['water'], 50, 38, 64, 'Water Gun', 'water', 30),
  herdier: gymSpecies('Herdier', ['normal'], 70, 58, 65, 'Take Down', 'normal', 44, 2),
  whirlipede: gymSpecies('Whirlipede', ['bug', 'poison'], 65, 55, 60, 'Poison Tail', 'poison', 42, 2),
  dwebble: gymSpecies('Dwebble', ['bug', 'rock'], 60, 50, 45, 'Rock Blast', 'rock', 40),
  leavanny: gymSpecies('Leavanny', ['bug', 'grass'], 82, 76, 92, 'Leaf Blade', 'grass', 62, 3),
  emolga: gymSpecies('Emolga', ['electric', 'flying'], 60, 55, 105, 'Volt Switch', 'electric', 48),
  krokorok: gymSpecies('Krokorok', ['ground', 'dark'], 75, 70, 74, 'Crunch', 'dark', 52, 2),
  palpitoad: gymSpecies('Palpitoad', ['water', 'ground'], 82, 62, 65, 'Mud Shot', 'ground', 42, 2),
  excadrill: gymSpecies('Excadrill', ['ground', 'steel'], 95, 90, 88, 'Drill Run', 'ground', 66, 2),
  swoobat: gymSpecies('Swoobat', ['psychic', 'flying'], 70, 62, 110, 'Air Slash', 'flying', 52, 2),
  swanna: gymSpecies('Swanna', ['water', 'flying'], 82, 72, 98, 'Air Slash', 'flying', 56, 2),
  vanillish: gymSpecies('Vanillish', ['ice'], 72, 65, 70, 'Ice Beam', 'ice', 52, 2),
  cryogonal: gymSpecies('Cryogonal', ['ice'], 75, 70, 105, 'Ice Beam', 'ice', 58),
  beartic: gymSpecies('Beartic', ['ice'], 105, 85, 60, 'Icicle Crash', 'ice', 62, 2),
  druddigon: gymSpecies('Druddigon', ['dragon'], 95, 82, 62, 'Dragon Claw', 'dragon', 60),
  accelgor: gymSpecies('Accelgor', ['bug'], 80, 82, 120, 'Bug Buzz', 'bug', 62, 2),
  bouffalant: gymSpecies('Bouffalant', ['normal'], 110, 86, 55, 'Head Charge', 'normal', 64),
  escavalier: gymSpecies('Escavalier', ['bug', 'steel'], 90, 88, 40, 'Iron Head', 'steel', 62, 2),
  volcarona: gymSpecies('Volcarona', ['bug', 'fire'], 100, 88, 100, 'Fiery Dance', 'fire', 70, 2),
});

// Regional shop lines added to make each generation's solo route draftable:
// early anchors, mid-game counters, and late scaling carries.
Object.assign(SPECIES, {
  tyrogue:     { name: 'Tyrogue',    types: ['fighting'],       stats: { hp: 42, atk: 32, spd: 55 }, move: { name: 'Low Kick',    type: 'fighting', power: 28 }, evolvesTo: 'hitmontop', stage: 1, rarity: 2 },
  hitmontop:   { name: 'Hitmontop',  types: ['fighting'],       stats: { hp: 78, atk: 68, spd: 82 }, move: { name: 'Triple Kick', type: 'fighting', power: 58 }, evolvesTo: null,        stage: 2 },
  spinarak:    { name: 'Spinarak',   types: ['bug', 'poison'],  stats: { hp: 40, atk: 30, spd: 32 }, move: { name: 'Poison Sting', type: 'poison', power: 24 }, evolvesTo: 'ariados',    stage: 1, rarity: 1 },
  ariados:     { name: 'Ariados',    types: ['bug', 'poison'],  stats: { hp: 72, atk: 62, spd: 50 }, move: { name: 'Bug Bite',    type: 'bug',    power: 52 }, evolvesTo: null,         stage: 2 },
  misdreavus:  { name: 'Misdreavus', types: ['ghost'],          stats: { hp: 68, atk: 58, spd: 90 }, move: { name: 'Shadow Ball', type: 'ghost',  power: 56 }, evolvesTo: null,         stage: 1, rarity: 3 },
  swinub:      { name: 'Swinub',     types: ['ice', 'ground'],  stats: { hp: 48, atk: 34, spd: 42 }, move: { name: 'Ice Shard',   type: 'ice',    power: 30 }, evolvesTo: 'piloswine',  stage: 1, rarity: 3 },
  piloswine:   { name: 'Piloswine',  types: ['ice', 'ground'],  stats: { hp: 95, atk: 74, spd: 55 }, move: { name: 'Ice Fang',    type: 'ice',    power: 56 }, evolvesTo: null,         stage: 2 },

  lotad:       { name: 'Lotad',      types: ['water', 'grass'], stats: { hp: 44, atk: 28, spd: 35 }, move: { name: 'Absorb',      type: 'grass',  power: 26 }, evolvesTo: 'lombre',     stage: 1, rarity: 1 },
  lombre:      { name: 'Lombre',     types: ['water', 'grass'], stats: { hp: 66, atk: 48, spd: 55 }, move: { name: 'Water Pulse', type: 'water',  power: 44 }, evolvesTo: 'ludicolo',   stage: 2 },
  ludicolo:    { name: 'Ludicolo',   types: ['water', 'grass'], stats: { hp: 92, atk: 70, spd: 78 }, move: { name: 'Giga Drain',  type: 'grass',  power: 64 }, evolvesTo: null,         stage: 3 },
  shroomish:   { name: 'Shroomish',  types: ['grass'],          stats: { hp: 52, atk: 34, spd: 35 }, move: { name: 'Absorb',      type: 'grass',  power: 28 }, evolvesTo: 'breloom',    stage: 1, rarity: 2 },
  breloom:     { name: 'Breloom',    types: ['grass', 'fighting'], stats: { hp: 78, atk: 76, spd: 70 }, move: { name: 'Mach Punch', type: 'fighting', power: 60 }, evolvesTo: null,      stage: 2 },
  makuhita:    { name: 'Makuhita',   types: ['fighting'],       stats: { hp: 72, atk: 45, spd: 35 }, move: { name: 'Arm Thrust',  type: 'fighting', power: 34 }, evolvesTo: 'hariyama', stage: 1, rarity: 2 },
  hariyama:    { name: 'Hariyama',   types: ['fighting'],       stats: { hp: 112, atk: 78, spd: 48 }, move: { name: 'Vital Throw', type: 'fighting', power: 62 }, evolvesTo: null,       stage: 2 },
  electrike:   { name: 'Electrike',  types: ['electric'],       stats: { hp: 45, atk: 42, spd: 70 }, move: { name: 'Spark',       type: 'electric', power: 34 }, evolvesTo: 'manectric', stage: 1, rarity: 2 },
  manectric:   { name: 'Manectric',  types: ['electric'],       stats: { hp: 82, atk: 75, spd: 105 }, move: { name: 'Thunder Fang', type: 'electric', power: 62 }, evolvesTo: null,      stage: 2 },
  numel:       { name: 'Numel',      types: ['fire', 'ground'], stats: { hp: 60, atk: 48, spd: 35 }, move: { name: 'Mud Shot',    type: 'ground', power: 32 }, evolvesTo: 'camerupt',   stage: 1, rarity: 2 },
  camerupt:    { name: 'Camerupt',   types: ['fire', 'ground'], stats: { hp: 90, atk: 76, spd: 45 }, move: { name: 'Earth Power', type: 'ground', power: 62 }, evolvesTo: null,         stage: 2 },
  aron:        { name: 'Aron',       types: ['steel', 'rock'],  stats: { hp: 46, atk: 38, spd: 30 }, move: { name: 'Metal Claw',  type: 'steel',  power: 30 }, evolvesTo: 'lairon',      stage: 1, rarity: 3 },
  lairon:      { name: 'Lairon',     types: ['steel', 'rock'],  stats: { hp: 72, atk: 58, spd: 42 }, move: { name: 'Iron Head',   type: 'steel',  power: 50 }, evolvesTo: 'aggron',      stage: 2 },
  aggron:      { name: 'Aggron',     types: ['steel', 'rock'],  stats: { hp: 105, atk: 85, spd: 55 }, move: { name: 'Iron Tail',  type: 'steel',  power: 64 }, evolvesTo: null,         stage: 3 },
  duskull:     { name: 'Duskull',    types: ['ghost'],          stats: { hp: 42, atk: 32, spd: 35 }, move: { name: 'Astonish',    type: 'ghost',  power: 28 }, evolvesTo: 'dusclops',   stage: 1, rarity: 3 },
  dusclops:    { name: 'Dusclops',   types: ['ghost'],          stats: { hp: 82, atk: 62, spd: 45 }, move: { name: 'Shadow Punch', type: 'ghost', power: 56 }, evolvesTo: null,         stage: 2 },

  budew:       { name: 'Budew',      types: ['grass', 'poison'], stats: { hp: 38, atk: 28, spd: 45 }, move: { name: 'Absorb',     type: 'grass',  power: 26 }, evolvesTo: 'roselia',    stage: 1, rarity: 1 },
  roselia:     { name: 'Roselia',    types: ['grass', 'poison'], stats: { hp: 62, atk: 52, spd: 70 }, move: { name: 'Magical Leaf', type: 'grass', power: 46 }, evolvesTo: 'roserade',   stage: 2 },
  roserade:    { name: 'Roserade',   types: ['grass', 'poison'], stats: { hp: 82, atk: 78, spd: 100 }, move: { name: 'Petal Dance', type: 'grass', power: 62 }, evolvesTo: null,         stage: 3 },
  buizel:      { name: 'Buizel',     types: ['water'],          stats: { hp: 46, atk: 36, spd: 72 }, move: { name: 'Aqua Jet',    type: 'water',  power: 32 }, evolvesTo: 'floatzel',   stage: 1, rarity: 2 },
  floatzel:    { name: 'Floatzel',   types: ['water'],          stats: { hp: 82, atk: 75, spd: 105 }, move: { name: 'Aqua Tail',  type: 'water',  power: 58 }, evolvesTo: null,         stage: 2 },
  bronzor:     { name: 'Bronzor',    types: ['steel', 'psychic'], stats: { hp: 65, atk: 50, spd: 35 }, move: { name: 'Gyro Ball', type: 'steel',  power: 36 }, evolvesTo: 'bronzong',   stage: 1, rarity: 3 },
  bronzong:    { name: 'Bronzong',   types: ['steel', 'psychic'], stats: { hp: 100, atk: 72, spd: 38 }, move: { name: 'Iron Head', type: 'steel',  power: 58 }, evolvesTo: null,         stage: 2 },
  drifloon:    { name: 'Drifloon',   types: ['ghost', 'flying'], stats: { hp: 60, atk: 38, spd: 65 }, move: { name: 'Gust',       type: 'flying', power: 32 }, evolvesTo: 'drifblim',   stage: 1, rarity: 3 },
  drifblim:    { name: 'Drifblim',   types: ['ghost', 'flying'], stats: { hp: 105, atk: 70, spd: 80 }, move: { name: 'Ominous Wind', type: 'ghost', power: 56 }, evolvesTo: null,       stage: 2 },
  hippopotas:  { name: 'Hippopotas', types: ['ground'],         stats: { hp: 60, atk: 42, spd: 32 }, move: { name: 'Sand Tomb',   type: 'ground', power: 32 }, evolvesTo: 'hippowdon',  stage: 1, rarity: 3 },
  hippowdon:   { name: 'Hippowdon',  types: ['ground'],         stats: { hp: 108, atk: 84, spd: 50 }, move: { name: 'Earthquake', type: 'ground', power: 68 }, evolvesTo: null,         stage: 2 },
  snover:      { name: 'Snover',     types: ['grass', 'ice'],   stats: { hp: 56, atk: 42, spd: 42 }, move: { name: 'Ice Shard',   type: 'ice',    power: 32 }, evolvesTo: 'abomasnow',  stage: 1, rarity: 3 },
  abomasnow:   { name: 'Abomasnow',  types: ['grass', 'ice'],   stats: { hp: 105, atk: 82, spd: 60 }, move: { name: 'Wood Hammer', type: 'grass', power: 64 }, evolvesTo: null,         stage: 2 },
  riolu:       { name: 'Riolu',      types: ['fighting'],       stats: { hp: 48, atk: 38, spd: 70 }, move: { name: 'Force Palm',  type: 'fighting', power: 34 }, evolvesTo: 'lucario', stage: 1, rarity: 3 },
  lucario:     { name: 'Lucario',    types: ['fighting', 'steel'], stats: { hp: 86, atk: 82, spd: 90 }, move: { name: 'Aura Sphere', type: 'fighting', power: 64 }, evolvesTo: null,     stage: 2 },
  skorupi:     { name: 'Skorupi',    types: ['poison', 'bug'],  stats: { hp: 50, atk: 38, spd: 58 }, move: { name: 'Poison Fang', type: 'poison', power: 34 }, evolvesTo: 'drapion',    stage: 1, rarity: 2 },
  drapion:     { name: 'Drapion',    types: ['poison', 'dark'], stats: { hp: 88, atk: 74, spd: 86 }, move: { name: 'Crunch',      type: 'dark',   power: 60 }, evolvesTo: null,         stage: 2 },

  sewaddle:    { name: 'Sewaddle',   types: ['bug', 'grass'],   stats: { hp: 44, atk: 30, spd: 42 }, move: { name: 'Bug Bite',    type: 'bug',    power: 26 }, evolvesTo: 'swadloon',   stage: 1, rarity: 1 },
  swadloon:    { name: 'Swadloon',   types: ['bug', 'grass'],   stats: { hp: 66, atk: 48, spd: 48 }, move: { name: 'Razor Leaf',  type: 'grass',  power: 44 }, evolvesTo: 'leavanny',   stage: 2 },
  leavanny:    { name: 'Leavanny',   types: ['bug', 'grass'],   stats: { hp: 82, atk: 76, spd: 92 }, move: { name: 'Leaf Blade',  type: 'grass',  power: 62 }, evolvesTo: null,         stage: 3 },
  tympole:     { name: 'Tympole',    types: ['water'],          stats: { hp: 48, atk: 32, spd: 48 }, move: { name: 'Bubble',      type: 'water',  power: 28 }, evolvesTo: 'palpitoad',  stage: 1, rarity: 2 },
  palpitoad:   { name: 'Palpitoad',  types: ['water', 'ground'], stats: { hp: 82, atk: 62, spd: 65 }, move: { name: 'Mud Shot',   type: 'ground', power: 42 }, evolvesTo: 'seismitoad', stage: 2 },
  seismitoad:  { name: 'Seismitoad', types: ['water', 'ground'], stats: { hp: 106, atk: 82, spd: 74 }, move: { name: 'Muddy Water', type: 'water', power: 66 }, evolvesTo: null,         stage: 3 },
  timburr:     { name: 'Timburr',    types: ['fighting'],       stats: { hp: 56, atk: 42, spd: 35 }, move: { name: 'Low Kick',    type: 'fighting', power: 30 }, evolvesTo: 'gurdurr',  stage: 1, rarity: 2 },
  gurdurr:     { name: 'Gurdurr',    types: ['fighting'],       stats: { hp: 78, atk: 62, spd: 45 }, move: { name: 'Wake-Up Slap', type: 'fighting', power: 50 }, evolvesTo: 'conkeldurr', stage: 2 },
  conkeldurr:  { name: 'Conkeldurr', types: ['fighting'],       stats: { hp: 108, atk: 88, spd: 55 }, move: { name: 'Hammer Arm', type: 'fighting', power: 70 }, evolvesTo: null,        stage: 3 },
  sandile:     { name: 'Sandile',    types: ['ground', 'dark'], stats: { hp: 46, atk: 38, spd: 58 }, move: { name: 'Mud Shot',    type: 'ground', power: 30 }, evolvesTo: 'krokorok',   stage: 1, rarity: 2 },
  krokorok:    { name: 'Krokorok',   types: ['ground', 'dark'], stats: { hp: 75, atk: 70, spd: 74 }, move: { name: 'Crunch',      type: 'dark',   power: 52 }, evolvesTo: 'krookodile', stage: 2 },
  krookodile:  { name: 'Krookodile', types: ['ground', 'dark'], stats: { hp: 98, atk: 88, spd: 92 }, move: { name: 'Earthquake',  type: 'ground', power: 70 }, evolvesTo: null,         stage: 3 },
  darumaka:    { name: 'Darumaka',   types: ['fire'],           stats: { hp: 52, atk: 44, spd: 55 }, move: { name: 'Fire Fang',   type: 'fire',   power: 34 }, evolvesTo: 'darmanitan', stage: 1, rarity: 2 },
  darmanitan:  { name: 'Darmanitan', types: ['fire'],           stats: { hp: 96, atk: 86, spd: 85 }, move: { name: 'Flare Blitz', type: 'fire',   power: 68 }, evolvesTo: null,         stage: 2 },
  dwebble:     { name: 'Dwebble',    types: ['bug', 'rock'],    stats: { hp: 60, atk: 50, spd: 45 }, move: { name: 'Rock Blast',  type: 'rock',   power: 40 }, evolvesTo: 'crustle',    stage: 1, rarity: 2 },
  crustle:     { name: 'Crustle',    types: ['bug', 'rock'],    stats: { hp: 96, atk: 78, spd: 50 }, move: { name: 'Rock Slide',  type: 'rock',   power: 62 }, evolvesTo: null,         stage: 2 },
  drilbur:     { name: 'Drilbur',    types: ['ground'],         stats: { hp: 52, atk: 44, spd: 60 }, move: { name: 'Dig',         type: 'ground', power: 36 }, evolvesTo: 'excadrill',  stage: 1, rarity: 3 },
  excadrill:   { name: 'Excadrill',  types: ['ground', 'steel'], stats: { hp: 95, atk: 90, spd: 88 }, move: { name: 'Drill Run',  type: 'ground', power: 66 }, evolvesTo: null,         stage: 2 },
  joltik:      { name: 'Joltik',     types: ['bug', 'electric'], stats: { hp: 42, atk: 34, spd: 72 }, move: { name: 'Electroweb', type: 'electric', power: 34 }, evolvesTo: 'galvantula', stage: 1, rarity: 3 },
  galvantula:  { name: 'Galvantula', types: ['bug', 'electric'], stats: { hp: 78, atk: 70, spd: 108 }, move: { name: 'Thunderbolt', type: 'electric', power: 62 }, evolvesTo: null,      stage: 2 },
  litwick:     { name: 'Litwick',    types: ['ghost', 'fire'],  stats: { hp: 42, atk: 36, spd: 45 }, move: { name: 'Ember',       type: 'fire',   power: 32 }, evolvesTo: 'lampent',    stage: 1, rarity: 4 },
  lampent:     { name: 'Lampent',    types: ['ghost', 'fire'],  stats: { hp: 68, atk: 60, spd: 65 }, move: { name: 'Hex',         type: 'ghost',  power: 50 }, evolvesTo: 'chandelure', stage: 2 },
  chandelure:  { name: 'Chandelure', types: ['ghost', 'fire'],  stats: { hp: 88, atk: 92, spd: 86 }, move: { name: 'Shadow Ball', type: 'ghost',  power: 70 }, evolvesTo: null,         stage: 3 },
  vanillite:   { name: 'Vanillite',  types: ['ice'],            stats: { hp: 44, atk: 34, spd: 48 }, move: { name: 'Icy Wind',    type: 'ice',    power: 30 }, evolvesTo: 'vanillish',  stage: 1, rarity: 3 },
  vanillish:   { name: 'Vanillish',  types: ['ice'],            stats: { hp: 72, atk: 65, spd: 70 }, move: { name: 'Ice Beam',    type: 'ice',    power: 52 }, evolvesTo: 'vanilluxe', stage: 2 },
  vanilluxe:   { name: 'Vanilluxe',  types: ['ice'],            stats: { hp: 96, atk: 84, spd: 82 }, move: { name: 'Blizzard',    type: 'ice',    power: 70 }, evolvesTo: null,         stage: 3 },
  cubchoo:     { name: 'Cubchoo',    types: ['ice'],            stats: { hp: 52, atk: 42, spd: 40 }, move: { name: 'Ice Shard',   type: 'ice',    power: 32 }, evolvesTo: 'beartic',    stage: 1, rarity: 3 },
  beartic:     { name: 'Beartic',    types: ['ice'],            stats: { hp: 105, atk: 85, spd: 60 }, move: { name: 'Icicle Crash', type: 'ice',   power: 62 }, evolvesTo: null,         stage: 2 },
  larvesta:    { name: 'Larvesta',   types: ['bug', 'fire'],    stats: { hp: 58, atk: 40, spd: 62 }, move: { name: 'Flame Charge', type: 'fire',  power: 36 }, evolvesTo: 'volcarona',  stage: 1, rarity: 5 },
  volcarona:   { name: 'Volcarona',  types: ['bug', 'fire'],    stats: { hp: 100, atk: 88, spd: 100 }, move: { name: 'Fiery Dance', type: 'fire', power: 70 }, evolvesTo: null,         stage: 2 },
});

// Kanto shop lines: the Gen 1 route needs the same draftable counter arcs as
// later regions, not only canonical boss-only species.
Object.assign(SPECIES, {
  oddish:      { name: 'Oddish',     types: ['grass', 'poison'], stats: { hp: 48, atk: 26, spd: 35 }, move: { name: 'Acid',        type: 'poison', power: 24 }, evolvesTo: 'gloom',      stage: 1, rarity: 1 },
  gloom:       { name: 'Gloom',      types: ['grass', 'poison'], stats: { hp: 70, atk: 46, spd: 45 }, move: { name: 'Acid Spray',  type: 'poison', power: 42 }, evolvesTo: 'vileplume',  stage: 2 },
  vileplume:   { name: 'Vileplume',  types: ['grass', 'poison'], stats: { hp: 94, atk: 68, spd: 50 }, move: { name: 'Sludge Bloom', type: 'poison', power: 62 }, evolvesTo: null,        stage: 3 },
  bellsprout:  { name: 'Bellsprout', types: ['grass', 'poison'], stats: { hp: 38, atk: 38, spd: 45 }, move: { name: 'Vine Whip',   type: 'grass',  power: 30 }, evolvesTo: 'weepinbell', stage: 1, rarity: 2 },
  weepinbell:  { name: 'Weepinbell', types: ['grass', 'poison'], stats: { hp: 58, atk: 58, spd: 62 }, move: { name: 'Razor Leaf',  type: 'grass',  power: 46 }, evolvesTo: 'victreebel', stage: 2 },
  victreebel:  { name: 'Victreebel', types: ['grass', 'poison'], stats: { hp: 78, atk: 82, spd: 78 }, move: { name: 'Leaf Blade',  type: 'grass',  power: 66 }, evolvesTo: null,         stage: 3 },
  voltorb:     { name: 'Voltorb',    types: ['electric'],       stats: { hp: 38, atk: 34, spd: 85 }, move: { name: 'Spark',       type: 'electric', power: 30 }, evolvesTo: 'electrode', stage: 1, rarity: 2 },
  electrode:   { name: 'Electrode',  types: ['electric'],       stats: { hp: 74, atk: 62, spd: 125 }, move: { name: 'Thunderbolt', type: 'electric', power: 60 }, evolvesTo: null,       stage: 2 },
  diglett:     { name: 'Diglett',    types: ['ground'],         stats: { hp: 35, atk: 36, spd: 90 }, move: { name: 'Dig',         type: 'ground', power: 34 }, evolvesTo: 'dugtrio',    stage: 1, rarity: 2 },
  dugtrio:     { name: 'Dugtrio',    types: ['ground'],         stats: { hp: 65, atk: 65, spd: 100 }, move: { name: 'Earth Power', type: 'ground', power: 58 }, evolvesTo: null,         stage: 2 },
  staryu:      { name: 'Staryu',     types: ['water'],          stats: { hp: 45, atk: 40, spd: 85 }, move: { name: 'Water Gun',   type: 'water',  power: 32 }, evolvesTo: 'starmie',    stage: 1, rarity: 3 },
  starmie:     { name: 'Starmie',    types: ['water', 'psychic'], stats: { hp: 70, atk: 65, spd: 110 }, move: { name: 'Bubble Beam', type: 'water', power: 58 }, evolvesTo: null,       stage: 2 },
  koffing:     { name: 'Koffing',    types: ['poison'],         stats: { hp: 50, atk: 40, spd: 35 }, move: { name: 'Smog',        type: 'poison', power: 28 }, evolvesTo: 'weezing',    stage: 1, rarity: 3 },
  weezing:     { name: 'Weezing',    types: ['poison'],         stats: { hp: 84, atk: 74, spd: 60 }, move: { name: 'Sludge Bomb', type: 'poison', power: 60 }, evolvesTo: null,         stage: 2 },
  grimer:      { name: 'Grimer',     types: ['poison'],         stats: { hp: 60, atk: 44, spd: 25 }, move: { name: 'Sludge',      type: 'poison', power: 34 }, evolvesTo: 'muk',        stage: 1, rarity: 2 },
  muk:         { name: 'Muk',        types: ['poison'],         stats: { hp: 98, atk: 72, spd: 45 }, move: { name: 'Sludge Bomb', type: 'poison', power: 58 }, evolvesTo: null,         stage: 2 },
  poliwag:     { name: 'Poliwag',    types: ['water'],          stats: { hp: 40, atk: 28, spd: 65 }, move: { name: 'Bubble',      type: 'water',  power: 26 }, evolvesTo: 'poliwhirl',  stage: 1, rarity: 3 },
  poliwhirl:   { name: 'Poliwhirl',  types: ['water'],          stats: { hp: 68, atk: 50, spd: 72 }, move: { name: 'Water Pulse', type: 'water',  power: 44 }, evolvesTo: 'poliwrath',  stage: 2 },
  poliwrath:   { name: 'Poliwrath',  types: ['water', 'fighting'], stats: { hp: 96, atk: 74, spd: 70 }, move: { name: 'Submission', type: 'fighting', power: 60 }, evolvesTo: null,     stage: 3 },
  shellder:    { name: 'Shellder',   types: ['water'],          stats: { hp: 42, atk: 36, spd: 40 }, move: { name: 'Icicle Spear', type: 'ice',   power: 32 }, evolvesTo: 'cloyster',   stage: 1, rarity: 4 },
  cloyster:    { name: 'Cloyster',   types: ['water', 'ice'],   stats: { hp: 92, atk: 76, spd: 70 }, move: { name: 'Aurora Beam', type: 'ice',    power: 64 }, evolvesTo: null,         stage: 2 },
  growlithe:   { name: 'Growlithe',  types: ['fire'],           stats: { hp: 55, atk: 42, spd: 60 }, move: { name: 'Ember',       type: 'fire',   power: 30 }, evolvesTo: 'arcanine',   stage: 1, rarity: 4 },
  arcanine:    { name: 'Arcanine',   types: ['fire'],           stats: { hp: 96, atk: 80, spd: 86 }, move: { name: 'Flamethrower', type: 'fire',  power: 66 }, evolvesTo: null,         stage: 2 },
  magnemite:   { name: 'Magnemite',  types: ['electric', 'steel'], stats: { hp: 42, atk: 42, spd: 45 }, move: { name: 'Thunder Shock', type: 'electric', power: 30 }, evolvesTo: 'magneton', stage: 1, rarity: 3 },
  magneton:    { name: 'Magneton',   types: ['electric', 'steel'], stats: { hp: 74, atk: 70, spd: 70 }, move: { name: 'Thunderbolt', type: 'electric', power: 58 }, evolvesTo: null,     stage: 2 },
  rhyhorn:     { name: 'Rhyhorn',    types: ['ground', 'rock'], stats: { hp: 80, atk: 55, spd: 35 }, move: { name: 'Rock Blast',  type: 'rock',   power: 44 }, evolvesTo: 'rhydon',     stage: 1, rarity: 4 },
  rhydon:      { name: 'Rhydon',     types: ['ground', 'rock'], stats: { hp: 104, atk: 84, spd: 45 }, move: { name: 'Rock Slide', type: 'rock',   power: 64 }, evolvesTo: null,         stage: 2 },
});

// Ranked parity lines: each regional pool gets enough distinct roles for
// multiplayer without every generation becoming the same draft.
Object.assign(SPECIES, {
  hoppip:      { name: 'Hoppip',     types: ['grass', 'flying'], stats: { hp: 36, atk: 24, spd: 58 }, move: { name: 'Bullet Seed', type: 'grass',  power: 24 }, evolvesTo: 'skiploom',   stage: 1, rarity: 1 },
  skiploom:    { name: 'Skiploom',   types: ['grass', 'flying'], stats: { hp: 58, atk: 42, spd: 72 }, move: { name: 'Mega Drain',  type: 'grass',  power: 42 }, evolvesTo: 'jumpluff',   stage: 2 },
  jumpluff:    { name: 'Jumpluff',   types: ['grass', 'flying'], stats: { hp: 82, atk: 62, spd: 105 }, move: { name: 'Seed Bomb',  type: 'grass',  power: 60 }, evolvesTo: null,         stage: 3 },
  chinchou:    { name: 'Chinchou',   types: ['water', 'electric'], stats: { hp: 55, atk: 34, spd: 52 }, move: { name: 'Spark',     type: 'electric', power: 30 }, evolvesTo: 'lanturn', stage: 1, rarity: 2 },
  lanturn:     { name: 'Lanturn',    types: ['water', 'electric'], stats: { hp: 104, atk: 66, spd: 67 }, move: { name: 'Discharge', type: 'electric', power: 62 }, evolvesTo: null,     stage: 2 },
  teddiursa:   { name: 'Teddiursa',  types: ['normal'],         stats: { hp: 48, atk: 40, spd: 44 }, move: { name: 'Fury Swipes', type: 'normal', power: 28 }, evolvesTo: 'ursaring',   stage: 1, rarity: 2 },
  ursaring:    { name: 'Ursaring',   types: ['normal'],         stats: { hp: 94, atk: 82, spd: 60 }, move: { name: 'Slash',       type: 'normal', power: 62 }, evolvesTo: null,         stage: 2 },
  murkrow:     { name: 'Murkrow',    types: ['dark', 'flying'], stats: { hp: 62, atk: 62, spd: 92 }, move: { name: 'Night Shade', type: 'dark',   power: 52 }, evolvesTo: null,         stage: 1, rarity: 3 },
  houndour:    { name: 'Houndour',   types: ['dark', 'fire'],   stats: { hp: 45, atk: 42, spd: 65 }, move: { name: 'Bite',        type: 'dark',   power: 32 }, evolvesTo: 'houndoom',   stage: 1, rarity: 3 },
  houndoom:    { name: 'Houndoom',   types: ['dark', 'fire'],   stats: { hp: 82, atk: 78, spd: 95 }, move: { name: 'Dark Pulse',  type: 'dark',   power: 64 }, evolvesTo: null,         stage: 2 },
  phanpy:      { name: 'Phanpy',     types: ['ground'],         stats: { hp: 62, atk: 42, spd: 35 }, move: { name: 'Mud Shot',    type: 'ground', power: 32 }, evolvesTo: 'donphan',    stage: 1, rarity: 2 },
  donphan:     { name: 'Donphan',    types: ['ground'],         stats: { hp: 98, atk: 80, spd: 55 }, move: { name: 'Earthquake',  type: 'ground', power: 66 }, evolvesTo: null,         stage: 2 },
  heracross:   { name: 'Heracross',  types: ['bug', 'fighting'], stats: { hp: 86, atk: 84, spd: 78 }, move: { name: 'Megahorn',   type: 'bug',    power: 66 }, evolvesTo: null,         stage: 1, rarity: 4 },
  sneasel:     { name: 'Sneasel',    types: ['dark', 'ice'],    stats: { hp: 70, atk: 70, spd: 110 }, move: { name: 'Ice Shard',  type: 'ice',    power: 46 }, evolvesTo: null,         stage: 1, rarity: 4 },
  skarmory:    { name: 'Skarmory',   types: ['steel', 'flying'], stats: { hp: 85, atk: 72, spd: 75 }, move: { name: 'Steel Wing', type: 'steel',  power: 56 }, evolvesTo: null,         stage: 1, rarity: 4 },

  poochyena:   { name: 'Poochyena',  types: ['dark'],           stats: { hp: 38, atk: 32, spd: 50 }, move: { name: 'Bite',        type: 'dark',   power: 26 }, evolvesTo: 'mightyena',  stage: 1, rarity: 1 },
  mightyena:   { name: 'Mightyena',  types: ['dark'],           stats: { hp: 74, atk: 68, spd: 78 }, move: { name: 'Crunch',      type: 'dark',   power: 58 }, evolvesTo: null,         stage: 2 },
  wingull:     { name: 'Wingull',    types: ['water', 'flying'], stats: { hp: 38, atk: 28, spd: 72 }, move: { name: 'Wing Attack', type: 'flying', power: 26 }, evolvesTo: 'pelipper',   stage: 1, rarity: 1 },
  pelipper:    { name: 'Pelipper',   types: ['water', 'flying'], stats: { hp: 78, atk: 62, spd: 70 }, move: { name: 'Water Pulse', type: 'water', power: 54 }, evolvesTo: null,         stage: 2 },
  nincada:     { name: 'Nincada',    types: ['bug', 'ground'],  stats: { hp: 42, atk: 34, spd: 35 }, move: { name: 'Mud-Slap',    type: 'ground', power: 28 }, evolvesTo: 'ninjask',    stage: 1, rarity: 2 },
  ninjask:     { name: 'Ninjask',    types: ['bug', 'flying'],  stats: { hp: 70, atk: 68, spd: 118 }, move: { name: 'X-Scissor',  type: 'bug',    power: 58 }, evolvesTo: null,         stage: 2 },
  meditite:    { name: 'Meditite',   types: ['fighting', 'psychic'], stats: { hp: 50, atk: 45, spd: 60 }, move: { name: 'Force Palm', type: 'fighting', power: 36 }, evolvesTo: 'medicham', stage: 1, rarity: 3 },
  medicham:    { name: 'Medicham',   types: ['fighting', 'psychic'], stats: { hp: 82, atk: 78, spd: 82 }, move: { name: 'Zen Headbutt', type: 'psychic', power: 62 }, evolvesTo: null,   stage: 2 },
  swablu:      { name: 'Swablu',     types: ['normal', 'flying'], stats: { hp: 45, atk: 35, spd: 55 }, move: { name: 'Peck',      type: 'flying', power: 28 }, evolvesTo: 'altaria',    stage: 1, rarity: 3 },
  altaria:     { name: 'Altaria',    types: ['dragon', 'flying'], stats: { hp: 88, atk: 76, spd: 80 }, move: { name: 'Dragon Breath', type: 'dragon', power: 64 }, evolvesTo: null,     stage: 2 },
  nosepass:    { name: 'Nosepass',   types: ['rock'],           stats: { hp: 76, atk: 48, spd: 35 }, move: { name: 'Rock Throw',  type: 'rock',   power: 36 }, evolvesTo: null,         stage: 1, rarity: 3 },
  spheal:      { name: 'Spheal',     types: ['ice', 'water'],   stats: { hp: 62, atk: 38, spd: 32 }, move: { name: 'Ice Ball',    type: 'ice',    power: 32 }, evolvesTo: 'sealeo',     stage: 1, rarity: 3 },
  sealeo:      { name: 'Sealeo',     types: ['ice', 'water'],   stats: { hp: 90, atk: 68, spd: 55 }, move: { name: 'Ice Ball',    type: 'ice',    power: 54 }, evolvesTo: 'walrein',    stage: 2 },
  walrein:     { name: 'Walrein',    types: ['ice', 'water'],   stats: { hp: 112, atk: 84, spd: 62 }, move: { name: 'Blizzard',   type: 'ice',    power: 70 }, evolvesTo: null,         stage: 3 },

  cherubi:     { name: 'Cherubi',    types: ['grass'],          stats: { hp: 40, atk: 28, spd: 38 }, move: { name: 'Absorb',      type: 'grass',  power: 26 }, evolvesTo: 'cherrim',    stage: 1, rarity: 1 },
  cherrim:     { name: 'Cherrim',    types: ['grass'],          stats: { hp: 70, atk: 58, spd: 85 }, move: { name: 'Magical Leaf', type: 'grass', power: 46 }, evolvesTo: null,         stage: 2 },
  shellos:     { name: 'Shellos',    types: ['water'],          stats: { hp: 58, atk: 34, spd: 32 }, move: { name: 'Mud Shot',    type: 'ground', power: 30 }, evolvesTo: 'gastrodon',  stage: 1, rarity: 2 },
  gastrodon:   { name: 'Gastrodon',  types: ['water', 'ground'], stats: { hp: 102, atk: 72, spd: 45 }, move: { name: 'Muddy Water', type: 'water', power: 62 }, evolvesTo: null,        stage: 2 },
  cranidos:    { name: 'Cranidos',   types: ['rock'],           stats: { hp: 65, atk: 70, spd: 58 }, move: { name: 'Rock Slide',  type: 'rock',   power: 45 }, evolvesTo: 'rampardos',  stage: 1, rarity: 3 },
  rampardos:   { name: 'Rampardos',  types: ['rock'],           stats: { hp: 90, atk: 94, spd: 65 }, move: { name: 'Head Smash',  type: 'rock',   power: 70 }, evolvesTo: null,         stage: 2 },
  shieldon:    { name: 'Shieldon',   types: ['rock', 'steel'],  stats: { hp: 64, atk: 34, spd: 25 }, move: { name: 'Iron Defense', type: 'steel', power: 30 }, evolvesTo: 'bastiodon', stage: 1, rarity: 3 },
  bastiodon:   { name: 'Bastiodon',  types: ['rock', 'steel'],  stats: { hp: 110, atk: 60, spd: 35 }, move: { name: 'Iron Head',  type: 'steel',  power: 52 }, evolvesTo: null,         stage: 2 },
  spiritomb:   { name: 'Spiritomb',  types: ['ghost', 'dark'],  stats: { hp: 90, atk: 78, spd: 45 }, move: { name: 'Dark Pulse',  type: 'dark',   power: 60 }, evolvesTo: null,         stage: 1, rarity: 4 },

  deino:       { name: 'Deino',      types: ['dark', 'dragon'], stats: { hp: 52, atk: 40, spd: 45 }, move: { name: 'Bite',        type: 'dark',   power: 32 }, evolvesTo: 'zweilous',   stage: 1, rarity: 5 },
  zweilous:    { name: 'Zweilous',   types: ['dark', 'dragon'], stats: { hp: 78, atk: 65, spd: 62 }, move: { name: 'Dragon Pulse', type: 'dragon', power: 54 }, evolvesTo: 'hydreigon', stage: 2 },
  hydreigon:   { name: 'Hydreigon',  types: ['dark', 'dragon'], stats: { hp: 102, atk: 90, spd: 92 }, move: { name: 'Dark Pulse', type: 'dark',   power: 72 }, evolvesTo: null,         stage: 3 },
  sawk:        { name: 'Sawk',       types: ['fighting'],       stats: { hp: 68, atk: 68, spd: 75 }, move: { name: 'Low Sweep',   type: 'fighting', power: 44 }, evolvesTo: null,      stage: 1, rarity: 2 },
});

// Sprite URL helpers — Pokémon Showdown CDN
export const ANIMATED_FRONT = (id) => `https://play.pokemonshowdown.com/sprites/gen5ani/${id}.gif`;
export const ANIMATED_BACK  = (id) => `https://play.pokemonshowdown.com/sprites/gen5ani-back/${id}.gif`;
export const STATIC_FRONT   = (id) => `https://play.pokemonshowdown.com/sprites/gen5/${id}.png`;

/**
 * Pokémon mini icon (PC-box style) via the official spritesheet.
 * Showdown ships a single big sheet keyed by "icon index".
 * We use a CSS background-image trick: each icon is 40x30 at offset (col*-40, row*-30).
 * @returns {string} URL of the icon sheet
 */
export const ICONS_SHEET = 'https://play.pokemonshowdown.com/sprites/pokemonicons-sheet.png';

/**
 * Default shop cost (uniform — rarity controls availability, not price).
 */
export const SHOP_COST = 3;

export const ONLINE_TRAINERS = [
  { id: 'red', name: 'Red', sprite: 'red', generation: 1, region: 'Kanto', label: 'Gen 1' },
  { id: 'ethan', name: 'Ethan', sprite: 'ethan', generation: 2, region: 'Johto', label: 'Gen 2' },
  { id: 'brendan', name: 'Brendan', sprite: 'brendan', generation: 3, region: 'Hoenn', label: 'Gen 3' },
  { id: 'lucas', name: 'Lucas', sprite: 'lucas', generation: 4, region: 'Sinnoh', label: 'Gen 4' },
  { id: 'hilbert', name: 'Hilbert', sprite: 'hilbert', generation: 5, region: 'Unova', label: 'Gen 5' },
];

export const ONLINE_TRAINER_BY_ID = Object.fromEntries(ONLINE_TRAINERS.map((trainer) => [trainer.id, trainer]));

export const GENERATION_BASE_SPECIES = {
  0: ['caterpie', 'pidgey', 'rattata', 'magikarp', 'bulbasaur', 'charmander', 'squirtle', 'pikachu', 'vulpix', 'geodude', 'machop', 'sandshrew', 'abra', 'gastly', 'eevee', 'onix', 'snorlax', 'lapras', 'dratini'],
  1: ['caterpie', 'pidgey', 'rattata', 'magikarp', 'oddish', 'bellsprout', 'bulbasaur', 'charmander', 'squirtle', 'pikachu', 'voltorb', 'vulpix', 'geodude', 'machop', 'diglett', 'grimer', 'sandshrew', 'abra', 'gastly', 'eevee', 'staryu', 'koffing', 'magnemite', 'poliwag', 'shellder', 'rhyhorn', 'growlithe', 'onix', 'snorlax', 'lapras', 'dratini'],
  2: ['sentret', 'hoothoot', 'spinarak', 'hoppip', 'chikorita', 'cyndaquil', 'totodile', 'mareep', 'chinchou', 'teddiursa', 'tyrogue', 'wooper', 'phanpy', 'murkrow', 'misdreavus', 'houndour', 'swinub', 'heracross', 'sneasel', 'skarmory', 'larvitar'],
  3: ['zigzagoon', 'poochyena', 'taillow', 'wingull', 'lotad', 'treecko', 'torchic', 'mudkip', 'shroomish', 'nincada', 'makuhita', 'meditite', 'electrike', 'numel', 'ralts', 'aron', 'nosepass', 'duskull', 'swablu', 'spheal', 'trapinch'],
  4: ['bidoof', 'starly', 'budew', 'cherubi', 'turtwig', 'chimchar', 'piplup', 'shinx', 'buizel', 'shellos', 'cranidos', 'shieldon', 'skorupi', 'bronzor', 'drifloon', 'spiritomb', 'hippopotas', 'snover', 'riolu', 'gible'],
  5: ['patrat', 'pidove', 'sewaddle', 'tympole', 'snivy', 'tepig', 'oshawott', 'sandile', 'timburr', 'sawk', 'blitzle', 'darumaka', 'dwebble', 'drilbur', 'joltik', 'litwick', 'vanillite', 'cubchoo', 'axew', 'deino', 'larvesta'],
};

export const BASE_SPECIES_GENERATION = Object.freeze(Object.fromEntries(
  Object.entries(GENERATION_BASE_SPECIES)
    .filter(([generation]) => Number(generation) > 0)
    .flatMap(([generation, ids]) => ids.map((id) => [id, Number(generation)])),
));

const STARTER_PACK_BLUEPRINTS = {
  garden: {
    id: 'garden',
    name: 'Jardín',
    tagline: 'Seguro y de desgaste',
    plan: 'El plan verde aguanta, cura el tempo de la partida y escala sin depender de un golpe perfecto.',
  },
  tide: {
    id: 'tide',
    name: 'Marea',
    tagline: 'Riesgo con payoff',
    plan: 'El plan azul acepta un arranque irregular a cambio de picos fuertes cuando llegan las primeras evoluciones.',
  },
  dojo: {
    id: 'dojo',
    name: 'Dojo',
    tagline: 'Tempo directo',
    plan: 'El plan rojo presiona pronto, castiga bancos lentos y compra tiempo antes de que salgan las rarezas.',
  },
};

export const GENERATION_STARTER_PACKS = {
  1: {
    garden: ['bulbasaur', 'caterpie'],
    tide: ['squirtle', 'magikarp'],
    dojo: ['machop', 'rattata'],
  },
  2: {
    garden: ['chikorita', 'hoothoot'],
    tide: ['totodile', 'wooper'],
    dojo: ['cyndaquil', 'sentret'],
  },
  3: {
    garden: ['treecko', 'taillow'],
    tide: ['mudkip', 'zigzagoon'],
    dojo: ['torchic', 'ralts'],
  },
  4: {
    garden: ['turtwig', 'starly'],
    tide: ['piplup', 'shinx'],
    dojo: ['chimchar', 'bidoof'],
  },
  5: {
    garden: ['snivy', 'pidove'],
    tide: ['oshawott', 'blitzle'],
    dojo: ['tepig', 'patrat'],
  },
};

export function starterPacksForGeneration(generation = 1) {
  const packs = GENERATION_STARTER_PACKS[generation] ?? GENERATION_STARTER_PACKS[1];
  return Object.values(STARTER_PACK_BLUEPRINTS).map((pack) => ({
    ...pack,
    pokemon: [...(packs[pack.id] ?? packs.garden)],
  }));
}

const SYNERGY_BREAKPOINTS = {
  normal: [2, 4],
  fire: [2, 4],
  water: [2, 4],
  electric: [2, 3],
  grass: [2, 3],
  poison: [2, 3],
  rock: [2, 3],
  ice: [2],
  ground: [2],
  bug: [2],
  psychic: [2],
  steel: [2],
  ghost: [2],
  flying: [2],
  dragon: [2],
  fighting: [2],
};

const SHOP_RARITY_WEIGHTS = {
  1: { 1: 7, 2: 2, 3: 0, 4: 0, 5: 0 },
  2: { 1: 6, 2: 4, 3: 0, 4: 0, 5: 0 },
  3: { 1: 5, 2: 4, 3: 2, 4: 0, 5: 0 },
  4: { 1: 3, 2: 5, 3: 3, 4: 0, 5: 0 },
  5: { 1: 2, 2: 5, 3: 4, 4: 1, 5: 0 },
  6: { 1: 1, 2: 4, 3: 4, 4: 2, 5: 0 },
  7: { 1: 1, 2: 3, 3: 4, 4: 3, 5: 1 },
  8: { 1: 1, 2: 2, 3: 4, 4: 3, 5: 2 },
  9: { 1: 1, 2: 1, 3: 4, 4: 3, 5: 3 },
};

const TYPE_IDS = Object.keys(EFFECT);
const TYPE_ECONOMY_VALUE = {
  normal: -2,
  bug: -1,
  grass: 0,
  poison: 1,
  flying: 1,
  fire: 2,
  water: 2,
  electric: 3,
  fighting: 3,
  ice: 3,
  rock: 3,
  ground: 4,
  psychic: 4,
  dark: 5,
  ghost: 5,
  fairy: 6,
  steel: 6,
  dragon: 8,
};

export function allShopBaseSpeciesIds() {
  return Object.entries(SPECIES)
    .filter(([, sp]) => sp.rarity)
    .map(([id]) => id);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function offensiveTypeUtility(moveType) {
  return TYPE_IDS.reduce((score, defenderType) => {
    const mult = effectiveness(moveType, [defenderType]);
    if (mult >= 2) return score + 1.1;
    if (mult === 0) return score - 1.1;
    if (mult < 1) return score - 0.3;
    return score;
  }, 0);
}

function defensiveTypeUtility(types) {
  return TYPE_IDS.reduce((score, attackType) => {
    const mult = effectiveness(attackType, types);
    if (mult === 0) return score + 1.8;
    if (mult < 1) return score + 0.5;
    if (mult > 1) return score - (mult >= 4 ? 1.6 : 1);
    return score;
  }, 0);
}

export function typeUtilityScore(speciesOrId) {
  const species = typeof speciesOrId === 'string' ? SPECIES[speciesOrId] : speciesOrId;
  if (!species) return 0;
  const typeValue = species.types.reduce((sum, type) => sum + (TYPE_ECONOMY_VALUE[type] ?? 0), 0);
  const chartValue = offensiveTypeUtility(species.move.type) + defensiveTypeUtility(species.types);
  return Math.round(clamp(typeValue * 0.45 + chartValue * 0.35, -4, 14));
}

export function speciesPowerScore(speciesOrId) {
  const species = typeof speciesOrId === 'string' ? SPECIES[speciesOrId] : speciesOrId;
  if (!species) return 0;
  const stabBonus = species.types.includes(species.move.type) ? 8 : 0;
  const dualTypeBonus = species.types.length > 1 ? 8 : 0;
  return Math.round(
    species.stats.hp * 0.45 +
    species.stats.atk * 0.9 +
    species.stats.spd * 0.35 +
    species.move.power * 1.1 +
    (species.stage ?? 1) * 6 +
    stabBonus +
    dualTypeBonus +
    typeUtilityScore(species),
  );
}

function lineIdsFrom(speciesId) {
  const ids = [];
  const seen = new Set();
  let cur = speciesId;
  while (cur && SPECIES[cur] && !seen.has(cur)) {
    ids.push(cur);
    seen.add(cur);
    cur = SPECIES[cur].evolvesTo;
  }
  return ids;
}

function baseSpeciesForLine(speciesId) {
  return allShopBaseSpeciesIds().find((baseId) => isEvolutionAncestor(baseId, speciesId)) ?? speciesId;
}

export function lineEconomyProfile(speciesId) {
  const baseId = baseSpeciesForLine(speciesId);
  const chain = lineIdsFrom(baseId);
  const base = SPECIES[baseId];
  const finalId = chain.at(-1) ?? baseId;
  const scores = chain.map((id) => speciesPowerScore(id));
  const ceilingScore = Math.max(...scores, 0);
  const baseRarity = base?.rarity ?? 1;
  const legendary = baseRarity >= 5;
  const payoff = baseId === 'magikarp';
  let tier = 'stable';
  if (legendary) tier = 'legendary';
  else if (ceilingScore >= 250 || baseRarity >= 4) tier = 'elite';
  else if (ceilingScore >= 232 || baseRarity >= 3) tier = 'premium';
  else if (ceilingScore <= 205) tier = 'tempo';
  return { baseId, finalId, chain, baseRarity, ceilingScore, tier, legendary, payoff };
}

function economyTierMultiplier(speciesId, options = {}) {
  const profile = lineEconomyProfile(speciesId);
  const ownedLine = rosterInstances(options).some((inst) =>
    isEvolutionAncestor(profile.baseId, inst.speciesId));
  const map = {
    legendary: options.forceCounter ? 0.34 : 0.18,
    elite: 0.76,
    premium: 0.92,
    stable: 1,
    tempo: 1.12,
  };
  let multiplier = map[profile.tier] ?? 1;
  if (profile.payoff) multiplier *= ownedLine ? 1.08 : 0.84;
  if (ownedLine && profile.legendary) multiplier *= 2.05;
  return multiplier;
}

function primaryBaseSpeciesIds(generation) {
  if (Number(generation) === 0) return allShopBaseSpeciesIds();
  return GENERATION_BASE_SPECIES[generation] ?? GENERATION_BASE_SPECIES[1] ?? GENERATION_BASE_SPECIES[0];
}

function rosterInstances(options = {}) {
  return [...(options.bench ?? []), ...(options.reserve ?? [])].filter(Boolean);
}

function activeInstances(options = {}) {
  return (options.bench ?? []).filter(Boolean);
}

function lineProgressMultiplier(speciesId, roster) {
  let best = 1;
  for (const inst of roster) {
    const current = SPECIES[inst.speciesId];
    if (!current?.evolvesTo) continue;
    if (!isEvolutionAncestor(speciesId, inst.speciesId)) continue;
    const required = evolutionRequirement(inst.speciesId);
    const after = (inst.evoProgress ?? 0) + 1;
    best = Math.max(best, after >= required ? 3.1 : 2.1);
  }
  return best;
}

function typeCountsForActive(active) {
  const seenSpecies = new Set();
  const counts = {};
  for (const inst of active) {
    const species = SPECIES[inst.speciesId];
    if (!species || seenSpecies.has(species.name)) continue;
    seenSpecies.add(species.name);
    for (const type of species.types) counts[type] = (counts[type] ?? 0) + 1;
  }
  return counts;
}

function synergyMultiplier(species, active) {
  const counts = typeCountsForActive(active);
  let multiplier = 1;
  for (const type of species.types) {
    const count = counts[type] ?? 0;
    const breakpoints = SYNERGY_BREAKPOINTS[type] ?? [];
    if (count > 0) multiplier += 0.14;
    if (breakpoints.some((target) => count < target && count + 1 >= target)) multiplier += 0.62;
    else if (breakpoints.some((target) => count + 1 === target - 1)) multiplier += 0.22;
  }
  return Math.min(2.25, multiplier);
}

function matchupMultiplier(species, trainer, forceCounter = false) {
  const enemies = (trainer?.team ?? []).map((id) => SPECIES[id]).filter(Boolean);
  if (!enemies.length) return 1;
  const scores = enemies.map((enemy) => effectiveness(species.move.type, enemy.types));
  const max = Math.max(...scores);
  const avg = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  if (forceCounter && max >= 2) return 3;
  if (max >= 2 && avg >= 1.25) return 1.85;
  if (max >= 2) return 1.48;
  if (avg > 1.1) return 1.22;
  if (max === 0 && avg < 0.8) return 0.72;
  return 1;
}

function formationMultiplier(species, active) {
  const offense = species.stats.atk + species.move.power;
  const durable = species.stats.hp >= 58 || species.types.some((type) => ['rock', 'steel', 'ground', 'water', 'normal'].includes(type));
  const hasDurable = active.some((inst) => {
    const sp = SPECIES[inst.speciesId];
    return sp && (sp.stats.hp >= 58 || sp.types.some((type) => ['rock', 'steel', 'ground', 'water', 'normal'].includes(type)));
  });
  const hasCarry = active.some((inst) => {
    const sp = SPECIES[inst.speciesId];
    return sp && sp.stats.atk + sp.move.power >= 86;
  });

  let multiplier = 1;
  if (active.length < 3 && species.stats.hp >= 42) multiplier *= 1.18;
  if (!hasDurable && durable) multiplier *= 1.32;
  if (!hasCarry && offense >= 86) multiplier *= 1.25;
  if (active.length >= 3 && active.length < 5 && species.stats.spd >= 70) multiplier *= 1.12;
  return multiplier;
}

function contextualShopWeight(speciesId, options = {}) {
  const species = SPECIES[speciesId];
  const roster = rosterInstances(options);
  const active = activeInstances(options);
  return lineProgressMultiplier(speciesId, roster)
    * synergyMultiplier(species, active)
    * matchupMultiplier(species, options.trainer, options.forceCounter)
    * formationMultiplier(species, active);
}

/**
 * Returns the weighted pool of base-form species available in the shop.
 * Shops are generation-bounded by default; includeGlobal is only for explicit
 * mixed-pool modes/debug. Within that pool, evolutions, synergies, counters,
 * and missing team roles get more tickets. Duplicates are intentional weights.
 * @param {number} round - 1-indexed
 * @param {number} generation - generation-specific pool, defaults to Kanto
 * @param {{ trainer?: any, bench?: any[], reserve?: any[], includeGlobal?: boolean, forceCounter?: boolean }} options
 * @returns {string[]} weighted pool of species IDs (duplicates = higher prob)
 */
export function shopPool(round, generation = 0, options = {}) {
  const w = SHOP_RARITY_WEIGHTS[Math.min(round, 9)] ?? SHOP_RARITY_WEIGHTS[9];
  const primaryPool = new Set(primaryBaseSpeciesIds(generation));
  const allowGlobal = options.includeGlobal === true || Number(generation) === 0;
  const candidateIds = allowGlobal ? allShopBaseSpeciesIds() : [...primaryPool];
  const rarityCounts = candidateIds.reduce((counts, id) => {
    const rarity = SPECIES[id]?.rarity;
    if (rarity) counts[rarity] = (counts[rarity] ?? 0) + 1;
    return counts;
  }, {});
  const pool = [];
  for (const id of candidateIds) {
    const sp = SPECIES[id];
    if (!sp?.rarity) continue;
    const rarityWeight = w[sp.rarity] ?? 0;
    if (rarityWeight <= 0) continue;
    const generationWeight = allowGlobal && Number(generation) !== 0 && !primaryPool.has(id) ? 1 : 10;
    const rarityPopulationScale = 1 / Math.max(1, rarityCounts[sp.rarity] ?? 1);
    const repeat = Math.max(0, Math.round(
      rarityWeight *
      generationWeight *
      rarityPopulationScale *
      economyTierMultiplier(id, options) *
      contextualShopWeight(id, options),
    ));
    for (let i = 0; i < repeat; i++) pool.push(id);
  }
  return pool.length ? pool : [...primaryPool];
}

/**
 * All shop-eligible (base form) species IDs.
 */
export const BASE_SPECIES_IDS = allShopBaseSpeciesIds();

export function evolutionRequirement(speciesId) {
  const species = SPECIES[speciesId];
  const toSpecies = species?.evolvesTo ? SPECIES[species.evolvesTo] : null;
  if (!species || !toSpecies) return 0;
  const profile = lineEconomyProfile(speciesId);
  const targetScore = speciesPowerScore(toSpecies);
  const targetIsFinal = !toSpecies.evolvesTo;
  let required = Math.max(2, toSpecies.stage);

  if (profile.legendary) required += targetIsFinal ? 2 : 1;
  else if (targetIsFinal && targetScore >= 250) required += 1;
  else if (targetIsFinal && profile.baseRarity >= 4 && targetScore >= 225) required += 1;
  else if (targetIsFinal && profile.baseRarity >= 3 && targetScore >= 235) required += 1;

  if (profile.payoff && targetIsFinal) required += 1;
  // Cap at 4 copies. The previous cap of 5 was numerically unreachable in
  // a 9-round run for any non-rare line: shop pool dilution + 5 slots/round
  // means you'd see ~10 copies of each common species across the whole run,
  // and concentrating them on a single line was nearly impossible.
  return Math.max(2, Math.min(4, required));
}

export function isEvolutionAncestor(ancestorId, speciesId) {
  let cur = ancestorId;
  while (cur) {
    if (cur === speciesId) return true;
    cur = SPECIES[cur]?.evolvesTo ?? null;
  }
  return false;
}

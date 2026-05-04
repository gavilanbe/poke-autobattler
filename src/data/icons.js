// Pokémon mini-icons — the small "PC box / party menu" sprites.
// Pokémon Showdown ships them all in one big sheet; we slice it via
// background-position. Each icon is 40 × 30 px on a 12-column grid.

export const ICONS_SHEET_URL =
  'https://play.pokemonshowdown.com/sprites/pokemonicons-sheet.png';

/** Map of our species IDs → iconNum (dex order) on the PS sheet. */
export const ICON_NUM = {
  bulbasaur: 1, ivysaur: 2, venusaur: 3,
  charmander: 4, charmeleon: 5, charizard: 6,
  squirtle: 7, wartortle: 8, blastoise: 9,
  caterpie: 10, metapod: 11, butterfree: 12,
  pidgey: 16, pidgeotto: 17, pidgeot: 18,
  rattata: 19, raticate: 20,
  pikachu: 25, raichu: 26,
  sandshrew: 27, sandslash: 28,
  vulpix: 37, ninetales: 38,
  abra: 63, kadabra: 64, alakazam: 65,
  machop: 66, machoke: 67, machamp: 68,
  geodude: 74, graveler: 75, golem: 76,
  gastly: 92, haunter: 93, gengar: 94,
  onix: 95,
  magikarp: 129, gyarados: 130,
  lapras: 131,
  eevee: 133, vaporeon: 134,
  snorlax: 143,
  dratini: 147, dragonair: 148, dragonite: 149,
  chikorita: 152, bayleef: 153, meganium: 154,
  cyndaquil: 155, quilava: 156, typhlosion: 157,
  totodile: 158, croconaw: 159, feraligatr: 160,
  sentret: 161, furret: 162,
  hoothoot: 163, noctowl: 164,
  mareep: 179, flaaffy: 180, ampharos: 181,
  wooper: 194, quagsire: 195,
  larvitar: 246, pupitar: 247, tyranitar: 248,
  treecko: 252, grovyle: 253, sceptile: 254,
  torchic: 255, combusken: 256, blaziken: 257,
  mudkip: 258, marshtomp: 259, swampert: 260,
  zigzagoon: 263, linoone: 264,
  taillow: 276, swellow: 277,
  ralts: 280, kirlia: 281, gardevoir: 282,
  trapinch: 328, vibrava: 329, flygon: 330,
  turtwig: 387, grotle: 388, torterra: 389,
  chimchar: 390, monferno: 391, infernape: 392,
  piplup: 393, prinplup: 394, empoleon: 395,
  bidoof: 399, bibarel: 400,
  starly: 396, staravia: 397, staraptor: 398,
  shinx: 403, luxio: 404, luxray: 405,
  gible: 443, gabite: 444, garchomp: 445,
  snivy: 495, servine: 496, serperior: 497,
  tepig: 498, pignite: 499, emboar: 500,
  oshawott: 501, dewott: 502, samurott: 503,
  patrat: 504, watchog: 505,
  pidove: 519, tranquill: 520, unfezant: 521,
  blitzle: 522, zebstrika: 523,
  axew: 610, fraxure: 611, haxorus: 612,
};

Object.assign(ICON_NUM, {
  kakuna: 14,
  clefairy: 35,
  nidoqueen: 31, nidoking: 34,
  vileplume: 45,
  venomoth: 49,
  dugtrio: 51,
  primeape: 57,
  growlithe: 58, arcanine: 59,
  poliwrath: 62,
  victreebel: 71,
  ponyta: 77, rapidash: 78,
  magnemite: 81, magneton: 82,
  seel: 86, dewgong: 87,
  muk: 89,
  voltorb: 100,
  koffing: 109, weezing: 110,
  rhyhorn: 111, rhydon: 112,
  tangela: 114,
  seaking: 119,
  staryu: 120, starmie: 121,
  mrmime: 122,
  scyther: 123,
  jolteon: 135,
  aerodactyl: 142,
  xatu: 178,
  steelix: 208,
  sneasel: 215,
  slugma: 218,
  piloswine: 221,
  skarmory: 227,
  kingdra: 230,
  miltank: 241,
  pelipper: 279,
  vigoroth: 288, slaking: 289,
  makuhita: 296,
  nosepass: 299,
  aggron: 306,
  meditite: 307,
  electrike: 309, manectric: 310,
  numel: 322,
  torkoal: 324,
  spinda: 327,
  swablu: 333, altaria: 334,
  lunatone: 337, solrock: 338,
  whiscash: 340,
  claydol: 344,
  armaldo: 348,
  milotic: 350,
  tropius: 357,
  sealeo: 364,
  luvdisc: 370,
  metagross: 376,
  roserade: 407,
  cranidos: 408,
  bastiodon: 411,
  floatzel: 419,
  cherrim: 421,
  drifblim: 426,
  mismagius: 429,
  bronzor: 436,
  spiritomb: 442,
  lucario: 448,
  abomasnow: 460,
  electivire: 466,
  froslass: 478,
  lillipup: 506, herdier: 507,
  pansage: 511, pansear: 513, panpour: 515,
  excadrill: 530,
  swoobat: 528,
  palpitoad: 536,
  leavanny: 542,
  whirlipede: 544,
  krokorok: 552,
  dwebble: 557,
  swanna: 581,
  vanillish: 583,
  emolga: 587,
  escavalier: 589,
  beartic: 614,
  cryogonal: 615,
  accelgor: 617,
  druddigon: 621,
  bouffalant: 626,
  volcarona: 637,
});

/**
 * CSS background style string for a Pokémon mini-icon.
 * Apply via `style.cssText = pokeIconBg(speciesId)` or in a style attr.
 */
export function pokeIconBg(speciesId) {
  const num = ICON_NUM[speciesId] ?? 0;
  const left = (num % 12) * 40;
  const top = Math.floor(num / 12) * 30;
  return `background: transparent url(${ICONS_SHEET_URL}) no-repeat scroll -${left}px -${top}px;`;
}

/**
 * Returns just the background-position string (in case you want to set
 * individual properties via JS).
 */
export function pokeIconPosition(speciesId) {
  const num = ICON_NUM[speciesId] ?? 0;
  const left = (num % 12) * 40;
  const top = Math.floor(num / 12) * 30;
  return { x: -left, y: -top };
}

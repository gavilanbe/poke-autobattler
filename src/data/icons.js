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

// Species identities. These are intentionally small, readable auto-battler
// hooks: one passive per line so a team feels like characters, not only stats.

export const ABILITIES = {
  'seed-siphon': {
    name: 'Drenaje Semilla',
    text: 'Al dañar, recupera 18% del daño causado.',
  },
  'blaze-heart': {
    name: 'Corazón Ígneo',
    text: '+25% daño cuando está por debajo de 50% HP.',
  },
  'shell-guard': {
    name: 'Caparazón',
    text: 'Reduce 35% del primer golpe recibido.',
  },
  static: {
    name: 'Electricidad Estática',
    text: '30% de paralizar al atacante la primera vez que recibe daño.',
  },
  tailwind: {
    name: 'Viento Afín',
    text: 'Al inicio, el equipo gana +6% Velocidad.',
  },
  opportunist: {
    name: 'Oportunista',
    text: '+35% daño contra objetivos por debajo de 50% HP.',
  },
  splashFaith: {
    name: 'Fe Inútil',
    text: 'Cada ronda gana Ataque; si llega a Gyarados, intimida al rival.',
  },
  intimidate: {
    name: 'Intimidación',
    text: 'Al inicio, el equipo rival pierde 8% Ataque.',
  },
  sturdy: {
    name: 'Robustez',
    text: 'Sobrevive con 1 HP al primer golpe letal.',
  },
  combo: {
    name: 'Combo',
    text: 'Cada golpe conectado le da +5 Ataque.',
  },
  foresight: {
    name: 'Premonición',
    text: '+10% crítico y +5% esquiva.',
  },
  curse: {
    name: 'Maldición',
    text: 'Al caer, daña al atacante un 10% de su HP máximo.',
  },
  adaptability: {
    name: 'Adaptabilidad',
    text: 'Sus ataques con STAB tienen más impacto.',
  },
  nap: {
    name: 'Siesta',
    text: 'Recupera 5% HP al inicio de ronda.',
  },
  scaleUp: {
    name: 'Escama Creciente',
    text: 'Gana +3 Ataque y +3 Velocidad al inicio de ronda.',
  },
};

export const SPECIES_ABILITIES = {
  bulbasaur: 'seed-siphon', ivysaur: 'seed-siphon', venusaur: 'seed-siphon',
  charmander: 'blaze-heart', charmeleon: 'blaze-heart', charizard: 'blaze-heart',
  squirtle: 'shell-guard', wartortle: 'shell-guard', blastoise: 'shell-guard',
  pikachu: 'static', raichu: 'static',
  pidgey: 'tailwind', pidgeotto: 'tailwind', pidgeot: 'tailwind',
  rattata: 'opportunist', raticate: 'opportunist',
  magikarp: 'splashFaith', gyarados: 'intimidate',
  geodude: 'sturdy', graveler: 'sturdy', golem: 'sturdy', onix: 'sturdy',
  machop: 'combo', machoke: 'combo', machamp: 'combo',
  abra: 'foresight', kadabra: 'foresight', alakazam: 'foresight',
  gastly: 'curse', haunter: 'curse', gengar: 'curse',
  eevee: 'adaptability', vaporeon: 'adaptability',
  snorlax: 'nap',
  dratini: 'scaleUp', dragonair: 'scaleUp', dragonite: 'scaleUp',
  chikorita: 'seed-siphon', bayleef: 'seed-siphon', meganium: 'seed-siphon',
  treecko: 'seed-siphon', grovyle: 'seed-siphon', sceptile: 'seed-siphon',
  turtwig: 'seed-siphon', grotle: 'seed-siphon', torterra: 'seed-siphon',
  snivy: 'seed-siphon', servine: 'seed-siphon', serperior: 'seed-siphon',
  cyndaquil: 'blaze-heart', quilava: 'blaze-heart', typhlosion: 'blaze-heart',
  torchic: 'blaze-heart', combusken: 'blaze-heart', blaziken: 'blaze-heart',
  chimchar: 'blaze-heart', monferno: 'blaze-heart', infernape: 'blaze-heart',
  tepig: 'blaze-heart', pignite: 'blaze-heart', emboar: 'blaze-heart',
  totodile: 'shell-guard', croconaw: 'shell-guard', feraligatr: 'shell-guard',
  mudkip: 'shell-guard', marshtomp: 'shell-guard', swampert: 'shell-guard',
  piplup: 'shell-guard', prinplup: 'shell-guard', empoleon: 'shell-guard',
  oshawott: 'shell-guard', dewott: 'shell-guard', samurott: 'shell-guard',
  mareep: 'static', flaaffy: 'static', ampharos: 'static',
  shinx: 'static', luxio: 'static', luxray: 'static',
  blitzle: 'static', zebstrika: 'static',
  hoothoot: 'tailwind', noctowl: 'tailwind',
  taillow: 'tailwind', swellow: 'tailwind',
  starly: 'tailwind', staravia: 'tailwind', staraptor: 'tailwind',
  pidove: 'tailwind', tranquill: 'tailwind', unfezant: 'tailwind',
  sentret: 'opportunist', furret: 'opportunist',
  zigzagoon: 'opportunist', linoone: 'opportunist',
  bidoof: 'opportunist', bibarel: 'opportunist',
  patrat: 'opportunist', watchog: 'opportunist',
  wooper: 'sturdy', quagsire: 'sturdy',
  ralts: 'foresight', kirlia: 'foresight', gardevoir: 'foresight',
  larvitar: 'scaleUp', pupitar: 'scaleUp', tyranitar: 'scaleUp',
  trapinch: 'scaleUp', vibrava: 'scaleUp', flygon: 'scaleUp',
  gible: 'scaleUp', gabite: 'scaleUp', garchomp: 'scaleUp',
  axew: 'scaleUp', fraxure: 'scaleUp', haxorus: 'scaleUp',
};

export function abilityForSpecies(speciesId) {
  const id = SPECIES_ABILITIES[speciesId];
  return id ? { id, ...ABILITIES[id] } : null;
}

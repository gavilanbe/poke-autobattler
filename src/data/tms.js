// Technical Machines: one-use move lessons from the shop.
// A Pokémon can know one TM move at a time; teaching a new TM replaces the
// previous learned move, while natural evolution keeps the learned move.

/** @typedef {{ name: string, type: string, power: number }} TMMove */
/** @typedef {{
 *   id: string,
 *   name: string,
 *   move: TMMove,
 *   description: string,
 * }} TM */

/** @type {TM[]} */
export const TMS = [
  { id: 'tm-water-pulse', name: 'MT Agua Pulso', move: { name: 'Agua Pulso', type: 'water', power: 42 }, description: 'Cobertura Agua estable contra Roca, Tierra y Fuego.' },
  { id: 'tm-flamethrower', name: 'MT Lanzallamas', move: { name: 'Lanzallamas', type: 'fire', power: 45 }, description: 'Cobertura Fuego para romper Planta, Bicho, Hielo y Acero.' },
  { id: 'tm-thunderbolt', name: 'MT Rayo', move: { name: 'Rayo', type: 'electric', power: 45 }, description: 'Cobertura Eléctrica contra Agua y Volador.' },
  { id: 'tm-giga-drain', name: 'MT Gigadrenado', move: { name: 'Gigadrenado', type: 'grass', power: 40 }, description: 'Cobertura Planta contra Agua, Tierra y Roca.' },
  { id: 'tm-ice-beam', name: 'MT Rayo Hielo', move: { name: 'Rayo Hielo', type: 'ice', power: 44 }, description: 'Castiga Planta, Tierra, Volador y Dragón.' },
  { id: 'tm-karate-chop', name: 'MT Golpe Karate', move: { name: 'Golpe Karate', type: 'fighting', power: 42 }, description: 'Cobertura Lucha contra Normal, Roca, Hielo, Acero y Siniestro.' },
  { id: 'tm-sludge-bomb', name: 'MT Bomba Lodo', move: { name: 'Bomba Lodo', type: 'poison', power: 42 }, description: 'Cobertura Veneno contra Planta y Hada.' },
  { id: 'tm-earth-power', name: 'MT Tierra Viva', move: { name: 'Tierra Viva', type: 'ground', power: 44 }, description: 'Golpea Fuego, Eléctrico, Veneno, Roca y Acero.' },
  { id: 'tm-aerial-ace', name: 'MT Golpe Aéreo', move: { name: 'Golpe Aéreo', type: 'flying', power: 40 }, description: 'Cobertura Voladora contra Planta, Lucha y Bicho.' },
  { id: 'tm-psychic', name: 'MT Psíquico', move: { name: 'Psíquico', type: 'psychic', power: 46 }, description: 'Cobertura Psíquica contra Lucha y Veneno.' },
  { id: 'tm-shadow-ball', name: 'MT Bola Sombra', move: { name: 'Bola Sombra', type: 'ghost', power: 44 }, description: 'Cobertura Fantasma contra Psíquico y Fantasma.' },
  { id: 'tm-rock-slide', name: 'MT Avalancha', move: { name: 'Avalancha', type: 'rock', power: 42 }, description: 'Cobertura Roca contra Fuego, Hielo, Volador y Bicho.' },
  { id: 'tm-dragon-claw', name: 'MT Garra Dragón', move: { name: 'Garra Dragón', type: 'dragon', power: 48 }, description: 'Cobertura Dragón de alto techo contra Dragones.' },
  { id: 'tm-bug-buzz', name: 'MT Zumbido', move: { name: 'Zumbido', type: 'bug', power: 42 }, description: 'Cobertura Bicho contra Planta, Psíquico y Siniestro.' },
];

export const TMS_BY_ID = Object.fromEntries(TMS.map((tm) => [tm.id, tm]));

export function tmMove(tmId) {
  const tm = TMS_BY_ID[tmId];
  return tm ? { ...tm.move, tmId } : null;
}

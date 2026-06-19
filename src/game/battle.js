// Auto-battle simulator.
// Produces a deterministic-ish result (random rolls inside) and a log
// of events the UI can replay with animation timings.

import { SPECIES } from '../data/pokemon.js';
import { ITEMS_BY_ID } from '../data/items.js';
import { computeSynergies } from '../data/synergies.js';
import { effectiveness } from '../data/types.js';

const MAX_TURNS = 60;

/** @typedef {{
 *   side: 'player' | 'enemy',
 *   idx: number,
 *   name: string,
 *   species: any,
 *   types: string[],
 *   maxHp: number, hp: number,
 *   atk: number, spd: number,
 *   move: { name: string, type: string, power: number },
 *   item: any | null,
 *   tags: string[],
 *   defense: number,
 *   critChance: number, critMult: number,
 *   dodge: number,
 *   log: any[],
 * }} Fighter */

function createFighter(slot, side, fallbackIdx, log) {
  const species = SPECIES[slot.speciesId];
  const item = slot.item ? ITEMS_BY_ID[slot.item] : null;
  const idx = Number.isInteger(slot.boardIdx) ? slot.boardIdx : fallbackIdx;
  return {
    side, idx,
    name: species.name,
    species,
    speciesId: slot.speciesId,
    types: [...species.types],
    maxHp: species.stats.hp,
    hp: species.stats.hp,
    atk: species.stats.atk,
    spd: species.stats.spd,
    move: { ...species.move },
    item,
    tags: [],
    defense: 1,
    critChance: 0,
    critMult: 1.5,
    dodge: 0,
    log,
  };
}

function applyTrigger(fighter, trigger, ctx = {}) {
  if (!fighter.item) return ctx;
  if (fighter.item.trigger !== trigger) return ctx;
  fighter.item.apply(fighter, ctx);
  return ctx;
}

function runAfterAttackEffects(fighter, ctx) {
  for (const effect of ctx.afterAttack ?? []) effect(fighter, ctx);
}

function applySynergiesToTeam(team) {
  // We need the "bench-shape" view (slot-like) to compute synergies
  const bench = team.map((f) => ({ species: f.species }));
  const synergies = computeSynergies(bench);
  for (const s of synergies) {
    if (s.tier) s.tier.apply(team);
  }
  return synergies.filter((s) => s.tier);
}

/**
 * Run an auto-battle.
 * @param {{speciesId:string,item:string|null}[]} playerSlots - bench packed (no nulls)
 * @param {{speciesId:string,item:string|null}[]} enemySlots
 * @returns {{
 *   winner: 'player' | 'enemy' | 'draw',
 *   survivors: { player: number, enemy: number },
 *   log: any[],
 *   playerSynergies: any[],
 *   enemySynergies: any[],
 *   playerStart: any[],
 *   enemyStart: any[],
 * }}
 */
export function simulateBattle(playerSlots, enemySlots) {
  const log = [];
  const player = playerSlots.map((s, i) => createFighter(s, 'player', i, log));
  const enemy = enemySlots.map((s, i) => createFighter(s, 'enemy', i, log));

  // Apply synergies (mutates fighters)
  const playerSynergies = applySynergiesToTeam(player);
  const enemySynergies = applySynergiesToTeam(enemy);

  // Apply item 'start' triggers
  for (const f of [...player, ...enemy]) applyTrigger(f, 'start');

  // Snapshot start-of-battle stats for the UI (HP bars, etc.)
  const snap = (f) => ({
    side: f.side, idx: f.idx, name: f.name, speciesId: f.speciesId,
    maxHp: f.maxHp, hp: f.hp, atk: f.atk, spd: f.spd, types: f.types,
    move: f.move, item: f.item ? { id: f.item.id, name: f.item.name, sprite: f.item.sprite } : null,
  });
  const playerStart = player.map(snap);
  const enemyStart = enemy.map(snap);

  log.push({ kind: 'start', playerStart, enemyStart, playerSynergies, enemySynergies });

  // First-strike synergy (flying ×2): attack once before normal turns
  for (const f of [...player, ...enemy]) {
    if (f.tags.includes('firstStrike') && f.hp > 0) {
      const opp = f.side === 'player' ? enemy : player;
      const target = opp.find((x) => x.hp > 0);
      if (target) doAttack(f, target, log, true);
    }
  }

  let turn = 0;
  while (player.some((f) => f.hp > 0) && enemy.some((f) => f.hp > 0) && turn < MAX_TURNS) {
    const p = player.find((f) => f.hp > 0);
    const e = enemy.find((f) => f.hp > 0);

    // Pre-turn effects: regen tags, leftovers
    for (const f of [p, e]) {
      if (f.tags.includes('regen12')) {
        const heal = Math.round(f.maxHp * 0.12);
        const before = f.hp;
        f.hp = Math.min(f.maxHp, f.hp + heal);
        if (f.hp !== before) log.push({ kind: 'heal', side: f.side, idx: f.idx, amount: f.hp - before, source: 'regen' });
      } else if (f.tags.includes('regen6')) {
        const heal = Math.round(f.maxHp * 0.06);
        const before = f.hp;
        f.hp = Math.min(f.maxHp, f.hp + heal);
        if (f.hp !== before) log.push({ kind: 'heal', side: f.side, idx: f.idx, amount: f.hp - before, source: 'regen' });
      }
      applyTrigger(f, 'preTurn');
    }

    // Order by speed (random tiebreak)
    const order = p.spd === e.spd
      ? (Math.random() < 0.5 ? [p, e] : [e, p])
      : (p.spd > e.spd ? [p, e] : [e, p]);

    for (const att of order) {
      if (att.hp <= 0) continue;
      const oppTeam = att.side === 'player' ? enemy : player;
      const def = oppTeam.find((f) => f.hp > 0);
      if (!def) break;
      doAttack(att, def, log, false);
    }

    turn++;
    log.push({ kind: 'turnEnd', turn });
  }

  const playerAlive = player.filter((f) => f.hp > 0).length;
  const enemyAlive = enemy.filter((f) => f.hp > 0).length;
  let winner = 'draw';
  if (playerAlive > enemyAlive) winner = 'player';
  else if (enemyAlive > playerAlive) winner = 'enemy';

  log.push({ kind: 'end', winner, playerAlive, enemyAlive });

  return {
    winner,
    survivors: { player: playerAlive, enemy: enemyAlive },
    log,
    playerSynergies,
    enemySynergies,
    playerStart,
    enemyStart,
  };
}

function doAttack(att, def, log, isFirstStrike) {
  // Dodge
  if (Math.random() < (def.dodge ?? 0)) {
    log.push({ kind: 'dodge', att: snapRef(att), def: snapRef(def) });
    return;
  }

  const stab = att.types.includes(att.move.type) ? 1.5 : 1;
  const typeMult = effectiveness(att.move.type, def.types);
  const isCrit = Math.random() < (att.critChance ?? 0);
  const critMult = isCrit ? (att.critMult ?? 1.35) : 1;
  const penetrate = att.tags.includes('penetrate30') ? 0.7 : 1;

  let outgoing = 0;
  if (typeMult > 0) {
    outgoing = att.atk * (att.move.power / 50) * stab * typeMult * critMult;
    outgoing = Math.round(outgoing * (def.defense ?? 1) * penetrate);
    outgoing = Math.max(1, outgoing);
  }

  const ctx = { outgoing, incoming: 0, bonusGold: 0, log };
  applyTrigger(att, 'onAttack', ctx);
  outgoing = ctx.outgoing;

  ctx.incoming = outgoing;
  if (outgoing > 0) applyTrigger(def, 'onTakeHit', ctx);
  const final = ctx.incoming;
  ctx.finalDamage = final;

  if (final > 0) def.hp = Math.max(0, def.hp - final);

  log.push({
    kind: 'attack',
    att: snapRef(att),
    def: snapRef(def),
    move: { name: att.move.name, type: att.move.type },
    damage: final,
    typeMult,
    crit: isCrit,
    firstStrike: isFirstStrike,
    defHp: def.hp, defMaxHp: def.maxHp,
  });

  // Paralyze on first hit (electric synergy 3+)
  if (final > 0 && att.tags.includes('paralyzeOnFirstHit') && !att.tags.includes('paralyzeUsed')) {
    def.spd = Math.round(def.spd * 0.5);
    att.tags.push('paralyzeUsed');
    log.push({ kind: 'status', side: def.side, idx: def.idx, status: 'paralyzed' });
  }

  if (def.hp <= 0) {
    log.push({ kind: 'faint', side: def.side, idx: def.idx, name: def.name });
    applyTrigger(att, 'onKill', ctx);
    applyTrigger(def, 'onDeath', ctx);
  }

  runAfterAttackEffects(att, ctx);

  if (att.hp <= 0) {
    log.push({ kind: 'faint', side: att.side, idx: att.idx, name: att.name });
  }
}

function snapRef(f) {
  return { side: f.side, idx: f.idx, name: f.name };
}

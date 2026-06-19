// Sequential auto-battle simulator (Hearthstone Battlegrounds-style).
// Each round, every alive fighter takes ONE attack in initiative order
// (speed descending). Output is an ordered list of events with no timestamps;
// the UI plays them step-by-step at a fixed pace so the action is readable.

import { SPECIES } from '../data/pokemon.js';
import { ITEMS_BY_ID } from '../data/items.js';
import { computeSynergies } from '../data/synergies.js';
import { effectiveness, isRangedType } from '../data/types.js';
import { laneRole } from '../data/lanes.js';
import { abilityForSpecies } from '../data/abilities.js';
import { BADGES_BY_ID } from '../data/badges.js';
import { applyRankedBattlePerk } from '../data/ranked.js';
import { createRng } from './rng.js';

const MAX_ROUNDS = 30;

function createFighter(slot, side, fallbackIdx) {
  const species = SPECIES[slot.speciesId];
  const item = slot.item ? ITEMS_BY_ID[slot.item] : null;
  const idx = Number.isInteger(slot.boardIdx) ? slot.boardIdx : fallbackIdx;
  const lane = laneRole(idx);
  const ability = abilityForSpecies(slot.speciesId);
  const fighter = {
    side, idx,
    name: species.name,
    species,
    speciesId: slot.speciesId,
    types: [...species.types],
    maxHp: species.stats.hp,
    hp: species.stats.hp,
    atk: species.stats.atk,
    spd: species.stats.spd,
    move: { ...(slot.move ?? species.move) },
    item,
    ability,
    tags: [],
    defense: 1,
    critChance: 0,
    critMult: 1.5,
    dodge: 0,
    poisonStacks: 0,
    bonusGold: 0,
    damageDone: 0,
    damageTaken: 0,
    healingDone: 0,
    kills: 0,
    abilityTriggers: 0,
    abilityUsed: {},
    lane: {
      id: lane.id,
      short: lane.short,
      label: lane.label,
      desc: lane.desc,
    },
  };
  applyInnateStart(fighter);
  lane.apply(fighter);
  return fighter;
}

function applyInnateStart(fighter) {
  switch (fighter.ability?.id) {
    case 'sturdy':
      fighter.tags.push('innateSturdy');
      break;
    case 'foresight':
      fighter.critChance += 0.10;
      fighter.dodge += 0.05;
      break;
    case 'adaptability':
      fighter.tags.push('adaptability');
      break;
    case 'blaze-heart':
      fighter.tags.push('blazeHeart');
      break;
    case 'shell-guard':
      fighter.tags.push('shellGuard');
      break;
    case 'opportunist':
      fighter.tags.push('opportunist');
      break;
    case 'seed-siphon':
      fighter.tags.push('seedSiphon');
      break;
    case 'combo':
      fighter.tags.push('combo');
      break;
    case 'curse':
      fighter.tags.push('curse');
      break;
    case 'nap':
      fighter.tags.push('nap');
      break;
    case 'scaleUp':
      fighter.tags.push('scaleUp');
      break;
    case 'splashFaith':
      fighter.tags.push('splashFaith');
      break;
    default:
      break;
  }
}

function applyTrigger(fighter, trigger, ctx = {}) {
  if (!fighter.item || fighter.item.trigger !== trigger) return ctx;
  fighter.item.apply(fighter, ctx);
  return ctx;
}

function runAfterAttackEffects(fighter, ctx) {
  for (const effect of ctx.afterAttack ?? []) effect(fighter, ctx);
}

function applySynergiesToTeam(team) {
  const bench = team.map((f) => ({ species: f.species }));
  const synergies = computeSynergies(bench);
  for (const s of synergies) if (s.tier) s.tier.apply(team);
  return synergies.filter((s) => s.tier);
}

function applyRoundProgression(trainer, enemy) {
  const round = Math.max(1, Number(trainer?.round) || 1);
  if (String(trainer?.rule?.id ?? '').startsWith('rival_link')) return;
  if (round <= 1) return;
  const hpMult = 1 + (round - 1) * 0.025;
  const atkMult = 1 + (round - 1) * 0.02;
  const spdMult = 1 + Math.max(0, round - 4) * 0.01;
  const moveMult = 1 + Math.max(0, round - 5) * 0.012;
  enemy.forEach((f) => {
    f.maxHp = Math.round(f.maxHp * hpMult);
    f.hp = f.maxHp;
    f.atk = Math.round(f.atk * atkMult);
    f.spd = Math.round(f.spd * spdMult);
    f.move.power = Math.round(f.move.power * moveMult);
  });
}

function applyLeaderRule(trainer, enemy, _player, events) {
  const rule = trainer?.rule;
  if (!rule) return;
  events.push({ kind: 'callout', text: `${trainer.name}: ${rule.name} — ${rule.text}` });

  switch (rule.id) {
    case 'rock_wall':
      enemy.forEach((f) => { f.defense *= 0.88; });
      break;
    case 'misty_current':
      enemy.forEach((f) => {
        if (f.types.includes('water')) f.spd = Math.round(f.spd * 1.15);
      });
      break;
    case 'surge_initiative': {
      // Only the fastest electric attacks first; the rest get +12% Speed.
      // Stacking firstStrike on every electric (3 free attacks vs an
      // unevolved player team in round 3) was the documented wall.
      const electrics = enemy.filter((f) => f.types.includes('electric'));
      const fastest = electrics.sort((a, b) => b.spd - a.spd)[0];
      if (fastest) fastest.tags.push('firstStrike');
      electrics.forEach((f) => {
        if (f !== fastest) f.spd = Math.round(f.spd * 1.12);
      });
      break;
    }
    case 'erika_growth':
      enemy.forEach((f) => f.tags.push('regen6'));
      break;
    case 'koga_toxic':
      enemy.forEach((f) => f.tags.push('poisonOnHit'));
      break;
    case 'sabrina_focus':
      enemy.forEach((f) => {
        f.critChance += 0.08;
        f.dodge += 0.06;
      });
      break;
    case 'blaine_overheat':
      enemy.forEach((f) => {
        if (f.types.includes('fire')) f.atk = Math.round(f.atk * 1.18);
      });
      break;
    case 'giovanni_boss':
      enemy.forEach((f) => {
        f.maxHp = Math.round(f.maxHp * 1.12);
        f.hp = f.maxHp;
        f.defense *= 0.9;
      });
      break;
    case 'lance_champion':
      enemy.forEach((f) => {
        if (f.types.includes('dragon') || f.types.includes('flying')) {
          f.atk = Math.round(f.atk * 1.12);
          f.spd = Math.round(f.spd * 1.12);
        }
      });
      break;
    default:
      break;
  }
}

function pushAbility(events, f, text) {
  f.abilityTriggers += 1;
  events.push({
    kind: 'ability',
    side: f.side,
    idx: f.idx,
    name: f.name,
    ability: f.ability?.name ?? 'Habilidad',
    text,
  });
}

function applyTeamStartAbilities(team, opponents, events) {
  const tailwinds = team.filter((f) => f.ability?.id === 'tailwind');
  if (tailwinds.length) {
    team.forEach((f) => { f.spd = Math.round(f.spd * (1 + 0.06 * tailwinds.length)); });
    pushAbility(events, tailwinds[0], `Viento Afín impulsa la Velocidad del equipo.`);
  }

  const intimidators = team.filter((f) => f.ability?.id === 'intimidate');
  if (intimidators.length) {
    opponents.forEach((f) => { f.atk = Math.max(1, Math.round(f.atk * 0.92)); });
    pushAbility(events, intimidators[0], `Intimidación reduce el Ataque rival.`);
  }
}

function applyBadgeRewards(badgeIds, player, enemy, events) {
  for (const id of badgeIds) {
    const badge = BADGES_BY_ID[id];
    if (!badge) continue;
    switch (id) {
      case 'badge-vanguard':
        player.forEach((f) => {
          if (f.lane.id === 'front' || f.lane.id === 'guard') f.defense *= 0.92;
        });
        break;
      case 'badge-current':
        player.forEach((f) => {
          if (f.types.includes('water')) {
            f.maxHp = Math.round(f.maxHp * 1.10);
            f.hp = f.maxHp;
            f.spd = Math.round(f.spd * 1.10);
          }
        });
        break;
      case 'badge-spark': {
        const fastest = [...player].sort((a, b) => b.spd - a.spd)[0];
        if (fastest) fastest.tags.push('firstStrike');
        break;
      }
      case 'badge-garden':
        player.forEach((f) => f.tags.push('badgeRegen5'));
        break;
      case 'badge-venom':
        player.forEach((f) => f.tags.push('poisonOnFirstHit'));
        break;
      case 'badge-mind':
        player.forEach((f) => {
          f.critChance += 0.06;
          f.dodge += 0.04;
        });
        break;
      case 'badge-volcano':
        player.forEach((f) => f.tags.push('badgeVolcano'));
        break;
      case 'badge-earth':
        player.forEach((f) => {
          if (f.lane.id === 'front' || f.lane.id === 'guard') {
            f.maxHp = Math.round(f.maxHp * 1.10);
            f.hp = f.maxHp;
          }
        });
        if (player.length >= 5) {
          player.forEach((f) => {
            f.maxHp = Math.round(f.maxHp * 1.06);
            f.hp = f.maxHp;
          });
        }
        break;
      case 'badge-champion':
        player.forEach((f) => {
          if (f.types.includes('dragon') || f.types.includes('flying')) f.atk = Math.round(f.atk * 1.12);
        });
        break;
      case 'badge-cobweb':
        player.forEach((f) => {
          if (f.types.includes('bug') || f.types.includes('poison')) {
            f.critChance += 0.08;
            f.dodge += 0.06;
          }
        });
        break;
      case 'badge-breeze':
        player.forEach((f) => {
          if (f.types.includes('flying') || f.types.includes('fairy')) {
            f.dodge += 0.10;
            f.spd = Math.round(f.spd * 1.06);
          }
        });
        break;
      case 'badge-forge':
        player.forEach((f) => {
          if (f.types.includes('steel') || f.types.includes('rock')) {
            f.defense *= 0.90;
            f.maxHp = Math.round(f.maxHp * 1.06);
            f.hp = f.maxHp;
          }
        });
        break;
      case 'badge-treasure':
        // No combat effect — its value is paid out at round start in state.js.
        break;
      default:
        break;
    }
    events.push({ kind: 'callout', text: `${badge.name}: ${badge.text}` });
  }
}

function applyLeagueRematchAssist(lossStreak, player, events) {
  const stacks = Math.min(6, Math.max(0, Number(lossStreak) || 0));
  if (!stacks) return;
  const hpMult = 1 + stacks * 0.10;
  const atkMult = 1 + stacks * 0.08;
  const spdMult = 1 + stacks * 0.05;
  player.forEach((f) => {
    f.maxHp = Math.round(f.maxHp * hpMult);
    f.hp = f.maxHp;
    f.atk = Math.round(f.atk * atkMult);
    f.spd = Math.round(f.spd * spdMult);
  });
  events.push({
    kind: 'callout',
    text: `Revancha x${stacks}: tu equipo estudia al líder y entra con más HP, Ataque y Velocidad.`,
  });
}

/**
 * Pick a target. Range tagging based on move type:
 *  - Melee (physical types): always hits the front-most living slot.
 *    Tanks at slot 0 protect the squishy damage dealers behind them.
 *  - Ranged (special types): weighted by slot index, favoring the
 *    backline. Slot N has weight (N+1), so slot 0 = 1, slot 4 = 5.
 *    Snipers can punch through your formation but it's not guaranteed.
 *
 * This makes EVERY slot tactical, not just slot 0.
 */
function pickTarget(attacker, opponents, rng) {
  const alive = opponents.filter((op) => op.hp > 0);
  if (!alive.length) return null;
  const ranged = isRangedType(attacker?.move?.type);
  if (!ranged) {
    // Melee: front-most (lowest idx) alive
    return alive.slice().sort((a, b) => a.idx - b.idx)[0];
  }
  // Ranged: weighted random by slot index (deeper = more likely)
  const weights = alive.map((f) => (f.idx ?? 0) + 1);
  const total = weights.reduce((sum, w) => sum + w, 0);
  const roll = (rng?.float ? rng.float() : Math.random()) * total;
  let acc = 0;
  for (let i = 0; i < alive.length; i++) {
    acc += weights[i];
    if (roll <= acc) return alive[i];
  }
  return alive[alive.length - 1];
}

function ref(f) {
  return { side: f.side, idx: f.idx, name: f.name, speciesId: f.speciesId };
}

/**
 * Cheap deterministic matchup forecast: runs the simulator 3 times with
 * fixed seeds and aggregates the winner into a {wins, losses, draws} tally.
 * Used by the shop coach bar to display estimated odds before combat.
 * Cached by a hash of the team composition so re-rendering the shop
 * doesn't repeat work.
 */
let predictionCache = { key: null, value: null };
export function predictMatchup(playerSlots, enemySlots, trainer = null, options = {}) {
  const key = JSON.stringify({
    p: playerSlots.map((s) => s ? { id: s.speciesId, item: s.item ?? null, move: s.move?.type ?? null, idx: s.boardIdx ?? null } : null),
    e: enemySlots.map((s) => s ? { id: s.speciesId, item: s.item ?? null, move: s.move?.type ?? null } : null),
    t: trainer?.name ?? null,
    r: trainer?.round ?? null,
    b: options.badges ?? [],
    ls: options.league?.lossStreak ?? 0,
  });
  if (predictionCache.key === key) return predictionCache.value;
  if (!playerSlots.length || !enemySlots.length) {
    const empty = { wins: 0, losses: 0, draws: 0, total: 0, winPct: 0 };
    predictionCache = { key, value: empty };
    return empty;
  }
  let wins = 0;
  let losses = 0;
  let draws = 0;
  const seeds = ['predict-a', 'predict-b', 'predict-c'];
  for (const seed of seeds) {
    const result = simulateRealtime(playerSlots, enemySlots, trainer, { ...options, seed });
    if (result.winner === 'player') wins += 1;
    else if (result.winner === 'enemy') losses += 1;
    else draws += 1;
  }
  const total = seeds.length;
  const winPct = Math.round((wins + draws * 0.5) * 100 / total);
  const value = { wins, losses, draws, total, winPct };
  predictionCache = { key, value };
  return value;
}

/**
 * Run a sequential auto-battle.
 * @returns {{ winner, survivors, events, rounds, playerSynergies, enemySynergies, playerStart, enemyStart }}
 */
export function simulateRealtime(playerSlots, enemySlots, trainer = null, options = {}) {
  const rng = options.rng ?? createRng(options.seed ?? 'battle');
  const player = playerSlots.map((s, i) => createFighter(s, 'player', i));
  const enemy  = enemySlots.map((s, i)  => createFighter(s, 'enemy', i));

  const playerSyn = applySynergiesToTeam(player);
  const enemySyn  = applySynergiesToTeam(enemy);

  /** @type {any[]} */
  const events = [];
  applyRankedBattlePerk(options.ranked?.player, player, events, 'player');
  applyRankedBattlePerk(options.ranked?.enemy, enemy, events, 'enemy');
  applyRoundProgression(trainer, enemy);
  applyLeaderRule(trainer, enemy, player, events);
  applyBadgeRewards(options.badges ?? [], player, enemy, events);
  applyLeagueRematchAssist(options.league?.lossStreak, player, events);
  applyTeamStartAbilities(player, enemy, events);
  applyTeamStartAbilities(enemy, player, events);

  for (const f of [...player, ...enemy]) applyTrigger(f, 'start');

  const snap = (f) => ({
    side: f.side, idx: f.idx, name: f.name, speciesId: f.speciesId,
    maxHp: f.maxHp, hp: f.hp, atk: f.atk, spd: f.spd, types: f.types,
    move: f.move, lane: f.lane,
    item: f.item ? { id: f.item.id, name: f.item.name, sprite: f.item.sprite } : null,
    ability: f.ability ? { id: f.ability.id, name: f.ability.name, text: f.ability.text } : null,
  });
  const playerStart = player.map(snap);
  const enemyStart  = enemy.map(snap);

  let round = 0;

  // ── First-strike (synergy "iniciativa") ──────────────────────────────
  const firstStrikers = [...player, ...enemy]
    .filter((f) => f.tags.includes('firstStrike') && f.hp > 0)
    .sort((a, b) => b.spd - a.spd);
  if (firstStrikers.length) {
    events.push({ kind: 'callout', text: '¡Iniciativa! Atacan primero...' });
    for (const att of firstStrikers) {
      const opp = att.side === 'player' ? enemy : player;
      const target = pickTarget(att, opp, rng);
      if (target && target.hp > 0) doAttack(att, target, events, rng, { player, enemy });
    }
  }

  // ── Main loop: rounds ────────────────────────────────────────────────
  while (
    round < MAX_ROUNDS &&
    player.some((f) => f.hp > 0) &&
    enemy.some((f) => f.hp > 0)
  ) {
    // Initiative: all alive, sorted by speed desc. Ties broken by side
    // (player slightly preferred, then random) for a tiny edge to the player.
    const order = [...player, ...enemy]
      .filter((f) => f.hp > 0)
      .sort((a, b) => {
        if (b.spd !== a.spd) return b.spd - a.spd;
        if (a.side !== b.side) return a.side === 'player' ? -1 : 1;
        return a.idx - b.idx;
      });

    events.push({ kind: 'roundStart', round: round + 1 });

    // Last Stand: when a side has only one fighter left, that fighter
    // unlocks +25% Atk and +20% Spd. Applied silently — no callout to
    // keep the battle log clean.
    [player, enemy].forEach((side) => {
      const alive = side.filter((f) => f.hp > 0);
      if (alive.length === 1 && !alive[0].tags.includes('lastStandActive')) {
        const f = alive[0];
        f.tags.push('lastStandActive');
        f.atk = Math.round(f.atk * 1.25);
        f.spd = Math.round(f.spd * 1.20);
      }
    });

    // Pre-turn regen / item triggers
    for (const f of order) {
      if (f.poisonStacks > 0) doPoison(f, events);
      if (f.hp <= 0) continue;
      if (f.tags.includes('scaleUp')) doScaleUp(f, events);
      if (f.tags.includes('splashFaith')) doSplashFaith(f, events);
      if (f.tags.includes('regen12')) doRegen(f, 0.12, events);
      else if (f.tags.includes('regen6')) doRegen(f, 0.06, events);
      else if (f.tags.includes('badgeRegen5')) doRegen(f, 0.05, events, 'insignia');
      if (f.tags.includes('nap')) doRegen(f, 0.05, events, 'siesta');
      applyTrigger(f, 'preTurn', { log: events });
    }

    for (const att of order) {
      if (att.hp <= 0) continue; // got KO'd this round
      const opp = att.side === 'player' ? enemy : player;
      const target = pickTarget(att, opp, rng);
      if (!target) break; // other side empty
      doAttack(att, target, events, rng, { player, enemy });
      // Early-out if a side is wiped mid-round
      if (!player.some((f) => f.hp > 0) || !enemy.some((f) => f.hp > 0)) break;
    }
    round++;
  }

  const playerAlive = player.filter((f) => f.hp > 0).length;
  const enemyAlive  = enemy.filter((f) => f.hp > 0).length;
  const playerHp = player.reduce((sum, f) => sum + Math.max(0, f.hp), 0);
  const enemyHp = enemy.reduce((sum, f) => sum + Math.max(0, f.hp), 0);
  let winner = 'draw';
  if (playerAlive > enemyAlive) winner = 'player';
  else if (enemyAlive > playerAlive) winner = 'enemy';
  else if (playerHp > enemyHp) winner = 'player';
  else if (enemyHp > playerHp) winner = 'enemy';

  events.push({ kind: 'end', winner, playerAlive, enemyAlive, playerHp, enemyHp });

  return {
    winner,
    survivors: { player: playerAlive, enemy: enemyAlive },
    events,
    rounds: round,
    playerSynergies: playerSyn,
    enemySynergies: enemySyn,
    playerStart,
    enemyStart,
    bonusGold: player.reduce((sum, f) => sum + (f.bonusGold ?? 0), 0),
    playerBonusGold: player.reduce((sum, f) => sum + (f.bonusGold ?? 0), 0),
    enemyBonusGold: enemy.reduce((sum, f) => sum + (f.bonusGold ?? 0), 0),
    report: buildBattleReport(player, enemy),
    seed: options.seed ?? null,
  };
}

function doPoison(f, events) {
  const frac = f.poisonStacks >= 2 ? 0.10 : 0.06;
  const damage = Math.max(1, Math.round(f.maxHp * frac));
  f.hp = Math.max(0, f.hp - damage);
  f.damageTaken += damage;
  events.push({
    kind: 'poison',
    side: f.side, idx: f.idx, name: f.name,
    amount: damage, hp: f.hp, maxHp: f.maxHp,
  });
  if (f.hp <= 0) events.push({ kind: 'faint', side: f.side, idx: f.idx, name: f.name });
}

function doRegen(f, frac, events, source = 'regen') {
  if (f.hp >= f.maxHp) return;
  const heal = Math.round(f.maxHp * frac);
  if (heal <= 0) return;
  const before = f.hp;
  f.hp = Math.min(f.maxHp, f.hp + heal);
  if (f.hp !== before) {
    f.healingDone += f.hp - before;
    events.push({
      kind: 'heal',
      side: f.side, idx: f.idx, name: f.name,
      amount: f.hp - before, hp: f.hp, maxHp: f.maxHp, source,
    });
  }
}

function doScaleUp(f, events) {
  f.atk += 3;
  f.spd += 3;
  pushAbility(events, f, `${f.name} crece: +3 ATQ / +3 VEL.`);
}

function doSplashFaith(f, events) {
  f.atk += 4;
  pushAbility(events, f, `${f.name} insiste en saltar. +4 ATQ.`);
}

function doAttack(att, def, events, rng, teams = null) {
  // Dodge first
  if (rng.float() < (def.dodge ?? 0)) {
    events.push({
      kind: 'dodge',
      from: ref(att), to: ref(def),
      move: { name: att.move.name, type: att.move.type },
    });
    return;
  }

  const stab = att.types.includes(att.move.type) ? 1.5 : 1;
  const typeMult = effectiveness(att.move.type, def.types);
  // Type chain: hitting with the same move-type two attacks in a row gives
  // a small follow-up bonus. Encourages committing to a type identity in
  // formation (vs. mixing for synergies only).
  const chainBonus = att.lastMoveType === att.move.type ? 1.10 : 1;
  const isCrit = rng.float() < (att.critChance ?? 0);
  // Crit multiplier reduced from 1.5 to 1.35 to dampen RNG variance.
  // Combined with STAB (1.5) and type advantage (2x), 1.5 crits produced
  // 4.5x damage spikes that one-shot 80HP fighters; 1.35 keeps crits
  // meaningful without being run-deciding.
  const critMult = isCrit ? (att.critMult ?? 1.35) : 1;
  const penetrate = att.tags.includes('penetrate30') ? 0.7 : 1;
  const swarm = att.tags.includes('swarm') && att.hp <= att.maxHp * 0.5 ? 1.35 : 1;
  // Blaze Heart (ability) and badgeVolcano (Cinnabar badge) both grant a
  // last-stand damage boost. They no longer compete: we take the larger of
  // the two so a Cinnabar holder running a Blaze ability still benefits.
  const lowHp = att.hp <= att.maxHp * 0.5;
  const blazeMult = att.tags.includes('blazeHeart') && lowHp ? 1.25 : 1;
  const volcanoMult = att.tags.includes('badgeVolcano') && lowHp ? 1.2 : 1;
  const blaze = Math.max(blazeMult, volcanoMult);
  const volcano = 1; // folded into `blaze` above; kept variable for the multiplier line readability
  const opportunist = att.tags.includes('opportunist') && def.hp <= def.maxHp * 0.5 ? 1.35 : 1;
  const adaptability = att.tags.includes('adaptability') && stab > 1 ? 1.15 : 1;

  let outgoing = 0;
  if (typeMult > 0) {
    outgoing = att.atk * (att.move.power / 50) * stab * typeMult * critMult * swarm * blaze * volcano * opportunist * adaptability * chainBonus;
    outgoing = Math.round(outgoing * (def.defense ?? 1) * penetrate);
    outgoing = Math.max(1, outgoing);
  }
  // Track the move type for the next attack's chain check.
  att.lastMoveType = att.move.type;

  const ctx = { outgoing, incoming: 0, log: events };
  applyTrigger(att, 'onAttack', ctx);
  outgoing = ctx.outgoing;

  ctx.incoming = outgoing;
  if (outgoing > 0) {
    if (def.tags.includes('shellGuard') && !def.abilityUsed.shellGuard) {
      ctx.incoming = Math.max(1, Math.round(ctx.incoming * 0.65));
      def.abilityUsed.shellGuard = true;
      pushAbility(events, def, `Caparazón reduce el primer impacto.`);
    }
    if (def.tags.includes('innateSturdy') && !def.abilityUsed.sturdy && def.hp - ctx.incoming <= 0) {
      ctx.incoming = Math.max(0, def.hp - 1);
      def.abilityUsed.sturdy = true;
      pushAbility(events, def, `Robustez lo deja en pie con 1 HP.`);
    }
    applyTrigger(def, 'onTakeHit', ctx);
  }
  const final = ctx.incoming;
  ctx.finalDamage = final;

  if (final > 0) def.hp = Math.max(0, def.hp - final);
  att.damageDone += final;
  def.damageTaken += final;

  events.push({
    kind: 'attack',
    from: ref(att),
    to: ref(def),
    move: { name: att.move.name, type: att.move.type },
    damage: final,
    typeMult,
    crit: isCrit,
    swarm: swarm > 1,
    blaze: blaze > 1,
    volcano: volcano > 1,
    opportunist: opportunist > 1,
    adaptability: adaptability > 1,
    stab: stab > 1,
    defHp: def.hp,
    defMaxHp: def.maxHp,
  });

  if (final > 0 && att.tags.includes('seedSiphon')) {
    const heal = Math.max(1, Math.round(final * 0.18));
    const before = att.hp;
    att.hp = Math.min(att.maxHp, att.hp + heal);
    if (att.hp !== before) {
      att.healingDone += att.hp - before;
      pushAbility(events, att, `Drenaje Semilla recupera ${att.hp - before} HP.`);
      events.push({
        kind: 'heal',
        side: att.side, idx: att.idx, name: att.name,
        amount: att.hp - before, hp: att.hp, maxHp: att.maxHp, source: 'habilidad',
      });
    }
  }

  if (final > 0 && att.tags.includes('combo')) {
    att.atk += 5;
    pushAbility(events, att, `Combo aumenta su Ataque.`);
  }

  if (final > 0 && att.tags.includes('paralyzeOnFirstHit') && !att.tags.includes('paralyzeUsed')) {
    def.spd = Math.round(def.spd * 0.5);
    att.tags.push('paralyzeUsed');
    events.push({ kind: 'status', side: def.side, idx: def.idx, name: def.name, status: 'paralyzed' });
  }

  if (final > 0 && att.tags.includes('mudOnFirstHit') && !att.tags.includes('mudUsed')) {
    def.spd = Math.max(1, Math.round(def.spd * 0.7));
    att.tags.push('mudUsed');
    events.push({ kind: 'status', side: def.side, idx: def.idx, name: def.name, status: 'mud' });
  }

  if (final > 0 && att.tags.includes('poisonOnFirstHit') && !att.abilityUsed.badgePoison) {
    def.poisonStacks = Math.max(def.poisonStacks ?? 0, 1);
    att.abilityUsed.badgePoison = true;
    events.push({ kind: 'status', side: def.side, idx: def.idx, name: def.name, status: 'poisoned' });
  }

  if (final > 0 && def.hp > 0 && (att.tags.includes('poisonOnHit') || att.tags.includes('toxicOnHit'))) {
    const stacks = att.tags.includes('toxicOnHit') ? 2 : 1;
    def.poisonStacks = Math.max(def.poisonStacks ?? 0, stacks);
    events.push({ kind: 'status', side: def.side, idx: def.idx, name: def.name, status: stacks > 1 ? 'toxic' : 'poisoned' });
  }

  if (final > 0 && def.ability?.id === 'static' && !def.abilityUsed.static && rng.float() < 0.3) {
    att.spd = Math.round(att.spd * 0.5);
    def.abilityUsed.static = true;
    pushAbility(events, def, `Electricidad Estática paraliza a ${att.name}.`);
    events.push({ kind: 'status', side: att.side, idx: att.idx, name: att.name, status: 'paralyzed' });
  }

  if (def.hp <= 0) {
    events.push({ kind: 'faint', side: def.side, idx: def.idx, name: def.name });
    att.kills += 1;
    applyTrigger(att, 'onKill', ctx);
    // Revenge: when an ally falls, the surviving teammates rally with +6%
    // Atk per stack (caps at +18%). Applied silently — the player will
    // notice through damage popups, not a banner.
    const allies = teams ? (def.side === 'player' ? teams.player : teams.enemy) : null;
    if (Array.isArray(allies)) {
      for (const mate of allies) {
        if (mate === def || mate.hp <= 0) continue;
        mate.revengeStacks = (mate.revengeStacks ?? 0) + 1;
        if (mate.revengeStacks <= 3) {
          mate.atk = Math.round(mate.atk * 1.06);
        }
      }
    }
    if (def.tags.includes('curse')) {
      const curseDamage = Math.max(1, Math.round(att.maxHp * 0.10));
      att.hp = Math.max(0, att.hp - curseDamage);
      def.abilityTriggers += 1;
      events.push({
        kind: 'ability',
        side: def.side,
        idx: def.idx,
        name: def.name,
        ability: def.ability?.name ?? 'Maldición',
        text: `${def.name} maldice a ${att.name}.`,
      });
      events.push({
        kind: 'recoil',
        side: att.side, idx: att.idx, name: att.name,
        amount: curseDamage, hp: att.hp, maxHp: att.maxHp,
      });
      att.damageTaken += curseDamage;
    }
  }

  runAfterAttackEffects(att, ctx);

  if (att.hp <= 0) {
    events.push({ kind: 'faint', side: att.side, idx: att.idx, name: att.name });
  }
}

function fighterReport(f) {
  return {
    side: f.side,
    idx: f.idx,
    speciesId: f.speciesId,
    name: f.name,
    damageDone: f.damageDone,
    damageTaken: f.damageTaken,
    healingDone: f.healingDone,
    kills: f.kills,
    hp: f.hp,
    maxHp: f.maxHp,
    abilityTriggers: f.abilityTriggers,
    ability: f.ability ? { id: f.ability.id, name: f.ability.name } : null,
    score: f.damageDone + f.kills * 42 + f.healingDone * 0.6 + Math.max(0, f.hp) * 0.35 + f.abilityTriggers * 8,
  };
}

function buildBattleReport(player, enemy) {
  const playerReport = player.map(fighterReport);
  const enemyReport = enemy.map(fighterReport);
  const byScore = (a, b) => b.score - a.score;
  const mvp = [...playerReport].sort(byScore)[0] ?? null;
  const threat = [...enemyReport].sort(byScore)[0] ?? null;
  const totals = {
    playerDamage: playerReport.reduce((sum, f) => sum + f.damageDone, 0),
    enemyDamage: enemyReport.reduce((sum, f) => sum + f.damageDone, 0),
    playerKills: playerReport.reduce((sum, f) => sum + f.kills, 0),
    enemyKills: enemyReport.reduce((sum, f) => sum + f.kills, 0),
    abilityTriggers: playerReport.reduce((sum, f) => sum + f.abilityTriggers, 0),
  };
  return {
    player: playerReport,
    enemy: enemyReport,
    mvp,
    threat,
    totals,
  };
}

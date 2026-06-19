import { SPECIES } from './pokemon.js';

export const RANKED_TRAINER_PROFILES = {
  red: {
    id: 'red',
    name: 'Fundamentos',
    short: 'Kanto compacto y flexible',
    upside: 'Con 2-3 Pokémon activos, el equipo gana +18% HP y Ataque.',
    downside: 'Con banco lleno, pierde 8% Ataque y 8% Velocidad.',
  },
  ethan: {
    id: 'ethan',
    name: 'Aguante',
    short: 'Johto resiste y pivota',
    upside: 'Sus dos primeras derrotas quitan 1 HP menos.',
    downside: 'El equipo tiene -7% Ataque y las victorias dan 1 oro menos.',
  },
  brendan: {
    id: 'brendan',
    name: 'Tempo',
    short: 'Hoenn presiona temprano',
    upside: 'En rondas 1-2, el equipo gana +5% Velocidad y las victorias dan +1 oro.',
    downside: 'El equipo tiene -8% HP y las derrotas duelen +1 HP.',
  },
  lucas: {
    id: 'lucas',
    name: 'Ingeniería',
    short: 'Sinnoh escala por piezas',
    upside: 'Los Pokémon evolucionados ganan +7% HP y Ataque; desde ronda 3, tener evolución da +1 oro.',
    downside: 'Las formas base tienen -5% HP; sin evolución desde ronda 3, -1 oro.',
  },
  hilbert: {
    id: 'hilbert',
    name: 'Adaptación',
    short: 'Teselia gana por variedad',
    upside: 'Con 5+ tipos únicos, gana +6% Velocidad y +4% Ataque; con 6+ tipos desde ronda 3, +1 oro.',
    downside: 'Con 3+ Pokémon y menos de 4 tipos únicos, el equipo tiene -5% HP; desde ronda 3 pierde 1 oro.',
  },
};

const BALANCE = {
  red: {
    compactMin: 2,
    compactMax: 3,
    compactHpAtk: 0.18,
    fullAtk: -0.08,
    fullSpd: -0.08,
  },
  ethan: {
    teamAtk: -0.07,
    protectedLosses: 2,
  },
  brendan: {
    tempoRounds: 2,
    tempoSpd: 0.05,
    teamHp: -0.08,
  },
  lucas: {
    evolvedHpAtk: 0.07,
    baseHp: -0.05,
    economyRound: 3,
  },
  hilbert: {
    battleTypes: 5,
    economyTypes: 6,
    weakTypes: 4,
    wideSpd: 0.06,
    wideAtk: 0.04,
    narrowHp: -0.05,
    economyRound: 3,
  },
};

export function rankedProfileForTrainer(trainerId) {
  return RANKED_TRAINER_PROFILES[trainerId] ?? RANKED_TRAINER_PROFILES.red;
}

function trainerIdFor(player) {
  return player?.trainerId ?? player?.id ?? 'red';
}

function scaleHp(fighter, pct) {
  fighter.maxHp = Math.max(1, Math.round(fighter.maxHp * (1 + pct)));
  fighter.hp = Math.max(1, Math.round(fighter.hp * (1 + pct)));
}

function scaleAtk(fighter, pct) {
  fighter.atk = Math.max(1, Math.round(fighter.atk * (1 + pct)));
}

function scaleSpd(fighter, pct) {
  fighter.spd = Math.max(1, Math.round(fighter.spd * (1 + pct)));
}

function uniqueTypesFromInstances(instances = []) {
  const types = new Set();
  for (const inst of instances) {
    if (!inst) continue;
    const species = inst.species ?? SPECIES[inst.speciesId];
    for (const type of species?.types ?? []) types.add(type);
  }
  return types;
}

function evolvedCount(player) {
  return (player?.bench ?? []).filter((inst) => SPECIES[inst?.speciesId]?.stage > 1).length;
}

function currentRoundFor(player) {
  return (player?.results?.length ?? 0) + 1;
}

export function applyRankedBattlePerk(player, team, events, side = 'player') {
  if (!player || !team?.length) return;
  const trainerId = trainerIdFor(player);
  const profile = rankedProfileForTrainer(trainerId);
  const label = player?.name ?? (side === 'enemy' ? 'Rival' : 'Tu entrenador');
  const push = (text) => events?.push?.({ kind: 'callout', text: `${label}: ${profile.name} - ${text}` });

  if (trainerId === 'red') {
    if (team.length >= BALANCE.red.compactMin && team.length <= BALANCE.red.compactMax) {
      team.forEach((fighter) => { scaleHp(fighter, BALANCE.red.compactHpAtk); scaleAtk(fighter, BALANCE.red.compactHpAtk); });
      push('core compacto reforzado.');
    } else if (team.length >= 5) {
      team.forEach((fighter) => { scaleAtk(fighter, BALANCE.red.fullAtk); scaleSpd(fighter, BALANCE.red.fullSpd); });
      push('banco lleno, menos precisión de plan.');
    }
    return;
  }

  if (trainerId === 'brendan') {
    if (currentRoundFor(player) <= BALANCE.brendan.tempoRounds) {
      team.forEach((fighter) => scaleSpd(fighter, BALANCE.brendan.tempoSpd));
      push('tempo inicial a cambio de fragilidad.');
    } else {
      push('el pico de tempo ya pasó.');
    }
    team.forEach((fighter) => scaleHp(fighter, BALANCE.brendan.teamHp));
    return;
  }

  if (trainerId === 'ethan') {
    team.forEach((fighter) => scaleAtk(fighter, BALANCE.ethan.teamAtk));
    push('juega largo, pero pega menos.');
    return;
  }

  if (trainerId === 'lucas') {
    team.forEach((fighter) => {
      if ((fighter.species?.stage ?? 1) > 1) {
        scaleHp(fighter, BALANCE.lucas.evolvedHpAtk);
        scaleAtk(fighter, BALANCE.lucas.evolvedHpAtk);
      } else {
        scaleHp(fighter, BALANCE.lucas.baseHp);
      }
    });
    push('las evoluciones cargan el plan.');
    return;
  }

  if (trainerId === 'hilbert') {
    const uniqueTypes = uniqueTypesFromInstances(team).size;
    if (uniqueTypes >= BALANCE.hilbert.battleTypes) {
      team.forEach((fighter) => { scaleSpd(fighter, BALANCE.hilbert.wideSpd); scaleAtk(fighter, BALANCE.hilbert.wideAtk); });
      push('draft amplio activado.');
    } else if (team.length >= 3 && uniqueTypes < BALANCE.hilbert.weakTypes) {
      team.forEach((fighter) => scaleHp(fighter, BALANCE.hilbert.narrowHp));
      push('pocos tipos, menos aguante.');
    }
  }
}

export function adjustRankedDamage(player, damage, resultKey) {
  if (resultKey !== 'lose' || damage <= 0) return damage;
  const trainerId = trainerIdFor(player);
  if (trainerId === 'ethan' && (player?.losses ?? 0) < BALANCE.ethan.protectedLosses) return Math.max(1, damage - 1);
  if (trainerId === 'brendan') return damage + 1;
  return damage;
}

export function adjustRankedIncome(player, income, resultKey, round) {
  const trainerId = trainerIdFor(player);
  let perkBonus = 0;

  if (resultKey === 'bye') {
    return {
      ...income,
      perkBonus,
      perkName: rankedProfileForTrainer(trainerId).name,
      total: income.total,
    };
  }

  if (trainerId === 'ethan' && resultKey === 'win') perkBonus -= 1;
  if (trainerId === 'brendan' && resultKey === 'win' && round <= BALANCE.brendan.tempoRounds) perkBonus += 1;
  if (trainerId === 'lucas' && round >= BALANCE.lucas.economyRound) {
    const evolved = evolvedCount(player);
    if (evolved >= 1) perkBonus += 1;
    else if (evolved === 0) perkBonus -= 1;
  }
  if (trainerId === 'hilbert' && round >= BALANCE.hilbert.economyRound) {
    const uniqueTypes = uniqueTypesFromInstances(player?.bench).size;
    if (uniqueTypes >= BALANCE.hilbert.economyTypes) perkBonus += 1;
    else if (uniqueTypes < BALANCE.hilbert.weakTypes) perkBonus -= 1;
  }

  return {
    ...income,
    perkBonus,
    perkName: rankedProfileForTrainer(trainerId).name,
    total: Math.max(0, income.total + perkBonus),
  };
}

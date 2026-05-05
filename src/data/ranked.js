import { SPECIES } from './pokemon.js';

export const RANKED_TRAINER_PROFILES = {
  red: {
    id: 'red',
    name: 'Fundamentos',
    short: 'Kanto compacto y flexible',
    upside: 'Con 3 o menos Pokémon, el equipo gana +8% HP y Ataque.',
    downside: 'Con banco lleno, pierde 5% Velocidad: no puede abusar de su pool amplio.',
  },
  ethan: {
    id: 'ethan',
    name: 'Aguante',
    short: 'Johto resiste y pivota',
    upside: 'Las derrotas quitan 1 HP menos.',
    downside: 'Las victorias dan 1 oro menos.',
  },
  brendan: {
    id: 'brendan',
    name: 'Tempo',
    short: 'Hoenn presiona temprano',
    upside: 'El más rápido ataca primero y las victorias dan +1 oro.',
    downside: 'El equipo tiene -4% HP y las derrotas duelen +1 HP.',
  },
  lucas: {
    id: 'lucas',
    name: 'Ingeniería',
    short: 'Sinnoh escala por piezas',
    upside: 'Los Pokémon evolucionados ganan +8% HP y Ataque.',
    downside: 'Las formas base tienen -6% HP.',
  },
  hilbert: {
    id: 'hilbert',
    name: 'Adaptación',
    short: 'Teselia gana por variedad',
    upside: 'Con 5+ tipos únicos, gana +10% Velocidad y +5% Ataque.',
    downside: 'Con menos de 4 tipos únicos, el equipo tiene -6% HP.',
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

export function applyRankedBattlePerk(player, team, events, side = 'player') {
  if (!player || !team?.length) return;
  const trainerId = trainerIdFor(player);
  const profile = rankedProfileForTrainer(trainerId);
  const label = player?.name ?? (side === 'enemy' ? 'Rival' : 'Tu entrenador');
  const push = (text) => events?.push?.({ kind: 'callout', text: `${label}: ${profile.name} - ${text}` });

  if (trainerId === 'red') {
    if (team.length <= 3) {
      team.forEach((fighter) => { scaleHp(fighter, 0.08); scaleAtk(fighter, 0.08); });
      push('core compacto reforzado.');
    } else if (team.length >= 5) {
      team.forEach((fighter) => scaleSpd(fighter, -0.05));
      push('banco lleno, menos velocidad.');
    }
    return;
  }

  if (trainerId === 'brendan') {
    const fastest = [...team].sort((a, b) => b.spd - a.spd)[0];
    if (fastest) fastest.tags.push('firstStrike');
    team.forEach((fighter) => scaleHp(fighter, -0.04));
    push('tempo inicial a cambio de fragilidad.');
    return;
  }

  if (trainerId === 'lucas') {
    team.forEach((fighter) => {
      if ((fighter.species?.stage ?? 1) > 1) {
        scaleHp(fighter, 0.08);
        scaleAtk(fighter, 0.08);
      } else {
        scaleHp(fighter, -0.06);
      }
    });
    push('las evoluciones cargan el plan.');
    return;
  }

  if (trainerId === 'hilbert') {
    const uniqueTypes = uniqueTypesFromInstances(team).size;
    if (uniqueTypes >= 5) {
      team.forEach((fighter) => { scaleSpd(fighter, 0.10); scaleAtk(fighter, 0.05); });
      push('draft amplio activado.');
    } else if (uniqueTypes < 4) {
      team.forEach((fighter) => scaleHp(fighter, -0.06));
      push('pocos tipos, menos aguante.');
    }
  }
}

export function adjustRankedDamage(player, damage, resultKey) {
  if (resultKey !== 'lose' || damage <= 0) return damage;
  const trainerId = trainerIdFor(player);
  if (trainerId === 'ethan') return Math.max(1, damage - 1);
  if (trainerId === 'brendan') return damage + 1;
  return damage;
}

export function adjustRankedIncome(player, income, resultKey, round) {
  const trainerId = trainerIdFor(player);
  let perkBonus = 0;

  if (trainerId === 'ethan' && resultKey === 'win') perkBonus -= 1;
  if (trainerId === 'brendan' && resultKey === 'win') perkBonus += 1;
  if (trainerId === 'lucas' && round >= 3) {
    const evolved = evolvedCount(player);
    if (evolved >= 2) perkBonus += 1;
    else if (evolved === 0) perkBonus -= 1;
  }
  if (trainerId === 'hilbert' && round >= 3) {
    const uniqueTypes = uniqueTypesFromInstances(player?.bench).size;
    if (uniqueTypes >= 5) perkBonus += 1;
    else if (uniqueTypes < 3) perkBonus -= 1;
  }

  return {
    ...income,
    perkBonus,
    perkName: rankedProfileForTrainer(trainerId).name,
    total: Math.max(0, income.total + perkBonus),
  };
}

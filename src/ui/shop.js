// Pre-battle preparation scene.
// Lean layout: compact run state → one coach read → active team → shop.
// Deeper tactical views stay available in the advanced drawer.

import { effectiveMove, el, slotCard, itemSlotCard, tmSlotCard, typeBadge, miniIcon, toast, hideTooltip, showPokemonTooltip, moveTooltip } from './components.js';
import {
  state,
  RULES,
  currentTrainer,
  currentLeagueTrainers,
  buyShop,
  buySelectedItemForBench,
  buySelectedItemForReserve,
  buySelectedTmForBench,
  buySelectedTmForReserve,
  cancelSelectedItem,
  moveSelectedHeldItemTo,
  scoutCounterShop,
  selectHeldItem,
  selectShopItem,
  selectShopTm,
  sellBench,
  sellReserve,
  swapRosterSlots,
  promoteReserve,
  autoArrangeFormation,
  rollShop,
  toggleShopLock,
  startBattle,
  readyRivalPlayer,
  readyOnlinePlayer,
  currentRivalPlayer,
  currentRivalOpponent,
  previewEvolutionForShop,
  returnToTitle,
} from '../state.js';
import { computeSynergies, SYNERGIES_BY_TYPE } from '../data/synergies.js';
import { TYPE_COLORS, TYPE_NAMES_ES, effectiveness } from '../data/types.js';
import { TRAINER_SPRITE } from '../data/trainers.js';
import { ANIMATED_FRONT, SPECIES, STATIC_FRONT } from '../data/pokemon.js';
import { ITEMS_BY_ID } from '../data/items.js';
import { TMS_BY_ID } from '../data/tms.js';
import { laneRole } from '../data/lanes.js';
import { openTutorial } from './tutorial.js';
import { BADGES_BY_ID } from '../data/badges.js';
import { rankedProfileForTrainer } from '../data/ranked.js';
import { playSfx } from '../audio/music.js';

export function renderPlay() {
  const trainer = currentTrainer();
  return el('div', { class: 'prep-view prep-view-lean' }, [
    renderHeader(trainer),
    el('main', { class: 'prep-cockpit prep-cockpit-lean' }, [
      el('div', { class: 'prep-main-stack' }, [
        state.mode === 'rival' ? renderRivalDuelStrip() : renderLeagueStrip(),
        renderCoachBar(trainer),
        renderTeamRow(),
        renderShopRow(),
        renderAdvancedShelf(trainer),
      ]),
    ]),
  ]);
}

// ── League map (9 trainers, badges) ─────────────────────────────────

function renderLeagueStrip() {
  const trainers = currentLeagueTrainers();
  return el('section', { class: 'league-strip', 'aria-label': 'Progreso de liga' }, [
    el('span', { class: 'league-strip-label' }, ['LIGA']),
    el('div', { class: 'league-strip-list' },
      trainers.map((t, i) => {
        const round = i + 1;
        const result = state.results[i];
        const isCurrent = state.round === round;
        const isPast = state.round > round;
        const isFuture = state.round < round;
        let stateClass = '';
        if (isPast) stateClass = result === 'win' ? 'won' : (result === 'draw' ? 'drew' : 'lost');
        if (isCurrent) stateClass = 'current';
        if (isFuture) stateClass = 'future';
        return el('div', {
          class: `league-dot ${stateClass}`,
          title: `${round}. ${t.name} - ${TYPE_NAMES_ES[t.theme]}${isPast ? ` - ${result === 'win' ? 'GANADO' : result === 'draw' ? 'EMPATE' : 'PERDIDO'}` : ''}`,
        }, [
          el('img', {
            class: 'pixel',
            src: TRAINER_SPRITE(t.sprite),
            alt: t.name,
            onerror: function () { this.style.display = 'none'; },
          }),
          el('span', { class: 'league-dot-num' }, [String(round)]),
          isCurrent ? el('span', { class: 'league-dot-current' }, ['VS']) : null,
        ]);
      }),
    ),
  ]);
}

function renderRivalDuelStrip() {
  const player = currentRivalPlayer();
  const opponent = currentRivalOpponent();
  const rival = state.rival;
  const isOnline = rival?.transport === 'online';
  const pips = Array.from({ length: rival.maxRounds }, (_, i) => {
    const round = i + 1;
    const p1Result = isOnline ? player?.results?.[i] : rival.players[0].results[i];
    const p2Result = isOnline ? opponent?.results?.[i] : rival.players[1].results[i];
    const cls = [
      'rival-round-pip',
      round === rival.round ? 'current' : '',
      isOnline
        ? p1Result === 'win' ? 'win' : p1Result === 'lose' ? 'lose' : p1Result === 'bye' ? 'bye' : p1Result === 'draw' ? 'draw' : ''
        : p1Result === 'win' ? 'p1' : p2Result === 'win' ? 'p2' : p1Result === 'draw' ? 'draw' : '',
    ].filter(Boolean).join(' ');
    return el('span', { class: cls, title: `Ronda ${round}` }, [String(round)]);
  });

  return el('section', { class: 'rival-duel-strip', 'aria-label': 'Rival Link' }, [
    rivalDuelTrainer(player, 'active'),
    el('div', { class: 'rival-duel-core' }, [
      el('span', {}, [isOnline ? 'ONLINE LINK' : 'RIVAL LINK']),
      el('strong', {}, [`${rival.round}/${rival.maxRounds}`]),
      el('div', { class: 'rival-round-pips' }, pips),
    ]),
    rivalDuelTrainer(opponent, opponent?.ready ? 'ready' : '', isOnline ? 'RIVAL RONDA' : 'RIVAL'),
  ]);
}

function rivalDuelTrainer(player, tone = '', label = 'RIVAL') {
  const team = (player?.bench ?? []).filter(Boolean);
  return el('div', { class: `rival-duel-trainer ${tone}` }, [
    el('img', {
      class: 'pixel',
      src: TRAINER_SPRITE(player?.sprite ?? 'red'),
      alt: player?.name ?? 'Jugador',
    }),
    el('div', { class: 'rival-duel-copy' }, [
      el('span', {}, [player?.ready ? 'LISTO' : tone === 'active' ? 'TURNO' : label]),
      el('strong', {}, [player?.name ?? 'Jugador']),
      el('em', {}, [`${player?.region ? `Gen ${player.generation} · ` : ''}HP ${player?.hp ?? 0}/12 · ${team.length}/5`]),
    ]),
    el('div', { class: 'rival-duel-team' },
      team.length
        ? team.map((inst) => el('span', {}, [miniIcon(inst.speciesId)]))
        : [el('span', { class: 'rival-duel-empty' }, ['?'])]),
  ]);
}

function renderLeagueMap() {
  const trainers = currentLeagueTrainers();
  return el('section', { class: 'league-map' }, [
    el('div', { class: 'league-map-label' }, ['◆ LIGA POKÉMON ◆']),
    el('div', { class: 'league-map-list' },
      trainers.map((t, i) => {
        const round = i + 1;
        const result = state.results[i];
        const isCurrent = state.round === round;
        const isPast = state.round > round;
        const isFuture = state.round < round;
        let stateClass = '';
        if (isPast) stateClass = result === 'win' ? 'won' : (result === 'draw' ? 'drew' : 'lost');
        if (isCurrent) stateClass = 'current';
        if (isFuture) stateClass = 'future';
        return el('div', {
          class: `league-cell ${stateClass}`,
          title: `${round}. ${t.name} — ${TYPE_NAMES_ES[t.theme]}${isPast ? ` · ${result === 'win' ? 'GANADO' : result === 'draw' ? 'EMPATE' : 'PERDIDO'}` : ''}`,
        }, [
          el('div', { class: 'league-cell-num' }, [String(round)]),
          el('div', { class: 'league-cell-portrait' }, [
            el('img', {
              class: 'pixel',
              src: TRAINER_SPRITE(t.sprite),
              onerror: function () { this.style.display = 'none'; },
            }),
          ]),
          el('div', {
            class: 'league-cell-name',
            style: { '--type-color': TYPE_COLORS[t.theme] },
          }, [t.name]),
          isPast && result === 'win'
            ? el('div', { class: 'league-cell-badge' }, ['🏅'])
            : isPast
              ? el('div', { class: 'league-cell-badge dim' }, ['✕'])
              : isCurrent
                ? el('div', { class: 'league-cell-badge cur' }, ['▶'])
                : null,
        ]);
      }),
    ),
  ]);
}

// ── Header ───────────────────────────────────────────────────────────

function renderHeader(trainer) {
  const interest = Math.min(3, Math.floor(state.gold / 5));
  const rivalPlayer = state.mode === 'rival' ? currentRivalPlayer() : null;
  const opponent = state.mode === 'rival' ? currentRivalOpponent() : null;
  const totalRounds = state.mode === 'rival' ? state.rival.maxRounds : currentLeagueTrainers().length;
  const isOnline = state.rival?.transport === 'online';
  const brandTitle = isOnline ? 'ONLINE' : state.mode === 'rival' ? 'RIVAL' : 'POKECHESS';
  const brandSub = isOnline
    ? `${rivalPlayer?.name ?? 'Jugador'} · Sala ${state.rival?.online?.code ?? ''}`
    : state.mode === 'rival'
      ? `Turno de ${rivalPlayer?.name}`
      : 'Liga auto-batalla';
  const vsText = isOnline ? 'SALA ' : 'VS ';
  const vsName = isOnline
    ? `${state.rival?.online?.code ?? ''} · ${state.rival?.players?.filter((p) => p?.connected).length ?? 0}/${state.rival?.maxPlayers ?? 5}`
    : (opponent?.name ?? trainer.name).toUpperCase();
  return el('header', { class: 'prep-header', dataset: { tour: 'economy' } }, [
    el('div', { class: 'h-left' }, [
      el('button', {
        class: 'btn btn-ghost btn-sm btn-nav-exit',
        title: state.mode === 'rival' ? 'Salir de Rival Link' : 'Abandonar run',
        onClick: () => {
          playSfx('cancel');
          if (confirm(state.mode === 'rival' ? '¿Salir del Rival Link?' : '¿Abandonar partida?')) returnToTitle();
        },
      }, ['◀']),
      el('div', { class: 'brand' }, [
        el('span', { class: 'brand-dot' }),
        el('span', { class: 'brand-copy' }, [
          el('strong', {}, [brandTitle]),
          el('span', {}, [brandSub]),
        ]),
      ]),
    ]),
    el('div', { class: 'h-center' }, [
      el('div', { class: 'h-round' }, [
        el('span', { class: 'h-round-label' }, ['RONDA']),
        el('span', { class: 'h-round-num' }, [`${state.round}/${totalRounds}`]),
        el('span', { class: 'h-round-vs' }, [vsText, el('strong', {}, [vsName])]),
      ]),
    ]),
    el('div', { class: 'h-right' }, [
      el('div', { class: 'h-stats' }, [
        el('span', { class: 'stat-pill gold' }, [
          el('span', { class: 'stat-label' }, ['ORO']),
          el('strong', {}, [String(state.gold)]),
        ]),
        el('span', { class: `stat-pill hp ${state.hp <= 3 ? 'low' : ''}` }, [
          el('span', { class: 'stat-label' }, ['HP']),
          el('strong', {}, [`${state.hp}/${RULES.STARTING_HP}`]),
        ]),
        el('span', { class: 'stat-pill interest' }, [
          el('span', { class: 'stat-label' }, ['INT']),
          el('strong', {}, [`+${interest}`]),
        ]),
        state.streak > 0 ? el('span', { class: 'stat-pill streak' }, [
          el('span', { class: 'stat-label' }, ['RACHA']),
          el('strong', {}, [`×${state.streak}`]),
        ]) : null,
        state.badges.length > 0 ? el('span', { class: 'stat-pill badge' }, [
          el('span', { class: 'stat-label' }, ['INS']),
          el('strong', {}, [String(state.badges.length)]),
        ]) : null,
      ]),
      el('button', {
        class: 'btn btn-ghost btn-sm btn-icon',
        title: 'Cómo se juega',
        onClick: () => openTutorial({ manual: true }),
      }, ['?']),
    ]),
  ]);
}

// ── Arena scene ──────────────────────────────────────────────────────

function renderArena(trainer) {
  const filled = state.bench.filter(Boolean).length;
  const reserve = state.reserve.filter(Boolean).length;
  return el('section', { class: 'prep-arena' }, [
    el('div', { class: 'arena-bg-sky' }),
    el('div', { class: 'arena-bg-ground' }),

    // YOU (left)
    el('div', { class: 'arena-side left' }, [
      el('div', { class: 'arena-platform-shadow' }),
      el('img', {
        class: 'arena-trainer-sprite pixel',
        src: TRAINER_SPRITE(state.playerTrainer?.sprite ?? 'red'),
        alt: state.playerTrainer?.name ?? 'Tú',
        onerror: function () { this.style.display = 'none'; },
      }),
      el('div', { class: 'arena-trainer-label' }, [
        el('div', { class: 'al-name' }, [(state.playerTrainer?.name ?? 'TÚ').toUpperCase()]),
        el('div', { class: 'al-meta' }, [`${filled}/${RULES.BENCH_SLOTS} activos · ${reserve}/${RULES.RESERVE_SLOTS} reserva`]),
      ]),
      el('div', { class: 'arena-team-row' }, renderTeamMiniIcons()),
    ]),

    // VS center
    el('div', { class: 'arena-vs' }, [
      el('div', { class: 'vs-bolt' }, ['VS']),
      el('div', { class: 'vs-spark' }),
    ]),

    // RIVAL (right)
    el('div', { class: 'arena-side right' }, [
      el('div', { class: 'arena-platform-shadow' }),
      el('img', {
        class: 'arena-trainer-sprite pixel',
        src: TRAINER_SPRITE(trainer.sprite),
        alt: trainer.name,
        onerror: function () { this.style.display = 'none'; },
      }),
      el('div', { class: 'arena-trainer-label rival' }, [
        el('div', { class: 'al-name' }, [trainer.name.toUpperCase()]),
        el('div', { class: 'al-meta' }, [trainer.tagline]),
        el('div', { class: 'al-tag' }, [
          'Tipo: ', typeBadge(trainer.theme),
        ]),
      ]),
      el('div', { class: 'arena-team-row rival' }, renderRivalMiniIcons(trainer)),
    ]),
  ]);
}

function renderTeamMiniIcons() {
  const items = [];
  for (let i = 0; i < RULES.BENCH_SLOTS; i++) {
    const inst = state.bench[i];
    if (inst) {
      const wrap = el('div', { class: 'mini-slot has' }, [miniIcon(inst.speciesId)]);
      wrap.addEventListener('mouseenter', (e) => showPokemonTooltip(e, inst));
      wrap.addEventListener('mouseleave', hideTooltip);
      wrap.addEventListener('mousemove', moveTooltip);
      items.push(wrap);
    } else {
      items.push(el('div', { class: 'mini-slot empty' }, [el('span', { class: 'mini-pokeball' })]));
    }
  }
  return items;
}

function renderRivalMiniIcons(trainer) {
  const items = [];
  for (let i = 0; i < RULES.BENCH_SLOTS; i++) {
    const speciesId = trainer.team[i];
    if (speciesId) {
      const inst = { id: 'rival_' + i, speciesId, item: trainer.itemsByIdx?.[i] ?? null };
      const wrap = el('div', { class: 'mini-slot has rival' }, [miniIcon(speciesId)]);
      wrap.addEventListener('mouseenter', (e) => showPokemonTooltip(e, inst));
      wrap.addEventListener('mouseleave', hideTooltip);
      wrap.addEventListener('mousemove', moveTooltip);
      items.push(wrap);
    } else {
      items.push(el('div', { class: 'mini-slot empty' }));
    }
  }
  return items;
}

// ── Narrator dialog (Pokémon-style) ─────────────────────────────────

function renderDialog() {
  const filled = state.bench.filter(Boolean).length;
  const rosterCount = filled + state.reserve.filter(Boolean).length;
  const trainer = currentTrainer();
  const synergies = computeSynergies(state.bench);
  const activeSyn = synergies.filter((s) => s.tier);
  const selectedItem = state.selectedItemShopIdx != null ? state.shop[state.selectedItemShopIdx] : null;
  const selectedTm = state.selectedTmShopIdx != null ? state.shop[state.selectedTmShopIdx] : null;
  const selectedHeldItem = selectedHeldItemInfo();
  const lastAttempt = state.results[state.round - 1];

  let speaker = 'PROFESOR';
  let text;

  // Detect evolution opportunity in shop (priority hint)
  const evolveTip = (() => {
    for (const slot of state.shop) {
      if (!slot || slot.kind !== 'pokemon') continue;
      const match = state.bench.find((b) => b && b.speciesId === slot.speciesId);
      const evo = previewEvolutionForShop(slot.speciesId);
      if (match || evo) {
        const from = SPECIES[evo?.fromSpeciesId ?? slot.speciesId];
        const to = SPECIES[evo?.toSpeciesId];
        if (from && to) {
          if (evo.willEvolve) return `💡 Compra ${SPECIES[slot.speciesId].name}: ${from.name} evoluciona a ${to.name}.`;
          return `💡 Compra ${SPECIES[slot.speciesId].name}: ${from.name} avanza EVO ${evo.after}/${evo.required}.`;
        }
      }
    }
    return null;
  })();

  if (selectedHeldItem) {
    text = `Elige otro Pokémon activo o de reserva para mover ${selectedHeldItem.item.name}. Si ya lleva objeto, los intercambia.`;
  } else if (selectedTm?.kind === 'tm') {
    const tm = TMS_BY_ID[selectedTm.tmId];
    text = `Elige qué Pokémon activo o de reserva aprenderá ${tm.move.name}. La MT reemplaza su ataque actual.`;
  } else if (selectedItem?.kind === 'item') {
    const item = ITEMS_BY_ID[selectedItem.itemId];
    text = `Elige un Pokémon activo o de reserva para llevar ${item.name}. Puedes reemplazar un objeto anterior.`;
  } else if (lastAttempt === 'lose') {
    text = `Revancha contra ${trainer.name}. Usa "COUNTER" si necesitas ataques eficaces contra su equipo.`;
  } else if (lastAttempt === 'draw') {
    text = `Empate contra ${trainer.name}. Un objeto bien colocado o cambiar la frontline puede romper la paridad.`;
  } else if (rosterCount === 0) {
    text = `¡Bienvenido, entrenador! Recluta tu primer Pokémon en el Pokémart (cada uno cuesta ${RULES.SHOP_COST}💰).`;
  } else if (evolveTip) {
    text = evolveTip;
  } else if (filled === 1) {
    text = `Recluta más Pokémon. Junta 2 del mismo tipo para activar sinergias.`;
  } else if (state.round === 1 && activeSyn.length === 0 && filled < 3) {
    text = `Buen avance. ¿Pruebas a juntar 2 Pokémon del mismo tipo?`;
  } else if (activeSyn.length > 0) {
    const syn = activeSyn[0];
    const def = SYNERGIES_BY_TYPE[syn.type];
    text = `¡Sinergia ${TYPE_NAMES_ES[syn.type]} ${def.icon} activa! ${syn.tier.label}.`;
  } else if (filled >= RULES.BENCH_SLOTS) {
    text = `Equipo activo completo. Usa la reserva para guardar líneas de evolución y adapta la formación antes de ${trainer.name}.`;
  } else {
    text = `Tu equipo está creciendo. Pulsa "¡A COMBATIR!" cuando estés listo.`;
  }

  return el('section', { class: 'prep-dialog' }, [
    el('div', { class: 'pd-portrait' }, [
      el('span', { class: 'pd-prof-emoji' }, ['👴']),
    ]),
    el('div', { class: 'pd-body' }, [
      el('div', { class: 'pd-speaker' }, [speaker]),
      el('div', { class: 'pd-text' }, [text]),
    ]),
    el('div', { class: 'pd-arrow' }, ['▼']),
  ]);
}

function renderRunModifiers() {
  const badges = state.badges.map((id) => BADGES_BY_ID[id]).filter(Boolean);
  return el('section', { class: `badge-dock ${badges.length ? 'has-badges' : 'is-empty'}` }, [
    el('div', { class: 'badge-dock-head' }, [
      el('span', {}, ['INSIGNIAS']),
      el('span', { class: 'badge-dock-meta' }, [badges.length ? `${badges.length} modificadores activos` : 'Aparecen tras ganar líderes']),
    ]),
    el('div', { class: 'badge-dock-list' },
      badges.length
        ? badges.map((badge) => el('div', {
            class: 'badge-chip',
            style: { '--type-color': TYPE_COLORS[badge.theme] },
            title: badge.text,
          }, [
            el('span', { class: 'badge-chip-icon' }, ['◆']),
            el('span', { class: 'badge-chip-name' }, [badge.name]),
            el('span', { class: 'badge-chip-text' }, [badge.text]),
          ]))
        : [el('div', { class: 'badge-empty' }, ['Sin insignias todavía'])]),
  ]);
}

function renderCoachBar(trainer) {
  const plan = buildTacticalPlan(trainer);
  const coach = buildCoachRead(trainer, plan);
  const coverage = plan.coverage.slice(0, 2);

  return el('section', { class: `prep-coach readiness-${plan.readiness.tone}`, dataset: { tour: 'coach' } }, [
    el('div', { class: 'coach-copy' }, [
      el('span', { class: 'coach-kicker' }, ['AHORA']),
      el('strong', {}, [coach.title]),
      el('span', {}, [coach.detail]),
    ]),
    el('div', { class: 'coach-readiness' }, [
      el('div', { class: 'coach-readiness-head' }, [
        el('span', {}, [plan.readiness.label]),
        el('strong', {}, [`${plan.readiness.score}%`]),
      ]),
      el('div', { class: 'coach-readiness-track' }, [
        el('div', {
          class: 'coach-readiness-fill',
          style: { '--score': plan.readiness.score },
        }),
      ]),
    ]),
    el('div', { class: 'coach-coverage' },
      coverage.length
        ? coverage.map((c) => typeBadge(c.type))
        : [el('span', { class: 'coach-muted' }, ['Neutral'])]),
    el('button', {
      class: 'coach-auto-btn',
      title: 'Ordenar equipo automaticamente',
      onClick: () => {
        if (autoArrangeFormation('balance')) {
          playSfx('formation');
          toast('Formacion lista', 'success');
        } else toast('Recluta antes de ordenar', 'error');
      },
    }, ['AUTO']),
  ]);
}

function renderCommandCenter(trainer) {
  const plan = buildTacticalPlan(trainer);
  const coach = buildCoachRead(trainer, plan);
  const activeCount = state.bench.filter(Boolean).length;
  const reserveCount = state.reserve.filter(Boolean).length;
  const interest = Math.min(3, Math.floor(state.gold / 5));
  const activeSyn = computeSynergies(state.bench).filter((s) => s.tier);

  return el('section', { class: `prep-command readiness-${plan.readiness.tone}` }, [
    el('div', { class: 'command-lead' }, [
      el('div', { class: 'command-kicker' }, ['FOCO']),
      el('strong', {}, [coach.title]),
      el('span', {}, [coach.detail]),
    ]),
    el('div', { class: 'command-meter-card' }, [
      el('div', { class: 'command-meter-head' }, [
        el('span', {}, ['Confianza']),
        el('strong', {}, [`${plan.readiness.score}%`]),
      ]),
      el('div', { class: 'command-meter-track' }, [
        el('div', {
          class: 'command-meter-fill',
          style: { '--score': plan.readiness.score },
        }),
      ]),
      el('div', { class: 'command-meter-note' }, [plan.readiness.label]),
    ]),
    el('div', { class: 'command-actions' }, [
      formationPresetButton('wall', 'MURO', 'Prioriza HP en FRONT/GUARD'),
      formationPresetButton('tempo', 'TEMPO', 'Prioriza Velocidad e iniciativa'),
      formationPresetButton('balance', 'BALANCE', 'Reparte tanque, carry y velocidad'),
    ]),
    el('div', { class: 'command-pills' }, [
      el('span', { class: 'command-pill' }, [`Activos ${activeCount}/${RULES.BENCH_SLOTS}`]),
      el('span', { class: 'command-pill' }, [`Reserva ${reserveCount}/${RULES.RESERVE_SLOTS}`]),
      el('span', { class: 'command-pill' }, [`Interés +${interest}`]),
      el('span', { class: 'command-pill' }, [`Sinergias ${activeSyn.length}`]),
    ]),
  ]);
}

function formationPresetButton(mode, label, title) {
  return el('button', {
    class: `formation-preset preset-${mode}`,
    title,
    onClick: () => {
      if (autoArrangeFormation(mode)) {
        playSfx('formation');
        toast(`Formación ${label.toLowerCase()} lista`, 'success');
      } else toast('Recluta antes de ordenar', 'error');
    },
  }, [label]);
}

function buildCoachRead(trainer, plan) {
  const activeCount = state.bench.filter(Boolean).length;
  const bestShop = bestShopCandidate(trainer);

  if (state.selectedTmShopIdx != null) {
    const slot = state.shop[state.selectedTmShopIdx];
    const tm = slot?.kind === 'tm' ? TMS_BY_ID[slot.tmId] : null;
    return {
      title: 'Asigna la MT',
      detail: tm ? `${tm.move.name} puede ir a activos o reserva.` : 'Elige el aprendiz adecuado.',
    };
  }
  if (state.selectedHeldItem != null) {
    const selected = selectedHeldItemInfo();
    return {
      title: 'Mueve objeto',
      detail: selected ? `${selected.item.name}: elige destino o intercambia con otro objeto.` : 'Elige un destino valido.',
    };
  }
  if (state.selectedItemShopIdx != null) {
    const slot = state.shop[state.selectedItemShopIdx];
    const item = slot?.kind === 'item' ? ITEMS_BY_ID[slot.itemId] : null;
    return {
      title: 'Elige portador',
      detail: item ? `${item.name} premia al rol correcto.` : 'Activos y reserva son objetivos válidos.',
    };
  }
  if (!activeCount) {
    return {
      title: 'Recluta núcleo',
      detail: `${trainer.name} no espera: busca una pieza con daño útil.`,
    };
  }
  if (bestShop?.hint?.priority >= 80) {
    return {
      title: `Compra slot ${bestShop.idx + 1}`,
      detail: bestShop.hint.reason,
    };
  }
  if (plan.formationTone === 'warn' && activeCount >= 2) {
    return {
      title: 'Ajusta frontline',
      detail: plan.formationText,
    };
  }
  if (bestShop?.hint?.priority >= 65) {
    return {
      title: `Mira slot ${bestShop.idx + 1}`,
      detail: bestShop.hint.reason,
    };
  }
  if (plan.biggestThreat?.mult > 1.5) {
    return {
      title: `Cubre a ${plan.biggestThreat.target.name}`,
      detail: `${plan.biggestThreat.attacker.name} amenaza con ×${formatMult(plan.biggestThreat.mult)}.`,
    };
  }
  if (state.gold >= 5 && activeCount >= 3) {
    return {
      title: 'Economía estable',
      detail: `Con ${state.gold} de oro cobras interés; gasta solo si mejora el combate.`,
    };
  }
  return {
    title: plan.bestAttack ? 'Plan jugable' : 'Busca presión',
    detail: plan.bestAttack
      ? `${plan.bestAttack.attacker.name} tiene la mejor línea de ataque.`
      : `Una MT o counter cambia el duelo contra ${trainer.name}.`,
  };
}

// ── Tactical intel ──────────────────────────────────────────────────

function renderTacticalIntel(trainer) {
  const plan = buildTacticalPlan(trainer);

  return el('section', { class: 'prep-intel' }, [
    el('div', { class: 'prep-section-title' }, [
      el('span', {}, ['PLAN TÁCTICO']),
      el('span', { class: 'intel-rival' }, [`VS ${trainer.name.toUpperCase()}`]),
    ]),
    el('div', { class: 'intel-grid' }, [
      intelCard('Regla líder', [
        el('div', { class: 'intel-rule' }, [
          el('strong', {}, [trainer.rule?.name ?? 'Combate estándar']),
          el('span', {}, [trainer.rule?.text ?? 'Sin regla especial.']),
        ]),
      ]),
      intelCard('Cobertura ideal', [
        el('div', { class: 'intel-types' },
          plan.coverage.length
            ? plan.coverage.map((c) => typeBadge(c.type))
            : [el('span', { class: 'intel-muted' }, ['Daño neutral'])]),
      ]),
      intelCard('Tu mejor presión', plan.bestAttack
        ? [
            el('div', { class: 'intel-matchup' }, [
              miniIcon(plan.bestAttack.attacker.speciesId, { title: plan.bestAttack.attacker.name }),
              el('span', { class: 'intel-name' }, [plan.bestAttack.attacker.name]),
              el('span', { class: 'intel-arrow' }, ['→']),
              el('span', { class: 'intel-name danger' }, [plan.bestAttack.target.name]),
              el('strong', { class: `intel-mult ${plan.bestAttack.mult > 1 ? 'up' : ''}` }, [`×${formatMult(plan.bestAttack.mult)}`]),
            ]),
            el('div', { class: 'intel-subline' }, [
              plan.bestAttack.moveName, ' · ', typeBadge(plan.bestAttack.moveType),
            ]),
          ]
        : [el('span', { class: 'intel-muted' }, ['Recluta para comparar'])]),
      intelCard('Amenaza rival', plan.biggestThreat
        ? [
            el('div', { class: 'intel-matchup' }, [
              miniIcon(plan.biggestThreat.attacker.speciesId, { title: plan.biggestThreat.attacker.name }),
              el('span', { class: 'intel-name danger' }, [plan.biggestThreat.attacker.name]),
              el('span', { class: 'intel-arrow' }, ['→']),
              el('span', { class: 'intel-name' }, [plan.biggestThreat.target.name]),
              el('strong', { class: `intel-mult ${plan.biggestThreat.mult > 1 ? 'down' : ''}` }, [`×${formatMult(plan.biggestThreat.mult)}`]),
            ]),
            el('div', { class: 'intel-subline' }, [
              plan.biggestThreat.moveName, ' · ', typeBadge(plan.biggestThreat.moveType),
            ]),
          ]
        : [el('span', { class: 'intel-muted' }, ['Sin objetivo aún'])]),
    ]),
  ]);
}

function intelCard(label, children) {
  return el('div', { class: 'intel-card' }, [
    el('div', { class: 'intel-label' }, [label]),
    el('div', { class: 'intel-body' }, children),
  ]);
}

function buildTacticalPlan(trainer) {
  const bench = state.bench
    .map((inst, idx) => inst ? ({ idx, speciesId: inst.speciesId, species: SPECIES[inst.speciesId], move: effectiveMove(inst) }) : null)
    .filter(Boolean);
  const enemies = trainer.team
    .map((speciesId, idx) => ({ idx, speciesId, species: SPECIES[speciesId] }))
    .filter((e) => e.species);

  const coverage = Object.keys(TYPE_COLORS)
    .map((type) => {
      const score = enemies.length
        ? enemies.reduce((sum, e) => sum + effectiveness(type, e.species.types), 0) / enemies.length
        : 1;
      return { type, score };
    })
    .filter((c) => c.score > 1.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const bestAttack = bestMatchup(bench, enemies);
  const biggestThreat = bestMatchup(enemies, bench);
  const { formationText, formationTone } = formationRead(bench);
  const readiness = readinessRead({ bench, bestAttack, biggestThreat, formationTone });

  return { coverage, bestAttack, biggestThreat, formationText, formationTone, readiness };
}

function readinessRead({ bench, bestAttack, biggestThreat, formationTone }) {
  if (!bench.length) return { score: 0, label: 'Sin equipo', tone: 'risk' };

  const activeCount = bench.length;
  const activeSyn = computeSynergies(state.bench).filter((s) => s.tier);
  let score = Math.round((activeCount / RULES.BENCH_SLOTS) * 28);

  if (bestAttack) {
    if (bestAttack.mult >= 2) score += 24;
    else if (bestAttack.mult > 1) score += 17;
    else if (bestAttack.mult === 1) score += 11;
    else score += 5;
  }

  if (biggestThreat) {
    if (biggestThreat.mult >= 2) score += 4;
    else if (biggestThreat.mult > 1) score += 9;
    else score += 18;
  }

  score += formationTone === 'ok' ? 16 : 5;
  score += Math.min(16, activeSyn.length * 8);
  score += Math.min(8, state.badges.length * 2);
  score = Math.max(0, Math.min(99, score));

  if (score >= 78) return { score, label: 'Lista para liderar', tone: 'high' };
  if (score >= 58) return { score, label: 'Buen combate', tone: 'solid' };
  if (score >= 38) return { score, label: 'Necesita ajuste', tone: 'warn' };
  return { score, label: 'Riesgo alto', tone: 'risk' };
}

function bestMatchup(attackers, targets) {
  let best = null;
  for (const attacker of attackers) {
    for (const target of targets) {
      const move = attacker.move ?? attacker.species.move;
      const mult = effectiveness(move.type, target.species.types);
      const score = (attacker.species.stats.atk + move.power) * mult;
      if (!best || score > best.score) {
        best = {
          score,
          mult,
          moveName: move.name,
          moveType: move.type,
          attacker: {
            speciesId: attacker.speciesId,
            name: attacker.species.name,
            idx: attacker.idx,
          },
          target: {
            speciesId: target.speciesId,
            name: target.species.name,
            idx: target.idx,
          },
        };
      }
    }
  }
  return best;
}

function formationRead(bench) {
  if (bench.length === 0) {
    return { formationText: 'Sin frontline', formationTone: 'warn' };
  }
  const frontline = state.bench.slice(0, 2)
    .map((inst, idx) => inst ? ({ idx, species: SPECIES[inst.speciesId] }) : null)
    .filter(Boolean);
  if (frontline.length < Math.min(2, bench.length)) {
    return { formationText: 'Completa FRONT/GUARD', formationTone: 'warn' };
  }
  const fragile = frontline.find((f) => f.species.stats.hp <= 45 && f.species.stats.spd >= 55);
  if (fragile) {
    return { formationText: `Protege a ${fragile.species.name}`, formationTone: 'warn' };
  }
  const tank = frontline.reduce((best, f) => f.species.stats.hp > best.species.stats.hp ? f : best, frontline[0]);
  return { formationText: `${tank.species.name} aguanta el frente`, formationTone: 'ok' };
}

function formatMult(mult) {
  return Number.isInteger(mult) ? String(mult) : mult.toFixed(1);
}

function selectedHeldItemInfo() {
  const selected = state.selectedHeldItem;
  if (!selected) return null;
  const roster = selected.zone === 'reserve' ? state.reserve : state.bench;
  const inst = roster[selected.idx];
  const item = inst?.item ? ITEMS_BY_ID[inst.item] : null;
  if (!inst || !item) return null;
  return { selected, inst, item };
}

// ── Team formation row ───────────────────────────────────────────────

function renderTeamRow() {
  const synergies = computeSynergies(state.bench).filter((s) => s.tier);
  const targetingItem = state.selectedItemShopIdx != null;
  const targetingTm = state.selectedTmShopIdx != null;
  const targetingHeldItem = state.selectedHeldItem != null;
  const activeCount = state.bench.filter(Boolean).length;
  const reserveCount = state.reserve.filter(Boolean).length;
  const showReserve = reserveCount > 0;
  return el('section', { class: `prep-team ${showReserve ? 'has-reserve' : 'no-reserve'}`, dataset: { tour: 'formation' } }, [
    el('div', { class: 'prep-section-title' }, [
      el('span', {}, [targetingTm ? 'ENSEÑA MT' : targetingHeldItem ? 'MUEVE OBJETO' : targetingItem ? 'ELIGE PORTADOR' : 'FORMACIÓN']),
      el('span', { class: 'team-syn-list' },
        synergies.length === 0
          ? []
          : synergies.map((s) => {
              const def = SYNERGIES_BY_TYPE[s.type];
              return el('span', {
                class: 'team-syn-pill',
                style: { '--type-color': TYPE_COLORS[s.type], background: TYPE_COLORS[s.type] },
                title: s.tier.label,
              }, [`${def.icon} ${TYPE_NAMES_ES[s.type]}×${s.count}`]);
            }),
      ),
    ]),
    el('div', { class: 'formation-layout' }, [
      el('div', { class: 'active-team-panel' }, [
        el('div', { class: 'roster-row-head' }, [
          el('span', {}, [`ACTIVOS ${activeCount}/${RULES.BENCH_SLOTS}`]),
          formationPresetButton('balance', 'AUTO', 'Ordenar equipo automaticamente'),
        ]),
        el('div', { class: 'prep-team-slots' }, state.bench.map((inst, i) => renderActiveSlot(inst, i, targetingItem, targetingTm, targetingHeldItem))),
      ]),
      showReserve ? el('aside', { class: 'reserve-panel has-reserve' }, [
        el('div', { class: 'roster-row-head' }, [
          el('span', {}, [`RESERVA ${reserveCount}/${RULES.RESERVE_SLOTS}`]),
        ]),
        el('div', { class: 'reserve-slots' }, state.reserve.map((inst, i) => renderReserveSlot(inst, i, targetingItem, targetingTm, targetingHeldItem))),
      ]) : null,
    ]),
  ]);
}

function renderActiveSlot(inst, i, targetingItem, targetingTm, targetingHeldItem) {
      const role = laneRole(i);
      const isHeldSource = state.selectedHeldItem?.zone === 'bench' && state.selectedHeldItem.idx === i;
      const card = slotCard({
        instance: inst,
        role: 'bench',
        onClick: inst ? targetingTm ? () => onTmTarget('bench', i) : targetingHeldItem ? () => onHeldItemTarget('bench', i) : targetingItem ? () => onItemTarget('bench', i) : null : null,
        onSell: inst && !targetingItem && !targetingTm && !targetingHeldItem ? () => {
          if (sellBench(i)) {
            playSfx('sell');
            toast(`+${RULES.SELL_REFUND} oro`, 'success');
          }
        } : null,
        onMoveItem: inst?.item && !targetingItem && !targetingTm && (!targetingHeldItem || isHeldSource) ? () => onHeldItemSource('bench', i) : null,
        itemSelected: isHeldSource,
        dataset: { benchIdx: String(i), rosterZone: 'bench', rosterIdx: String(i) },
      });
      card.classList.add('formation-slot', `slot-lane-${role.id}`);
      card.appendChild(el('div', { class: `slot-lane-role lane-${role.id} compact-lane ${inst ? '' : 'empty-lane'}`, title: `${i + 1}. ${role.label} - ${role.desc}` }, [
        el('span', { class: 'slot-lane-pos' }, [String(i + 1)]),
        el('span', { class: 'slot-lane-cue' }, [laneCue(role.id)]),
      ]));
      if (targetingItem && inst) card.classList.add('item-target');
      if (targetingHeldItem && inst) card.classList.add(isHeldSource ? 'held-item-source' : 'held-item-target');
      if (targetingTm && inst) card.classList.add('tm-target');
      if (!targetingItem && !targetingTm && !targetingHeldItem) attachRosterDnD(card, 'bench', i);
      return card;
}

function renderFormationGuide() {
  return el('div', { class: 'formation-guide', ariaLabel: 'Roles de posición' },
    Array.from({ length: RULES.BENCH_SLOTS }, (_, i) => {
      const role = laneRole(i);
      return el('div', { class: `formation-guide-step lane-${role.id}`, title: `${role.label}: ${role.desc}` }, [
        el('span', { class: 'formation-guide-num' }, [String(i + 1)]),
        el('span', { class: 'formation-guide-cue' }, [laneCue(role.id)]),
        el('span', { class: 'formation-guide-main' }, [role.label]),
        el('span', { class: 'formation-guide-desc' }, [role.desc]),
      ]);
    }),
  );
}

function laneCue(id) {
  return {
    front: 'HP',
    guard: 'DEF',
    core: 'ATK',
    flex: 'SPD',
    anchor: 'CRT',
  }[id] ?? 'ROL';
}

function renderReserveSlot(inst, i, targetingItem, targetingTm, targetingHeldItem) {
  const isHeldSource = state.selectedHeldItem?.zone === 'reserve' && state.selectedHeldItem.idx === i;
  const card = slotCard({
    instance: inst,
    role: 'bench',
    onClick: inst ? targetingTm ? () => onTmTarget('reserve', i) : targetingHeldItem ? () => onHeldItemTarget('reserve', i) : targetingItem ? () => onItemTarget('reserve', i) : null : null,
    onSell: inst && !targetingItem && !targetingTm && !targetingHeldItem ? () => {
      if (sellReserve(i)) {
        playSfx('sell');
        toast(`+${RULES.SELL_REFUND} oro`, 'success');
      }
    } : null,
    onMoveItem: inst?.item && !targetingItem && !targetingTm && (!targetingHeldItem || isHeldSource) ? () => onHeldItemSource('reserve', i) : null,
    itemSelected: isHeldSource,
    dataset: { reserveIdx: String(i), rosterZone: 'reserve', rosterIdx: String(i) },
  });
  card.classList.add('reserve-slot-card');
  if (targetingItem && inst) card.classList.add('item-target');
  if (targetingHeldItem && inst) card.classList.add(isHeldSource ? 'held-item-source' : 'held-item-target');
  if (targetingTm && inst) card.classList.add('tm-target');
  if (inst && !targetingItem && !targetingTm && !targetingHeldItem) {
    card.appendChild(el('button', {
      class: 'reserve-promote-btn',
      title: 'Mover a la primera ranura activa libre',
      onClick: (e) => {
        e.stopPropagation();
        if (promoteReserve(i)) {
          playSfx('promote');
          toast(`${SPECIES[inst.speciesId].name} entra al campo`, 'success');
        }
        else toast('No hay hueco activo', 'error');
      },
    }, ['AL CAMPO']));
  }
  if (!targetingItem && !targetingTm && !targetingHeldItem) attachRosterDnD(card, 'reserve', i);
  return card;
}

function bestShopCandidate(trainer) {
  return state.shop
    .map((slot, idx) => {
      if (!slot) return null;
      const hint = shopHintForSlot(slot, trainer);
      const cost = slot.kind === 'pokemon' ? RULES.SHOP_COST : slot.kind === 'tm' ? RULES.TM_COST : RULES.ITEM_COST;
      return { idx, slot, hint, canAfford: state.gold >= cost };
    })
    .filter((entry) => entry?.hint && entry.canAfford)
    .sort((a, b) => b.hint.priority - a.hint.priority)[0] ?? null;
}

function shopHintForSlot(slot, trainer) {
  if (slot.kind === 'pokemon') return pokemonShopHint(slot.speciesId, trainer);
  if (slot.kind === 'tm') return tmShopHint(slot.tmId, trainer);
  if (slot.kind === 'item') return itemShopHint(slot.itemId);
  return null;
}

function pokemonShopHint(speciesId, trainer, evo = previewEvolutionForShop(speciesId)) {
  const species = SPECIES[speciesId];
  if (!species) return null;

  if (evo?.willEvolve) {
    return {
      label: 'EVOLUCIONA',
      tone: 'evo',
      priority: 98,
      reason: `${SPECIES[evo.fromSpeciesId]?.name} evoluciona a ${SPECIES[evo.toSpeciesId]?.name}.`,
    };
  }
  if (evo) {
    return {
      label: `EVO ${evo.after}/${evo.required}`,
      tone: 'evo',
      priority: 84,
      reason: `Avanza la línea de ${SPECIES[evo.fromSpeciesId]?.name}.`,
    };
  }

  const pressure = movePressureAgainstTrainer(species.move, trainer);
  if (pressure.max >= 2) {
    return {
      label: `COUNTER ×${formatMult(pressure.max)}`,
      tone: 'counter',
      priority: 78,
      reason: `${species.name} castiga a ${pressure.target.name} con ${species.move.name}.`,
    };
  }

  const synergy = synergyUnlockForSpecies(speciesId);
  if (synergy) {
    return {
      label: `${TYPE_NAMES_ES[synergy.type]}×${synergy.nextCount}`,
      tone: 'synergy',
      priority: synergy.activatesTier ? 74 : 62,
      reason: synergy.activatesTier
        ? `Activa sinergia ${TYPE_NAMES_ES[synergy.type]}.`
        : `Acerca la sinergia ${TYPE_NAMES_ES[synergy.type]}.`,
    };
  }

  if (state.bench.every(Boolean) && state.reserve.some((slot) => !slot)) {
    return {
      label: 'RESERVA',
      tone: 'reserve',
      priority: 46,
      reason: `${species.name} cabe en reserva sin tocar la formación.`,
    };
  }

  if (state.bench.filter(Boolean).length < 3) {
    return {
      label: 'NÚCLEO',
      tone: 'core',
      priority: 52,
      reason: `${species.name} suma cuerpo para sobrevivir la ronda.`,
    };
  }

  if ((species.rarity ?? 1) >= 4) {
    return {
      label: 'RARO',
      tone: 'rare',
      priority: 58,
      reason: `${species.name} es una pieza de techo alto.`,
    };
  }

  return null;
}

function tmShopHint(tmId, trainer) {
  const tm = TMS_BY_ID[tmId];
  if (!tm) return null;
  const pressure = movePressureAgainstTrainer(tm.move, trainer);
  if (pressure.max >= 2) {
    return {
      label: `MT ×${formatMult(pressure.max)}`,
      tone: 'counter',
      priority: 82,
      reason: `${tm.move.name} golpea muy bien a ${pressure.target.name}.`,
    };
  }
  if (pressure.avg > 1.1) {
    return {
      label: 'COBERTURA',
      tone: 'coverage',
      priority: 60,
      reason: `${tm.move.name} mejora el daño medio contra ${trainer.name}.`,
    };
  }
  return {
    label: 'MT',
    tone: 'neutral',
    priority: 34,
    reason: `${tm.move.name} abre otra línea de daño.`,
  };
}

function itemShopHint(itemId) {
  const item = ITEMS_BY_ID[itemId];
  if (!item) return null;
  const map = {
    'choice-band': ['CARRY', 'power', 58],
    'choice-scarf': ['TEMPO', 'speed', 56],
    leftovers: ['FRONT', 'front', 60],
    'focus-sash': ['SEGURO', 'front', 57],
    'life-orb': ['BURST', 'power', 59],
    eviolite: ['EVO', 'evo', 61],
    'lucky-egg': ['ORO', 'economy', 55],
    'big-root': ['SOSTÉN', 'front', 56],
  };
  const [label, tone, priority] = map[itemId] ?? ['OBJETO', 'neutral', 40];
  return { label, tone, priority, reason: `${item.name}: ${item.description}.` };
}

function movePressureAgainstTrainer(move, trainer) {
  const scores = trainer.team
    .map((speciesId) => {
      const species = SPECIES[speciesId];
      return species ? {
        speciesId,
        name: species.name,
        mult: effectiveness(move.type, species.types),
      } : null;
    })
    .filter(Boolean);
  if (!scores.length) return { max: 1, avg: 1, target: { name: trainer.name } };
  const target = scores.reduce((best, cur) => cur.mult > best.mult ? cur : best, scores[0]);
  const avg = scores.reduce((sum, cur) => sum + cur.mult, 0) / scores.length;
  return { max: target.mult, avg, target };
}

function synergyUnlockForSpecies(speciesId) {
  const species = SPECIES[speciesId];
  if (!species || state.bench.every(Boolean)) return null;
  if (state.bench.some((inst) => inst && SPECIES[inst.speciesId]?.name === species.name)) return null;
  const current = computeSynergies(state.bench);
  let best = null;
  for (const type of species.types) {
    const syn = SYNERGIES_BY_TYPE[type];
    const cur = current.find((s) => s.type === type);
    if (!syn || !cur) continue;
    const nextCount = cur.count + 1;
    const nextTier = syn.tiers.find((tier) => cur.count < tier.count && nextCount >= tier.count);
    const futureTier = syn.tiers.find((tier) => nextCount < tier.count);
    const candidate = {
      type,
      nextCount,
      activatesTier: !!nextTier,
      distance: nextTier ? 0 : futureTier ? futureTier.count - nextCount : 99,
    };
    if (!best || candidate.activatesTier || candidate.distance < best.distance) best = candidate;
  }
  return best?.activatesTier || best?.distance <= 1 ? best : null;
}

// ── Pokémart (shop + actions) ────────────────────────────────────────

function renderShopRow() {
  const trainer = currentTrainer();
  const isRival = state.mode === 'rival';
  const isOnline = state.rival?.transport === 'online';
  const player = isRival ? currentRivalPlayer() : null;
  return el('section', { class: 'prep-shop', dataset: { tour: 'shop' } }, [
    el('div', { class: 'prep-section-title' }, [
      el('span', {}, ['TIENDA']),
      el('span', { class: 'shop-actions-inline' }, [
        state.selectedItemShopIdx != null || state.selectedTmShopIdx != null ? el('button', {
          class: 'btn btn-sm btn-ghost',
          title: 'Cancelar selección',
          onClick: () => {
            playSfx('cancel');
            cancelSelectedItem();
          },
        }, ['CANCELAR']) : null,
        el('button', {
          class: 'btn btn-sm btn-blue',
          dataset: { tour: 'counter' },
          disabled: state.gold < RULES.COUNTER_SCOUT_COST,
          title: `Busca Pokémon y una MT con ataques eficaces contra ${trainer.name}`,
          onClick: () => {
            if (scoutCounterShop()) {
              playSfx('counter');
              toast(`Counters contra ${trainer.name}`, 'success');
            }
            else toast('Necesitas oro', 'error');
          },
        }, [`COUNTER ${RULES.COUNTER_SCOUT_COST}`]),
        el('button', {
          class: `btn btn-sm ${state.shopLocked ? 'btn-blue' : 'btn-ghost'}`,
          title: 'Bloquea esta tienda hasta la próxima ronda',
          onClick: () => {
            playSfx('lock');
            toggleShopLock();
          },
        }, [state.shopLocked ? 'LOCK ON' : 'LOCK']),
        el('button', {
          class: 'btn btn-sm btn-ghost',
          disabled: state.gold < RULES.REROLL_COST,
          title: `Refresca tienda (${RULES.REROLL_COST} oro)`,
          onClick: () => {
            if (rollShop()) {
              playSfx('roll');
              toast('Tienda actualizada', '');
            }
            else toast('Necesitas oro', 'error');
          },
        }, [`ROLL ${RULES.REROLL_COST}`]),
      ]),
    ]),
    el('div', { class: 'prep-shop-row' }, [
      el('div', { class: 'shop-slots' }, state.shop.map((slot, i) => {
        if (!slot) return slotCard({ instance: null, role: 'shop', dataset: { shopIdx: String(i) } });
        if (slot.kind === 'pokemon') {
          const canAfford = state.gold >= RULES.SHOP_COST;
          // Detect if buying this would trigger an evolution
          const evo = previewEvolutionForShop(slot.speciesId);
          const evolvesTo = evo?.toSpeciesId ?? null;
          const hint = pokemonShopHint(slot.speciesId, trainer, evo);
          return slotCard({
            instance: { id: slot.id, speciesId: slot.speciesId, item: null },
            role: 'shop',
            canAfford,
            cost: String(RULES.SHOP_COST),
            evolves: !!evolvesTo,
            evolvesTo,
            evoPreview: evo,
            hint: hint?.label,
            hintTone: hint?.tone,
            onClick: () => onBuy(i),
            dataset: { shopIdx: String(i) },
          });
        }
        if (slot.kind === 'item') {
          const hint = itemShopHint(slot.itemId);
          const itemCard = itemSlotCard({
            itemId: slot.itemId,
            canAfford: state.gold >= RULES.ITEM_COST,
            cost: String(RULES.ITEM_COST),
            hint: hint?.label,
            hintTone: hint?.tone,
            onClick: () => onBuy(i),
            dataset: { shopIdx: String(i) },
          });
          if (state.selectedItemShopIdx === i) itemCard.classList.add('selected-item');
          return itemCard;
        }
        const hint = tmShopHint(slot.tmId, trainer);
        const tmCard = tmSlotCard({
          tmId: slot.tmId,
          canAfford: state.gold >= RULES.TM_COST,
          cost: String(RULES.TM_COST),
          hint: hint?.label,
          hintTone: hint?.tone,
          onClick: () => onBuy(i),
          dataset: { shopIdx: String(i) },
        });
        if (state.selectedTmShopIdx === i) tmCard.classList.add('selected-tm');
        return tmCard;
      })),
      el('button', {
        class: `btn btn-primary btn-lg btn-battle-big ${isRival ? 'rival-ready-btn' : ''}`,
        dataset: { tour: 'battle' },
        disabled: !state.bench.some(Boolean),
        title: isRival ? 'Guardar equipo y pasar turno' : 'Empieza el combate',
        onClick: () => {
          hideTooltip();
          if (isRival) {
            if (isOnline) {
              readyOnlinePlayer().then((ok) => {
                if (!ok) toast('No se pudo guardar en el server', 'error');
              });
            } else if (!readyRivalPlayer()) toast('Reúne al menos un Pokémon', 'error');
          } else if (!startBattle()) toast('Reúne al menos un Pokémon', 'error');
        },
      }, [isRival ? '✓' : '⚔', el('span', {}, [isRival ? `${player?.name ?? 'JUGADOR'} LISTO` : '¡A COMBATIR!'])]),
    ]),
  ]);
}

function renderAdvancedShelf(trainer) {
  const isRival = state.mode === 'rival';
  return el('details', { class: 'prep-advanced', dataset: { tour: 'details' } }, [
    el('summary', { class: 'prep-advanced-summary' }, [
      el('span', {}, ['DETALLES']),
      el('span', { class: 'prep-advanced-meta' }, [
        isRival
          ? `VS ${trainer.name.toUpperCase()} · Rival Link`
          : `VS ${trainer.name.toUpperCase()} · ${state.badges.length} insignias`,
      ]),
    ]),
    el('div', { class: 'prep-advanced-body' }, [
      renderArena(trainer),
      renderCommandCenter(trainer),
      renderTacticalIntel(trainer),
      isRival ? renderRivalRulesPanel() : renderLeagueMap(),
      isRival ? null : renderRunModifiers(),
    ]),
  ]);
}

function renderRivalRulesPanel() {
  const rival = state.rival;
  const isOnline = rival?.transport === 'online';
  const player = currentRivalPlayer();
  const profile = player?.trainerId ? rankedProfileForTrainer(player.trainerId) : null;
  return el('section', { class: 'rival-rules-panel' }, [
    el('div', { class: 'prep-section-title' }, [
      el('span', {}, ['REGLAS RIVAL LINK']),
      el('small', {}, [isOnline ? 'online 2-5' : '1v1 local']),
    ]),
    el('div', { class: 'rival-rules-grid' }, [
      rivalRule('Pools de gen', isOnline ? 'Tu tienda usa la generación del protagonista elegido.' : 'Cada jugador prepara y pulsa LISTO antes de pasar el dispositivo.'),
      rivalRule('Emparejamiento', isOnline ? 'El server cruza a los jugadores vivos; si hay impares, uno descansa.' : 'Rojo se muestra abajo, Azul arriba. La simulación usa ambos equipos guardados.'),
      rivalRule('Daño por derrota', 'Pierdes HP según supervivientes del rival. Empates no quitan vida.'),
      rivalRule('Serie corta', `Gana quien tenga más HP/victorias tras ${rival?.maxRounds ?? 5} rondas.`),
      rivalRule('Perk ranked', profile ? `${profile.name}: ${profile.short}. Tiene ventaja y coste.` : 'Solo en salas online con protagonistas únicos.'),
    ]),
  ]);
}

function rivalRule(title, copy) {
  return el('div', { class: 'rival-rule-card' }, [
    el('strong', {}, [title]),
    el('span', {}, [copy]),
  ]);
}

// ── Buy / DnD ───────────────────────────────────────────────────────

function onBuy(shopIdx) {
  const slot = state.shop[shopIdx];
  if (!slot) return;
  if (slot.kind === 'item') {
    if (state.gold < RULES.ITEM_COST) {
      toast('Necesitas más oro', 'error');
      return;
    }
    if (!state.bench.some(Boolean) && !state.reserve.some(Boolean)) {
      toast('Reúne Pokémon primero', 'error');
      return;
    }
    selectShopItem(shopIdx);
    playSfx('equip');
    const item = ITEMS_BY_ID[slot.itemId];
    toast(`Elige quién lleva ${item.name}`, 'success');
    return;
  }
  if (slot.kind === 'tm') {
    if (state.gold < RULES.TM_COST) {
      toast('Necesitas más oro', 'error');
      return;
    }
    if (!state.bench.some(Boolean) && !state.reserve.some(Boolean)) {
      toast('Reúne Pokémon primero', 'error');
      return;
    }
    selectShopTm(shopIdx);
    playSfx('tm');
    const tm = TMS_BY_ID[slot.tmId];
    toast(`Elige quién aprende ${tm.move.name}`, 'success');
    return;
  }
  const r = buyShop(shopIdx);
  if (!r.ok) {
    if (r.reason === 'gold') toast('Necesitas más oro', 'error');
    else if (r.reason === 'benchFull' || r.reason === 'rosterFull') toast('Equipo y reserva llenos · vende para hacer hueco', 'error');
    else if (r.reason === 'noTarget') toast('Equipa Pokémon primero', 'error');
    else toast('No puedes comprar esto', 'error');
    return;
  }
  hideTooltip();
  if (r.merged) {
    const evolvedSpecies = SPECIES[r.evolvedTo];
    const fromSpecies = SPECIES[r.fromSpeciesId];
    playSfx('evolve');
    toast(`✨ ¡${fromSpecies.name} → ${evolvedSpecies.name}!`, 'success');
    queueMicrotask(() => triggerEvolutionAnimation(r.mergedAt, r.mergedZone ?? 'bench', r.fromSpeciesId, r.evolvedTo));
  } else if (r.progressed) {
    const fromSpecies = SPECIES[r.fromSpeciesId];
    const evolvedSpecies = SPECIES[r.evolvedTo];
    playSfx('buy');
    toast(`EVO ${fromSpecies.name}: ${r.current}/${r.required} · faltan ${r.remaining} para ${evolvedSpecies.name}`, 'success');
  } else {
    playSfx('buy');
  }
}

function onTmTarget(zone, idx) {
  const tmSlot = state.shop[state.selectedTmShopIdx];
  const tm = tmSlot?.kind === 'tm' ? TMS_BY_ID[tmSlot.tmId] : null;
  const target = zone === 'reserve' ? state.reserve[idx] : state.bench[idx];
  const targetName = target ? SPECIES[target.speciesId]?.name : null;
  const r = zone === 'reserve' ? buySelectedTmForReserve(idx) : buySelectedTmForBench(idx);
  if (!r.ok) {
    if (r.reason === 'gold') toast('Necesitas más oro', 'error');
    else if (r.reason === 'noTarget') toast('Elige un Pokémon válido', 'error');
    else toast('No puedes enseñar esa MT', 'error');
    return;
  }
  hideTooltip();
  if (tm && targetName) {
    playSfx('tm');
    toast(`${targetName} aprendió ${tm.move.name}`, 'success');
  }
}

function onItemTarget(zone, idx) {
  const itemSlot = state.shop[state.selectedItemShopIdx];
  const item = itemSlot?.kind === 'item' ? ITEMS_BY_ID[itemSlot.itemId] : null;
  const r = zone === 'reserve' ? buySelectedItemForReserve(idx) : buySelectedItemForBench(idx);
  if (!r.ok) {
    if (r.reason === 'gold') toast('Necesitas más oro', 'error');
    else if (r.reason === 'noTarget') toast('Elige un Pokémon válido', 'error');
    else toast('No puedes equipar eso', 'error');
    return;
  }
  hideTooltip();
  if (item) {
    playSfx('equip');
    toast(`${item.name} equipado`, 'success');
  }
}

function onHeldItemSource(zone, idx) {
  const roster = zone === 'reserve' ? state.reserve : state.bench;
  const inst = roster[idx];
  const item = inst?.item ? ITEMS_BY_ID[inst.item] : null;
  if (!item) return;
  if (selectHeldItem(zone, idx)) {
    playSfx(state.selectedHeldItem ? 'equip' : 'cancel');
    toast(state.selectedHeldItem ? `Mover ${item.name}: elige destino` : 'Movimiento cancelado', state.selectedHeldItem ? 'success' : '');
  }
}

function onHeldItemTarget(zone, idx) {
  const selected = selectedHeldItemInfo();
  const r = moveSelectedHeldItemTo(zone, idx);
  if (!r.ok) {
    if (r.reason === 'noTarget') toast('Elige un Pokémon válido', 'error');
    else toast('No puedes mover ese objeto', 'error');
    return;
  }
  hideTooltip();
  if (r.same) {
    playSfx('cancel');
    toast('Movimiento cancelado', '');
    return;
  }
  const target = (zone === 'reserve' ? state.reserve : state.bench)[idx];
  const item = r.itemId ? ITEMS_BY_ID[r.itemId] : selected?.item;
  const targetName = target ? SPECIES[target.speciesId]?.name : null;
  playSfx('equip');
  toast(`${item?.name ?? 'Objeto'} ${r.swapped ? 'intercambiado' : 'movido'}${targetName ? ` a ${targetName}` : ''}`, 'success');
}

function triggerEvolutionAnimation(idx, zone = 'bench', fromSpeciesId = null, evolvedTo = null) {
  const selector = zone === 'reserve'
    ? `.reserve-slots [data-reserve-idx="${idx}"]`
    : `.prep-team-slots [data-bench-idx="${idx}"]`;
  const slot = document.querySelector(selector);
  if (slot) {
    slot.classList.add('evolving');
    for (let i = 0; i < 14; i++) {
      const sparkle = document.createElement('div');
      sparkle.className = 'evo-sparkle';
      const angle = (i / 14) * Math.PI * 2;
      const dist = 48 + (i % 3) * 22;
      sparkle.style.setProperty('--x', `${Math.cos(angle) * dist}px`);
      sparkle.style.setProperty('--y', `${Math.sin(angle) * dist}px`);
      sparkle.style.setProperty('--delay', `${i * 46}ms`);
      slot.appendChild(sparkle);
      setTimeout(() => sparkle.remove(), 1700);
    }
    setTimeout(() => slot.classList.remove('evolving'), 1900);
  }

  if (!fromSpeciesId || !evolvedTo) return;
  const from = SPECIES[fromSpeciesId];
  const to = SPECIES[evolvedTo];
  if (!from || !to) return;

  const overlay = el('div', { class: 'evolution-cutscene', 'aria-hidden': 'true' }, [
    el('div', { class: 'evo-cutscene-pulse' }),
    el('div', { class: 'evo-cutscene-card' }, [
      el('div', { class: 'evo-cutscene-kicker' }, ['EVOLUCIÓN']),
      el('div', { class: 'evo-cutscene-stage' }, [
        evoCutsceneSprite(fromSpeciesId, from.name, 'from'),
        el('div', { class: 'evo-cutscene-core' }, [
          el('span', { class: 'evo-core-ring ring-1' }),
          el('span', { class: 'evo-core-ring ring-2' }),
          el('span', { class: 'evo-core-burst' }),
        ]),
        evoCutsceneSprite(evolvedTo, to.name, 'to'),
      ]),
      el('div', { class: 'evo-cutscene-names' }, [
        el('span', {}, [from.name]),
        el('strong', {}, [to.name]),
      ]),
    ]),
  ]);

  for (let i = 0; i < 28; i++) {
    const particle = el('span', { class: 'evo-cutscene-particle' });
    const angle = (i / 28) * Math.PI * 2;
    const dist = 160 + (i % 4) * 34;
    particle.style.setProperty('--x', `${Math.cos(angle) * dist}px`);
    particle.style.setProperty('--y', `${Math.sin(angle) * dist}px`);
    particle.style.setProperty('--delay', `${i * 32}ms`);
    overlay.appendChild(particle);
  }

  document.body.appendChild(overlay);
  setTimeout(() => overlay.classList.add('is-done'), 2300);
  setTimeout(() => overlay.remove(), 2800);
}

function evoCutsceneSprite(speciesId, name, phase) {
  return el('div', { class: `evo-cutscene-mon ${phase}` }, [
    el('img', {
      class: 'pixel',
      src: ANIMATED_FRONT(speciesId),
      alt: name,
      onerror: function () {
        this.src = STATIC_FRONT(speciesId);
      },
    }),
    el('span', {}, [name]),
  ]);
}

function attachRosterDnD(card, zone, idx) {
  card.draggable = true;
  card.addEventListener('dragstart', (e) => {
    card.classList.add('dragging');
    e.dataTransfer.setData('application/json', JSON.stringify({ zone, idx }));
    e.dataTransfer.setData('text/plain', `${zone}:${idx}`);
    e.dataTransfer.effectAllowed = 'move';
  });
  card.addEventListener('dragend', () => card.classList.remove('dragging'));
  card.addEventListener('dragover', (e) => {
    e.preventDefault();
    card.classList.add('drop-target');
  });
  card.addEventListener('dragleave', () => card.classList.remove('drop-target'));
  card.addEventListener('drop', (e) => {
    e.preventDefault();
    card.classList.remove('drop-target');
    let from = null;
    try {
      from = JSON.parse(e.dataTransfer.getData('application/json'));
    } catch {
      const raw = e.dataTransfer.getData('text/plain');
      const [fromZone, fromIdx] = raw.split(':');
      from = { zone: fromZone, idx: Number(fromIdx) };
    }
    if (from && Number.isFinite(Number(from.idx))) {
      playSfx('formation');
      swapRosterSlots(from.zone, Number(from.idx), zone, idx);
    }
  });
}

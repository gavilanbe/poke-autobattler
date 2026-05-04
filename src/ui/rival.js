import { el, miniIcon } from './components.js';
import { enterRivalTurn, getRivalContext, returnToTitle, startOnlineRoom } from '../state.js';
import { TRAINER_SPRITE } from '../data/trainers.js';
import { rankedProfileForTrainer } from '../data/ranked.js';
import { playSfx } from '../audio/music.js';

export function renderRivalHandoff() {
  const rival = getRivalContext();
  const isOnline = rival?.transport === 'online';
  const activeIndex = isOnline ? rival?.online?.playerIndex ?? 0 : rival?.activePlayer ?? 0;
  const player = rival?.players[activeIndex];
  const connectedPlayers = (rival?.players ?? []).filter((p) => p?.connected);
  const other = isOnline
    ? connectedPlayers.find((p) => p.index !== activeIndex)
    : rival?.players[rival.activePlayer === 0 ? 1 : 0];
  const isHost = isOnline && activeIndex === 0;
  const isStarter = rival?.status === 'starter';
  const waitingForOpponent = isOnline && (rival?.status === 'waiting' || connectedPlayers.length < 2);
  const canStartRoom = waitingForOpponent && isHost && connectedPlayers.length >= 2;
  const waitingForStarter = isOnline && isStarter && player?.starterChosen;
  const waitingForReady = isOnline && rival?.status === 'prep' && player?.ready;
  const eliminated = isOnline && player?.hp <= 0 && rival?.status !== 'finished';
  const canAct = !waitingForOpponent && !waitingForStarter && !waitingForReady && !eliminated && (isStarter || rival?.status === 'prep');
  const onlineMeta = isOnline ? onlineRoomMeta({
    rival,
    player,
    connectedPlayers,
    isHost,
    canStartRoom,
    waitingForOpponent,
    waitingForStarter,
    waitingForReady,
    eliminated,
  }) : null;
  const action = onlineMeta?.action ?? (isStarter ? 'ELEGIR PACK' : `PREPARAR RONDA ${rival.round}`);
  const copy = onlineMeta?.copy ?? (waitingForOpponent
    ? isHost
      ? `Comparte el código ${rival.online.code}. Puedes empezar con 2 jugadores o esperar hasta 5.`
      : `Sala ${rival.online.code}. Esperando a que el host empiece la partida.`
    : waitingForStarter
      ? 'Pack guardado en el server. Esperando a que todos elijan el suyo.'
      : waitingForReady
        ? 'Equipo guardado. Esperando a que el resto pulse LISTO.'
        : eliminated
          ? 'Has quedado fuera de esta sala. Puedes ver cómo termina la serie.'
          : isStarter
            ? isOnline
              ? `Elige tu pack de ${player?.region ?? 'tu región'}. Cada jugador verá Pokémon de su generación.`
              : 'Elige tu identidad inicial. El rival no necesita mirar esta pantalla.'
            : isOnline
              ? 'Prepara tu equipo. Cuando pulses LISTO, el server empareja a todos los vivos.'
              : 'Ajusta tienda, objetos y formación. Cuando pulses LISTO, pasa el dispositivo.');

  return el('div', { class: 'rival-screen' }, [
    el('div', { class: 'rival-bg-grid' }),
    el('main', { class: `rival-handoff-card ${isOnline ? 'online-room-card' : ''}` }, [
      el('div', { class: 'rival-kicker' }, [isOnline ? `◆ RIVAL LINK ONLINE · ${rival.online.code} ◆` : '◆ RIVAL LINK 1V1 ◆']),
      el('div', { class: 'rival-handoff-main' }, [
        el('img', {
          class: 'rival-handoff-trainer pixel',
          src: TRAINER_SPRITE(player?.sprite ?? 'red'),
          alt: player?.name ?? 'Jugador',
        }),
        el('div', {}, [
          el('h1', { class: 'rival-title' }, [onlineMeta?.title ?? `Turno de ${player?.name ?? 'Jugador'}`]),
          el('p', { class: 'rival-copy' }, [copy]),
        ]),
      ]),
      isOnline ? onlinePhaseTrail(rival) : null,
      isOnline ? onlineScoreStrip(rival, activeIndex) : el('div', { class: 'rival-score-strip' }, [
        rivalPlayerPill(rival.players[0], 0, rival.activePlayer === 0),
        el('div', { class: 'rival-round-core' }, [
          el('span', {}, ['RONDA']),
          el('strong', {}, [`${rival.round}/${rival.maxRounds}`]),
        ]),
        rivalPlayerPill(rival.players[1], 1, rival.activePlayer === 1),
      ]),
      other?.ready && !isStarter && !isOnline ? el('div', { class: 'rival-ready-note' }, [
        `${other.name} ya está listo. Falta ${player?.name}.`,
      ]) : null,
      isOnline ? onlineRoomNotice(rival, connectedPlayers, player) : null,
      waitingForOpponent ? el('div', { class: 'online-room-code' }, [
        el('span', {}, ['CÓDIGO']),
        el('strong', {}, [rival.online.code]),
      ]) : null,
      el('div', { class: 'rival-actions' }, [
        el('button', {
          class: 'btn btn-primary btn-lg rival-enter-btn',
          disabled: !(canAct || canStartRoom),
          onClick: async () => {
            playSfx('start');
            if (canStartRoom) await startOnlineRoom();
            else enterRivalTurn();
          },
        }, [canStartRoom || canAct ? action : onlineMeta?.waitingAction ?? 'ESPERANDO...']),
        el('button', {
          class: 'btn btn-ghost btn-lg',
          onClick: () => {
            playSfx('cancel');
            returnToTitle();
          },
        }, ['SALIR']),
      ]),
    ]),
  ]);
}

function onlineRoomMeta({ rival, player, connectedPlayers, isHost, canStartRoom, waitingForOpponent, waitingForStarter, waitingForReady, eliminated }) {
  const readyCount = connectedPlayers.filter((p) => p.ready || p.hp <= 0).length;
  const starterCount = connectedPlayers.filter((p) => p.starterChosen).length;
  const missingReady = connectedPlayers.filter((p) => p.hp > 0 && !p.ready).map((p) => p.name);
  const missingStarter = connectedPlayers.filter((p) => !p.starterChosen).map((p) => p.name);

  if (waitingForOpponent) {
    return {
      title: isHost ? 'Sala abierta' : 'Esperando host',
      copy: isHost
        ? canStartRoom
          ? `Hay ${connectedPlayers.length} jugadores dentro. Puedes empezar ya o esperar hasta ${rival.maxPlayers ?? 5}.`
          : `Comparte el código ${rival.online.code}. La partida necesita al menos 2 jugadores.`
        : `Ya estás dentro de ${rival.online.code}. El host decide cuándo empieza.`,
      action: `EMPEZAR CON ${connectedPlayers.length}`,
      waitingAction: isHost ? 'FALTA 1 JUGADOR' : 'ESPERANDO HOST',
    };
  }

  if (rival.status === 'starter') {
    if (waitingForStarter) {
      return {
        title: 'Pack guardado',
        copy: missingStarter.length
          ? `Todo listo por tu parte. Faltan: ${missingStarter.join(', ')}.`
          : 'Todos eligieron pack. Entrando a preparación...',
        waitingAction: `PACKS ${starterCount}/${connectedPlayers.length}`,
      };
    }
    return {
      title: `Pack de ${player?.region ?? 'tu región'}`,
      copy: `Elige uno de los tres planes. Tu tienda usará Pokémon de Gen ${player?.generation ?? 1}.`,
      action: 'ELEGIR PACK',
    };
  }

  if (rival.status === 'prep') {
    if (waitingForReady) {
      return {
        title: 'Equipo enviado',
        copy: missingReady.length
          ? `Tu formación ya está guardada. Faltan: ${missingReady.join(', ')}.`
          : 'Todos listos. El servidor está resolviendo los emparejamientos.',
        waitingAction: `LISTOS ${readyCount}/${connectedPlayers.length}`,
      };
    }
    return {
      title: `Prepara ronda ${rival.round}`,
      copy: 'Compra, mueve objetos y ordena la formación. Al pulsar LISTO, tu tablero queda guardado en la sala.',
      action: `PREPARAR RONDA ${rival.round}`,
    };
  }

  if (eliminated) {
    return {
      title: 'Eliminado',
      copy: 'Ya no preparas rondas, pero puedes seguir viendo el resultado de la sala.',
      waitingAction: 'ELIMINADO',
    };
  }

  return {
    title: `Sala ${rival.online.code}`,
    copy: 'El servidor mantiene la partida sincronizada.',
    waitingAction: 'ESPERANDO...',
  };
}

function onlinePhaseTrail(rival) {
  const steps = [
    { id: 'waiting', label: 'Sala' },
    { id: 'starter', label: 'Packs' },
    { id: 'prep', label: 'Prep' },
    { id: 'battle', label: 'Duelo' },
    { id: 'result', label: 'Resultado' },
  ];
  const order = steps.map((step) => step.id);
  const current = order.indexOf(rival.status);
  return el('div', { class: 'online-phase-trail' }, steps.map((step, idx) => el('span', {
    class: [
      'online-phase-step',
      idx < current ? 'done' : '',
      idx === current ? 'current' : '',
    ].filter(Boolean).join(' '),
  }, [step.label])));
}

function onlineRoomNotice(rival, connectedPlayers, player) {
  if (rival.status === 'waiting') {
    return el('div', { class: 'online-room-notice' }, [
      el('strong', {}, [`${connectedPlayers.length}/${rival.maxPlayers ?? 5} en sala`]),
      el('span', {}, ['El host puede empezar desde 2 jugadores.']),
    ]);
  }
  if (rival.status === 'starter') {
    const pending = connectedPlayers.filter((p) => !p.starterChosen).map((p) => p.name);
    return el('div', { class: 'online-room-notice' }, [
      el('strong', {}, [`Packs ${connectedPlayers.length - pending.length}/${connectedPlayers.length}`]),
      el('span', {}, [pending.length ? `Faltan: ${pending.join(', ')}` : 'Todos eligieron pack.']),
    ]);
  }
  if (rival.status === 'prep') {
    const ready = connectedPlayers.filter((p) => p.ready || p.hp <= 0).length;
    const pending = connectedPlayers.filter((p) => p.hp > 0 && !p.ready).map((p) => p.name);
    return el('div', { class: `online-room-notice ${player?.ready ? 'ready' : ''}` }, [
      el('strong', {}, [`Listos ${ready}/${connectedPlayers.length}`]),
      el('span', {}, [pending.length ? `Faltan: ${pending.join(', ')}` : 'Todos listos.']),
    ]);
  }
  return null;
}

export function renderRivalGameOver() {
  const rival = getRivalContext();
  const winnerIndex = rival?.matchWinnerIndex;
  const winner = winnerIndex == null ? null : rival.players[winnerIndex];
  const title = winner ? `${winner.name} gana` : 'Empate final';
  const copy = winner
    ? `Rival Link termina ${scoreText(rival)}. ${winner.name} domina Pokechess.`
    : `Nadie cedió terreno: ${scoreText(rival)} y misma vida final.`;

  return el('div', { class: 'rival-screen rival-final-screen' }, [
    el('div', { class: 'rival-bg-grid' }),
    el('main', { class: 'rival-final-card' }, [
      el('div', { class: 'rival-kicker' }, ['◆ RESULTADO RIVAL LINK ◆']),
      el('h1', { class: 'rival-title' }, [title.toUpperCase()]),
      el('p', { class: 'rival-copy' }, [copy]),
      el('div', { class: 'rival-final-grid' }, rival.players
        .filter((player) => player?.connected !== false)
        .map((player, idx) => rivalFinalPlayerCard(player, player.index ?? idx, winnerIndex === (player.index ?? idx)))),
      el('button', {
        class: 'btn btn-primary btn-lg rival-enter-btn',
        onClick: () => {
          playSfx('start');
          returnToTitle();
        },
      }, ['↻  VOLVER AL TÍTULO']),
    ]),
  ]);
}

function onlineScoreStrip(rival, activeIndex) {
  return el('div', { class: 'rival-score-strip online-score-grid' }, [
    el('div', { class: 'rival-round-core' }, [
      el('span', {}, ['RONDA']),
      el('strong', {}, [`${rival.round}/${rival.maxRounds}`]),
      el('em', {}, [`${rival.players.filter((p) => p?.connected).length}/${rival.maxPlayers ?? 5}`]),
    ]),
    ...rival.players.map((player, idx) => rivalPlayerPill(player, idx, idx === activeIndex, rival.status)),
  ]);
}

function rivalPlayerPill(player, idx, active, roomStatus = 'local') {
  const isEmpty = !player?.connected;
  const status = isEmpty
    ? 'slot abierto'
    : onlinePlayerStatus(player, roomStatus);
  const profile = player?.trainerId ? rankedProfileForTrainer(player.trainerId) : null;
  return el('div', { class: `rival-player-pill ${active ? 'active' : ''} ${player?.ready ? 'ready' : ''} ${isEmpty ? 'empty' : ''}` }, [
    isEmpty
      ? el('div', { class: 'rival-empty-avatar' }, ['+'])
      : el('img', { class: 'pixel', src: TRAINER_SPRITE(player.sprite), alt: player.name }),
    el('div', {}, [
      el('span', {}, [`J${idx + 1}`]),
      el('strong', {}, [isEmpty ? 'Libre' : player.name]),
      el('em', {}, [isEmpty ? status : `${profile ? `${profile.name} · ` : ''}Gen ${player.generation ?? 1} · HP ${player.hp}/12 · ${status}`]),
    ]),
  ]);
}

function onlinePlayerStatus(player, roomStatus) {
  if (player.hp <= 0) return 'OUT';
  if (roomStatus === 'waiting') return 'EN SALA';
  if (roomStatus === 'starter') return player.starterChosen ? 'PACK OK' : 'FALTA PACK';
  if (roomStatus === 'prep') return player.ready ? 'LISTO' : 'PREPARANDO';
  if (roomStatus === 'battle') return player.battleSeen ? 'VISTO' : 'DUELO';
  if (roomStatus === 'result') return player.nextReady ? 'SIGUIENTE OK' : 'RESULTADO';
  return player.ready ? 'LISTO' : player.starterChosen ? 'PREP' : 'PACK';
}

function rivalFinalPlayerCard(player, idx, winner) {
  const wins = player.results.filter((r) => r === 'win').length;
  const losses = player.results.filter((r) => r === 'lose').length;
  const team = player.bench.filter(Boolean);
  return el('div', { class: `rival-final-player ${winner ? 'winner' : ''}` }, [
    el('div', { class: 'rival-final-head' }, [
      el('img', { class: 'pixel', src: TRAINER_SPRITE(player.sprite), alt: player.name }),
      el('div', {}, [
        el('span', {}, [`J${idx + 1}`]),
        el('strong', {}, [player.name]),
      ]),
    ]),
    el('div', { class: 'rival-final-stats' }, [
      stat('HP', `${player.hp}/12`),
      stat('Victorias', String(wins)),
      stat('Derrotas', String(losses)),
      stat('Oro', String(player.gold)),
    ]),
    el('div', { class: 'rival-final-team' },
      team.length
        ? team.map((inst) => el('span', {}, [miniIcon(inst.speciesId)]))
        : [el('span', {}, ['Sin equipo'])]),
  ]);
}

function stat(label, value) {
  return el('div', { class: 'rival-stat' }, [
    el('span', {}, [label]),
    el('strong', {}, [value]),
  ]);
}

function scoreText(rival) {
  return rival.players
    .filter((p) => p?.connected !== false)
    .map((p) => `${p.name} ${p.results.filter((r) => r === 'win').length}V/${p.hp}HP`)
    .join(' · ');
}

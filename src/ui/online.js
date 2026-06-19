import { el, miniIcon, spinner, toast } from './components.js';
import { createOnlineRoom, getRivalContext, joinOnlineRoom, nextOnlineRound, returnToTitle, RULES } from '../state.js';
import { getOnlineServerUrl, previewRoom, setOnlineServerUrl } from '../net/online.js';
import { TRAINER_SPRITE } from '../data/trainers.js';
import { ONLINE_TRAINERS } from '../data/pokemon.js';
import { rankedProfileForTrainer } from '../data/ranked.js';
import { playSfx } from '../audio/music.js';

export function renderOnlineLobby() {
  let selectedTrainerId = ONLINE_TRAINERS[0].id;
  let takenTrainerIds = new Set();
  let previewSeq = 0;
  let roomStatusPrefix = '';
  const serverInput = el('input', {
    class: 'online-input',
    value: getOnlineServerUrl(),
    spellcheck: false,
    placeholder: 'http://localhost:8787',
  });
  const nameInput = el('input', {
    class: 'online-input',
    value: ONLINE_TRAINERS[0].name,
    maxlength: 14,
    placeholder: 'Tu nombre',
  });
  const codeInput = el('input', {
    class: 'online-input room-code-input',
    maxlength: 5,
    placeholder: 'CÓDIGO',
    spellcheck: false,
  });
  let joinButton = null;
  const trainerStatus = el('div', { class: 'online-trainer-status' }, []);
  const trainerButtons = ONLINE_TRAINERS.map((trainer) => {
    const profile = rankedProfileForTrainer(trainer.id);
    const button = el('button', {
      class: `online-trainer-choice ${trainer.id === selectedTrainerId ? 'selected' : ''}`,
      onClick: () => {
        if (button.disabled || takenTrainerIds.has(trainer.id)) {
          toast(`${trainer.name} ya está en la sala`, 'error');
          return;
        }
        selectedTrainerId = trainer.id;
        if (!nameInput.value || ONLINE_TRAINERS.some((t) => t.name === nameInput.value) || ['Rojo', 'Azul'].includes(nameInput.value)) nameInput.value = trainer.name;
        refreshTrainerChoices();
        playSfx('tick');
      },
      dataset: { trainerId: trainer.id },
    }, [
      el('img', { class: 'pixel', src: TRAINER_SPRITE(trainer.sprite), alt: trainer.name }),
      el('strong', {}, [trainer.name]),
      el('span', {}, [`${trainer.label} · ${trainer.region}`]),
      el('small', { class: 'online-trainer-perk' }, [profile.name]),
      el('em', { class: 'online-trainer-tradeoff' }, [profile.short]),
    ]);
    return button;
  });

  function roomCode() {
    return String(codeInput.value || '').trim().toUpperCase();
  }

  function firstOpenTrainerId() {
    return ONLINE_TRAINERS.find((trainer) => !takenTrainerIds.has(trainer.id))?.id ?? null;
  }

  function updateTrainerStatus() {
    const trainer = ONLINE_TRAINERS.find((t) => t.id === selectedTrainerId) ?? ONLINE_TRAINERS[0];
    const profile = rankedProfileForTrainer(trainer.id);
    trainerStatus.textContent = `${roomStatusPrefix}${roomStatusPrefix ? ' · ' : ''}${profile.name}: ${profile.upside} Coste: ${profile.downside}`;
  }

  function refreshTrainerChoices() {
    const selectedTaken = takenTrainerIds.has(selectedTrainerId);
    if (selectedTaken) {
      const next = firstOpenTrainerId();
      if (next) {
        selectedTrainerId = next;
        if (!nameInput.value || ONLINE_TRAINERS.some((t) => t.name === nameInput.value)) {
          nameInput.value = ONLINE_TRAINERS.find((t) => t.id === next)?.name ?? nameInput.value;
        }
      }
    }

    trainerButtons.forEach((node) => {
      const trainer = ONLINE_TRAINERS.find((t) => t.id === node.dataset.trainerId);
      const taken = takenTrainerIds.has(node.dataset.trainerId);
      node.disabled = taken;
      node.classList.toggle('selected', node.dataset.trainerId === selectedTrainerId);
      node.classList.toggle('taken', taken);
      node.title = taken ? `${trainer?.name ?? 'Protagonista'} ya está elegido en esta sala` : '';
    });

    if (joinButton) joinButton.disabled = roomCode().length === 5 && (!firstOpenTrainerId() || takenTrainerIds.has(selectedTrainerId));
    updateTrainerStatus();
  }

  async function refreshRoomPreview() {
    const code = roomCode();
    const seq = ++previewSeq;
    codeInput.value = code;
    if (code.length !== 5) {
      takenTrainerIds = new Set();
      roomStatusPrefix = 'Elige protagonista único';
      refreshTrainerChoices();
      return;
    }

    try {
      setOnlineServerUrl(serverInput.value);
      const data = await previewRoom({ code });
      if (seq !== previewSeq) return;
      takenTrainerIds = new Set(data.room?.takenTrainerIds ?? []);
      const names = (data.room?.players ?? []).map((player) => player.name).join(', ');
      roomStatusPrefix = names
        ? `Ocupados en ${code}: ${names}.`
        : `Sala ${code} lista.`;
      refreshTrainerChoices();
    } catch (error) {
      if (seq !== previewSeq) return;
      takenTrainerIds = new Set();
      roomStatusPrefix = `No veo esa sala todavía (${error.message}).`;
      refreshTrainerChoices();
    }
  }

  codeInput.addEventListener('input', () => { refreshRoomPreview(); });
  serverInput.addEventListener('change', () => { refreshRoomPreview(); });

  const statusBlock = el('div', { class: 'online-status-block', role: 'status', 'aria-live': 'polite' });

  const setBusy = (busy) => {
    lobby.querySelectorAll('button,input').forEach((node) => { node.disabled = busy; });
  };

  function showLoading(message) {
    statusBlock.innerHTML = '';
    statusBlock.appendChild(el('div', { class: 'online-loading' }, [
      spinner({ size: 'md' }),
      el('span', {}, [message]),
    ]));
  }

  function showError(headline, detail, retryFn) {
    statusBlock.innerHTML = '';
    statusBlock.appendChild(el('div', { class: 'online-error', role: 'alert' }, [
      el('div', { class: 'online-error-message' }, [
        el('strong', {}, [headline]),
        el('span', {}, [detail]),
      ]),
      retryFn ? el('button', {
        class: 'online-error-retry',
        type: 'button',
        onClick: () => { clearStatus(); retryFn(); },
      }, ['REINTENTAR']) : null,
    ]));
  }

  function clearStatus() {
    statusBlock.innerHTML = '';
  }

  const create = async () => {
    try {
      clearStatus();
      setBusy(true);
      showLoading('Creando sala en el servidor...');
      playSfx('start');
      setOnlineServerUrl(serverInput.value);
      await createOnlineRoom({ name: nameInput.value, trainerId: selectedTrainerId, serverUrl: serverInput.value });
    } catch (error) {
      setBusy(false);
      refreshTrainerChoices();
      showError('No pudimos crear la sala', error.message || 'Servidor no responde', create);
    }
  };

  const join = async () => {
    try {
      clearStatus();
      setBusy(true);
      showLoading(`Uniéndose a sala ${roomCode() || ''}...`);
      playSfx('start');
      setOnlineServerUrl(serverInput.value);
      if (takenTrainerIds.has(selectedTrainerId)) throw new Error('character-taken');
      await joinOnlineRoom({ code: codeInput.value, name: nameInput.value || 'Azul', trainerId: selectedTrainerId, serverUrl: serverInput.value });
    } catch (error) {
      setBusy(false);
      refreshTrainerChoices();
      const trainerTaken = ['trainer-taken', 'character-taken'].includes(error.message);
      const detail = trainerTaken
        ? 'Ese protagonista ya está elegido en esta sala. Elige otro.'
        : (error.message || 'Sala no disponible');
      showError(trainerTaken ? 'Protagonista ocupado' : 'No pudimos unirnos', detail, trainerTaken ? null : join);
    }
  };

  joinButton = el('button', { class: 'btn btn-blue btn-lg', onClick: join }, ['UNIRSE']);
  roomStatusPrefix = 'Elige protagonista único';
  refreshTrainerChoices();

  const lobby = el('div', { class: 'online-screen' }, [
    el('div', { class: 'rival-bg-grid' }),
    el('main', { class: 'online-card' }, [
      el('div', { class: 'rival-kicker' }, ['◆ RIVAL LINK ONLINE ◆']),
      el('h1', { class: 'rival-title' }, ['Sala con servidor']),
      el('p', { class: 'rival-copy' }, [
        'Crea una sala de 2 a 5 jugadores. Cada protagonista usa Pokémon de su generación y el server empareja la ronda.',
      ]),
      el('label', { class: 'online-field' }, [
        el('span', {}, ['Servidor']),
        serverInput,
      ]),
      el('label', { class: 'online-field' }, [
        el('span', {}, ['Nombre']),
        nameInput,
      ]),
      el('div', { class: 'online-trainer-grid' }, trainerButtons),
      trainerStatus,
      el('div', { class: 'online-actions-grid' }, [
        el('button', { class: 'btn btn-primary btn-lg', onClick: create }, ['CREAR SALA']),
        el('div', { class: 'online-join-row' }, [
          codeInput,
          joinButton,
        ]),
      ]),
      statusBlock,
      el('div', { class: 'online-note' }, [
        'Internet desde tu Mac: ', el('strong', {}, ['make online']),
        '. Local/LAN: ', el('strong', {}, ['npm run server']),
        ' y tu IP:8787.',
      ]),
      el('button', {
        class: 'btn btn-ghost btn-lg',
        onClick: () => {
          playSfx('cancel');
          returnToTitle();
        },
      }, ['VOLVER']),
    ]),
  ]);
  return lobby;
}

export function renderOnlineResult() {
  const rival = getRivalContext();
  const roundResult = rival?.lastDuel;
  const players = (rival?.players ?? []).filter((player) => player?.connected);
  const playerIndex = rival?.online?.playerIndex ?? 0;
  const duel = roundResult?.byPlayer?.[playerIndex] ?? roundResult;
  const me = rival?.players?.[playerIndex];
  const waiting = me?.nextReady && rival?.status === 'result';
  const myResult = roundResult?.resultKeyByPlayer?.[playerIndex];
  const title = myResult === 'bye'
    ? 'DESCANSO'
    : duel?.winnerIndex == null
      ? 'EMPATE'
      : `GANA ${rival?.players?.[duel.winnerIndex]?.name?.toUpperCase()}`;

  return el('div', { class: 'online-screen online-result-screen' }, [
    el('div', { class: 'rival-bg-grid' }),
    el('main', { class: 'online-card online-result-card' }, [
      el('div', { class: 'rival-kicker' }, [`◆ SALA ${rival?.online?.code ?? ''} ◆`]),
      el('h1', { class: 'rival-title' }, [title]),
      el('p', { class: 'rival-copy' }, [
        waiting
          ? 'Esperando a que los demás confirmen la siguiente ronda...'
          : roundResult?.matchOver
            ? 'La serie terminó. El servidor ya tiene el resultado final.'
            : myResult === 'bye'
              ? `Ronda ${roundResult?.round ?? rival?.round}: te tocó descanso y cobraste economía base.`
              : `Resultado de ronda ${roundResult?.round ?? rival?.round}.`,
      ]),
      el('div', { class: 'rival-result-grid' }, players.map((player, idx) =>
        onlineResultPlayer(player, player.index ?? idx, roundResult))),
      el('button', {
        class: 'btn btn-primary btn-lg rival-enter-btn',
        disabled: waiting,
        onClick: async () => {
          playSfx('start');
          await nextOnlineRound();
        },
      }, [roundResult?.matchOver ? 'VER FINAL' : waiting ? 'ESPERANDO...' : 'SIGUIENTE PREP']),
      el('button', {
        class: 'btn btn-ghost btn-lg',
        onClick: () => {
          playSfx('cancel');
          returnToTitle();
        },
      }, ['SALIR']),
    ]),
  ]);
}

function onlineResultPlayer(player, idx, duel) {
  const income = duel?.income?.[idx];
  const hpLost = duel?.hpLost?.[idx] ?? 0;
  const resultKey = duel?.resultKeyByPlayer?.[idx] ?? 'draw';
  const team = player.bench.filter(Boolean);
  return el('div', { class: `rival-result-player ${resultKey}` }, [
    el('div', { class: 'rival-result-player-head' }, [
      el('img', { class: 'pixel', src: TRAINER_SPRITE(player.sprite), alt: player.name }),
      el('div', {}, [
        el('span', {}, [`J${idx + 1}`]),
        el('strong', {}, [player.name]),
      ]),
    ]),
    el('div', { class: 'rival-final-team' }, team.map((inst) => el('span', {}, [miniIcon(inst.speciesId)]))),
    el('div', { class: 'rival-result-metrics' }, [
      el('span', {}, ['HP']),
      el('strong', {}, [`${player.hp}/${RULES.STARTING_HP}`]),
      el('em', {}, [hpLost ? `-${hpLost}` : 'sin daño']),
    ]),
    income ? el('div', { class: 'rival-result-metrics' }, [
      el('span', {}, ['Oro']),
      el('strong', {}, [`+${income.total}`]),
      el('em', {}, [`base ${income.base} · int ${income.interest}${income.perkBonus ? ` · perk ${income.perkBonus > 0 ? '+' : ''}${income.perkBonus}` : ''}`]),
    ]) : null,
  ]);
}

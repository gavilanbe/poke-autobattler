// Poké Autobattler title screen — tactical board arena, generated crest,
// big readable HTML logo, trainer commander selection.

import { el, toast } from './components.js';
import { ONLINE_TRAINERS } from '../data/pokemon.js';
import { TRAINER_SPRITE } from '../data/trainers.js';
import {
  firstUnlockedLeagueTrainer,
  isLeagueTrainerUnlocked,
  openOnlineLobby,
  selectLeagueTrainer,
  startNewGame,
  state,
  unlockedLeagueGenerations,
} from '../state.js';
import { playSfx } from '../audio/music.js';

export function renderTitle() {
  const fallbackTrainer = firstUnlockedLeagueTrainer();
  const selectedTrainerId = isLeagueTrainerUnlocked(state.selectedTrainerId)
    ? state.selectedTrainerId
    : fallbackTrainer.id;
  const unlockedCount = unlockedLeagueGenerations().length;
  const begin = () => {
    playSfx('start');
    startNewGame({ trainerId: selectedTrainerId });
  };
  const root = el('div', {
    class: 'title-screen-v2',
    onClick: begin,
  });

  // CSS stars
  root.appendChild(el('div', { class: 'stars' }));

  root.appendChild(el('div', { class: 'title-hero-wrap' }, [
    el('img', {
      class: 'title-crest',
      src: '/assets/poke-autobattler-crest.png',
      alt: '',
    }),
  ]));

  // Spotlight rays behind logo
  root.appendChild(el('div', { class: 'title-rays' }));

  // Center stack
  const center = el('div', { class: 'title-center' }, [
    el('div', { class: 'title-eyebrow-v2' }, ['◆ MONSTER AUTO-BATTLER ◆']),
    el('h1', { class: 'title-logo-v2' }, [
      el('span', { class: 'logo-shadow' }, ['POKÉ AUTOBATTLER']),
      el('span', { class: 'logo-main' }, ['POKÉ AUTOBATTLER']),
    ]),
    el('div', { class: 'title-subtitle' }, ['— TRAINER TACTICS —']),
    el('div', { class: 'title-microstats' }, [
      el('span', {}, ['tablero 5v5']),
      el('span', {}, ['draft + evo']),
      el('span', {}, [`${unlockedCount}/${ONLINE_TRAINERS.length} gens abiertas`]),
    ]),
    el('div', { class: 'title-trainer-select', onClick: (e) => e.stopPropagation() }, [
      el('div', { class: 'title-trainer-select-head' }, [
        el('span', {}, ['COMMANDER']),
        el('strong', {}, ['Elige pieza 1P']),
      ]),
      el('div', { class: 'title-trainer-grid' }, ONLINE_TRAINERS.map((trainer) =>
        titleTrainerCard(trainer, trainer.id === selectedTrainerId))),
    ]),
    el('div', { class: 'title-chess-token' }),
    el('button', {
      class: 'title-start-btn',
      onClick: (e) => {
        e.stopPropagation();
        begin();
      },
    }, [
      el('span', { class: 'title-start-icon' }, ['▶']),
      el('span', {}, ['JUGAR POKÉ AUTOBATTLER']),
    ]),
    el('button', {
      class: 'title-rival-btn',
      onClick: (e) => {
        e.stopPropagation();
        playSfx('start');
        openOnlineLobby();
      },
    }, [
      el('span', {}, ['VS']),
      el('span', {}, ['RANKED ROOM']),
    ]),
    el('div', { class: 'title-route' }, [
      el('span', {}, ['DRAFT']),
      el('span', {}, ['EVOLVE']),
      el('span', {}, ['BOARD']),
      el('span', {}, ['CHECKMATE']),
    ]),
  ]);
  root.appendChild(center);

  root.appendChild(el('div', { class: 'title-credits' }, [
    'Sprites por ',
    el('span', { style: { color: 'var(--pkm-yellow)' } }, ['Pokémon Showdown']),
  ]));

  return root;
}

function titleTrainerCard(trainer, selected) {
  const completed = state.completedTrainerIds.includes(trainer.id);
  const unlocked = isLeagueTrainerUnlocked(trainer.id);
  const card = el('button', {
    class: `title-trainer-card ${selected ? 'selected' : ''} ${completed ? 'completed' : ''} ${unlocked ? 'unlocked' : 'locked'}`,
    'aria-disabled': unlocked ? null : 'true',
    title: unlocked
      ? `${trainer.region} · Gen ${trainer.generation}`
      : `Bloqueado: completa Gen ${trainer.generation - 1}`,
    onClick: (e) => {
      e.stopPropagation();
      if (!unlocked) {
        // Visible feedback: shake the card + toast hint.
        card.classList.remove('shake');
        // Force reflow so the animation restarts on rapid clicks.
        void card.offsetWidth;
        card.classList.add('shake');
        toast(`Completa Gen ${trainer.generation - 1} para desbloquear ${trainer.name}`, 'warn');
        playSfx('error');
        return;
      }
      if (!selectLeagueTrainer(trainer.id)) return;
      playSfx('tick');
    },
  }, [
    el('span', { class: 'title-trainer-complete' }, [completed ? 'OK' : unlocked ? null : 'LOCK']),
    el('img', { class: 'pixel', src: TRAINER_SPRITE(trainer.sprite), alt: trainer.name }),
    el('strong', {}, [trainer.name]),
    el('em', {}, [unlocked ? `Gen ${trainer.generation}` : `Gen ${trainer.generation} cerrada`]),
  ]);
  return card;
}

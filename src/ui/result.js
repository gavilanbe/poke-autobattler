// Game-over and victory screens.

import { el, uiAsset } from './components.js';
import { currentLeagueTrainers, state, returnToTitle } from '../state.js';
import { TRAINER_SPRITE } from '../data/trainers.js';
import { playSfx } from '../audio/music.js';

export function renderGameOver() {
  const trainers = currentLeagueTrainers();
  const trainer = trainers[Math.max(0, state.round - 1)] ?? trainers[0];
  return renderEndScreen({
    tone: 'lose',
    eyebrow: '◆ GAME OVER ◆',
    title: 'DERROTA',
    copy: `Caíste en la ronda ${state.round} contra ${trainer.name}. Tu aventura termina aquí... por ahora.`,
    action: '↻  REINTENTAR',
  });
}

export function renderVictory() {
  const trainer = state.playerTrainer;
  return renderEndScreen({
    tone: 'win',
    eyebrow: '◆ ¡CAMPEÓN! ◆',
    title: '¡VICTORIA!',
    copy: `¡Has vencido la Liga ${trainer?.region ?? 'Pokémon'}! Tu equipo entra en la historia. ¿Una nueva aventura?`,
    action: '↻  NUEVA PARTIDA',
  });
}

function renderEndScreen({ tone, eyebrow, title, copy, action }) {
  const totalRounds = currentLeagueTrainers().length;
  const wins = state.results.filter((result) => result === 'win').length;
  const losses = state.losses ?? state.results.filter((result) => result === 'lose').length;
  return el('div', { class: `end-screen end-${tone}` }, [
    el('div', { class: 'end-sheen' }),
    el('section', { class: 'end-card' }, [
      el('div', { class: 'end-medal' }, [
        uiAsset(tone === 'win' ? 'trophy' : 'defeat-shield', 'end-medal-art'),
      ]),
      el('div', { class: 'end-eyebrow' }, [eyebrow]),
      el('h1', { class: 'end-title' }, [title]),
      state.playerTrainer ? el('div', { class: 'end-trainer' }, [
        el('img', { class: 'pixel', src: TRAINER_SPRITE(state.playerTrainer.sprite), alt: state.playerTrainer.name }),
        el('span', {}, [`${state.playerTrainer.name} · Gen ${state.playerTrainer.generation}`]),
      ]) : null,
      el('p', { class: 'end-copy' }, [copy]),
      el('div', { class: 'end-stats' }, [
        endStat('Rondas', `${wins}/${totalRounds}`),
        endStat('Insignias', String(state.badges.length)),
        endStat('Derrotas', String(losses)),
      ]),
      el('button', {
        class: 'btn btn-primary btn-lg end-action',
        onClick: () => {
          playSfx('start');
          returnToTitle();
        },
      }, [action]),
    ]),
  ]);
}

function endStat(label, value) {
  return el('div', { class: 'end-stat' }, [
    el('span', {}, [label]),
    el('strong', {}, [value]),
  ]);
}

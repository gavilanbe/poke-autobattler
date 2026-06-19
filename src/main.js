// Entry point — wires the state to the view layer.
// On every state change we re-render unless we're mid-battle (battle owns
// its own DOM until it transitions to 'result').

import {
  clearLeagueGenerationCheat,
  state,
  subscribe,
  unlockAllLeagueGenerationsCheat,
  unlockLeagueGenerationCheat,
  unlockedLeagueGenerations,
} from './state.js';
import { renderTitle } from './ui/title.js';
import { renderStarter } from './ui/starter.js';
import { renderPlay } from './ui/shop.js';
import { renderBattle } from './ui/battle.js';
import { renderGameOver, renderVictory } from './ui/result.js';
import { renderRivalGameOver, renderRivalHandoff } from './ui/rival.js';
import { renderOnlineLobby, renderOnlineResult } from './ui/online.js';
import { hideTooltip, floatNumber } from './ui/components.js';
import { maybeAutoOpen } from './ui/tutorial.js';
import { installAudioUX, playSfx, setMusicScene } from './audio/music.js';

const root = document.getElementById('app');
const BATTLE_TRANSITION_MS = 1500;
const BATTLE_TRANSITION_CLEAR_MS = 420;

let currentPhase = null;
let battleTransitionTimer = null;
let battleTransitionOverlay = null;
let battleTransitionSeq = 0;
installAudioUX();

window.pokeAutobattlerCheat = {
  unlockGenerations: unlockAllLeagueGenerationsCheat,
  unlockGeneration: unlockLeagueGenerationCheat,
  lockGenerations: clearLeagueGenerationCheat,
  unlockedGenerations: unlockedLeagueGenerations,
};
window.coliseoCheat = window.pokeAutobattlerCheat;

function render(s) {
  const phaseChanged = s.phase !== currentPhase;

  if (battleTransitionTimer && s.phase !== 'battle') {
    cancelBattleTransition();
  }

  if (s.phase === 'battle' && currentPhase !== 'battle') {
    startBattleTransition();
    return;
  }

  setMusicScene(s.phase, s);

  // While in battle, the battle view manages itself until it transitions
  // to 'result' (which is rendered as overlay inside the battle DOM).
  if (s.phase === 'battle' && currentPhase === 'battle') return;
  if (s.phase === 'result' && currentPhase === 'battle') {
    // result is shown as overlay by battle.js, leave it
    currentPhase = 'result';
    return;
  }

  renderScene(s, phaseChanged);
}

function renderScene(s, phaseChanged) {
  const previousPhase = currentPhase;
  hideTooltip();
  root.innerHTML = '';
  let view;
  switch (s.phase) {
    case 'title':    view = renderTitle(); break;
    case 'starter':  view = renderStarter(); break;
    case 'shop':     view = renderPlay(); break;
    case 'battle':   view = renderBattle(); break;
    case 'gameover': view = renderGameOver(); break;
    case 'victory':  view = renderVictory(); break;
    case 'onlineLobby': view = renderOnlineLobby(); break;
    case 'onlineResult': view = renderOnlineResult(); break;
    case 'rivalHandoff': view = renderRivalHandoff(); break;
    case 'rivalGameover': view = renderRivalGameOver(); break;
    default:         view = renderTitle();
  }
  root.appendChild(view);
  if (phaseChanged) window.scrollTo(0, 0);
  // First-time tutorial when entering the shop
  if (s.phase === 'shop' && previousPhase !== 'shop') {
    maybeAutoOpen();
  }
  currentPhase = s.phase;
}

function startBattleTransition() {
  if (battleTransitionTimer) return;

  hideTooltip();
  setMusicScene('battle', state);
  playSfx('battleTransition');
  document.body.classList.add('is-battle-transitioning');
  battleTransitionOverlay = createBattleTransitionOverlay();
  document.body.appendChild(battleTransitionOverlay);
  requestAnimationFrame(() => battleTransitionOverlay?.classList.add('is-running'));

  const seq = ++battleTransitionSeq;
  battleTransitionTimer = window.setTimeout(() => {
    battleTransitionTimer = null;
    if (seq !== battleTransitionSeq || state.phase !== 'battle') {
      cancelBattleTransition();
      return;
    }

    renderScene(state, true);
    battleTransitionOverlay?.classList.add('is-done');
    document.body.classList.remove('is-battle-transitioning');
    window.setTimeout(() => {
      battleTransitionOverlay?.remove();
      battleTransitionOverlay = null;
    }, BATTLE_TRANSITION_CLEAR_MS);
  }, BATTLE_TRANSITION_MS);
}

function cancelBattleTransition() {
  battleTransitionSeq += 1;
  if (battleTransitionTimer) {
    window.clearTimeout(battleTransitionTimer);
    battleTransitionTimer = null;
  }
  battleTransitionOverlay?.remove();
  battleTransitionOverlay = null;
  document.body.classList.remove('is-battle-transitioning');
}

function createBattleTransitionOverlay() {
  const overlay = document.createElement('div');
  overlay.className = 'battle-transition-overlay';
  overlay.setAttribute('aria-hidden', 'true');

  const flash = document.createElement('div');
  flash.className = 'battle-transition-flash';
  overlay.appendChild(flash);

  const pixels = document.createElement('div');
  pixels.className = 'battle-transition-pixels';
  for (let i = 0; i < 64; i++) {
    const cell = document.createElement('span');
    cell.style.setProperty('--i', String(i));
    pixels.appendChild(cell);
  }
  overlay.appendChild(pixels);

  const bars = document.createElement('div');
  bars.className = 'battle-transition-bars';
  for (let i = 0; i < 18; i++) {
    const bar = document.createElement('div');
    bar.className = 'battle-transition-bar';
    bar.style.setProperty('--i', String(i));
    bars.appendChild(bar);
  }
  overlay.appendChild(bars);

  return overlay;
}

subscribe(render);
render(state);

// Float "+N" / "-N" popups when gold or HP change in the shop, plus a
// pop-in animation when a new Pokémon arrives in bench/reserve. Battle
// owns its own DOM and runs damage popups internally, so we skip it.
function snapshotBenchIds(s) {
  const ids = new Set();
  (s.bench ?? []).forEach((inst) => inst?.id && ids.add(inst.id));
  (s.reserve ?? []).forEach((inst) => inst?.id && ids.add(inst.id));
  return ids;
}
let lastDiff = { phase: state.phase, gold: state.gold, hp: state.hp, benchIds: snapshotBenchIds(state) };
subscribe((s) => {
  const prev = lastDiff;
  const nextBenchIds = snapshotBenchIds(s);
  lastDiff = { phase: s.phase, gold: s.gold, hp: s.hp, benchIds: nextBenchIds };
  if (s.phase !== prev.phase || s.phase !== 'shop') return;
  requestAnimationFrame(() => {
    const goldDelta = s.gold - prev.gold;
    if (goldDelta !== 0) {
      const target = document.querySelector('.stat-pill.gold');
      floatNumber(target, (goldDelta > 0 ? '+' : '') + goldDelta, goldDelta > 0 ? 'gain' : 'loss');
    }
    const hpDelta = s.hp - prev.hp;
    if (hpDelta !== 0) {
      const target = document.querySelector('.stat-pill.hp');
      floatNumber(target, (hpDelta > 0 ? '+' : '') + hpDelta, hpDelta > 0 ? 'heal' : 'loss');
    }
    // Pop-in any slot whose instance id wasn't in the prior snapshot.
    nextBenchIds.forEach((id) => {
      if (prev.benchIds.has(id)) return;
      const node = document.querySelector(`.slot[data-inst-id="${id}"]`);
      if (!node) return;
      node.classList.add('just-arrived');
      setTimeout(() => node.classList.remove('just-arrived'), 700);
    });
  });
});

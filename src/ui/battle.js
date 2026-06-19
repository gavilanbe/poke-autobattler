// Sequential auto-battle UI. One attacker at a time:
// 1. Active fighter glows + lifts.
// 2. Move banner appears top-center ("PIKACHU usa IMPACTRUENO").
// 3. Projectile flies from attacker to defender along an arc.
// 4. Defender flashes + shakes; damage popup with effectiveness tag.
// 5. HP bar tweens; faint animation if KO'd.
// 6. Pause briefly, advance to next event.

import { el, miniIcon, typeBadge } from './components.js';
import {
  state,
  RULES,
  currentTrainer,
  currentLeagueMaxRound,
  endBattle,
  endRivalBattle,
  completeOnlineBattle,
  nextRound,
  nextRivalRound,
  nextOnlineRound,
  currentBattleSeed,
  claimBadge,
  rivalBattleSetup,
} from '../state.js';
import { simulateRealtime } from '../game/battle-realtime.js';
import { SPECIES, ANIMATED_FRONT, ANIMATED_BACK, STATIC_FRONT } from '../data/pokemon.js';
import { ITEM_SPRITE } from '../data/items.js';
import { TRAINER_SPRITE, trainerBattleSlots } from '../data/trainers.js';
import { TYPE_COLORS, TYPE_NAMES_ES } from '../data/types.js';
import { SYNERGIES_BY_TYPE } from '../data/synergies.js';
import { laneRole } from '../data/lanes.js';
import { BADGES_BY_ID } from '../data/badges.js';
import { playSfx, setMusicIntensity, setMusicScene } from '../audio/music.js';

// Pacing — each step is a fixed budget so the player can follow.
const ATTACK_DURATION   = 1100;  // total ms an attack event takes on screen
const POST_ATTACK_GAP   = 180;
const FAINT_DURATION    = 700;
const HEAL_DURATION     = 750;
const STATUS_DURATION   = 700;
const DODGE_DURATION    = 750;
const ROUND_DURATION    = 600;
const CALLOUT_DURATION  = 900;
const INTRO_DELAY       = 1300;

// Sub-step timings within an attack event
const STEP_BANNER       = 0;     // banner appears immediately
const STEP_LUNGE        = 360;   // attacker lunges
const STEP_PROJECTILE   = 380;   // projectile fires
const STEP_IMPACT       = 760;   // hit lands, damage applies
const STEP_DEACTIVATE   = 1050;  // remove glow

const PROJECTILE_TRAVEL = 380;   // ms for the projectile to fly across
const BANNER_LIFETIME   = 1000;  // banner fades out after this

let dialogEl = null;
let stageEl = null;
let feedEl = null;
let hudEls = null;
let battleHealth = null;
let battleControls = null;

export function renderBattle() {
  const rivalSetup = state.mode === 'rival' ? rivalBattleSetup() : null;
  const trainer = rivalSetup?.trainer ?? currentTrainer();
  const playerSlots = rivalSetup
    ? rivalSetup.playerSlots
    : state.bench
      .map((b, idx) => b ? ({ speciesId: b.speciesId, item: b.item, move: b.move ?? null, boardIdx: idx }) : null)
      .filter(Boolean);
  const enemySlots = rivalSetup
    ? rivalSetup.enemySlots
    : trainerBattleSlots(trainer);

  const result = rivalSetup?.serverBattle ?? simulateRealtime(playerSlots, enemySlots, trainer, {
    seed: currentBattleSeed(),
    badges: state.mode === 'rival' ? [] : state.badges,
    league: state.mode === 'rival' ? null : { lossStreak: state.lossStreak ?? 0 },
    ranked: rivalSetup?.player?.trainerId
      ? { player: rivalSetup.player, enemy: rivalSetup.enemy }
      : null,
  });

  const root = el('div', { class: 'rt-battle-view' });
  battleControls = makeBattleControls();
  const stage = el('div', { class: 'rt-stage' });
  stageEl = stage;
  feedEl = null;
  hudEls = null;
  battleHealth = makeHealthState(result);
  root.appendChild(stage);

  // Background
  stage.appendChild(el('div', { class: 'rt-stadium' }, [
    el('div', { class: 'rt-stands' }),
    el('div', { class: 'rt-light-rig' }),
  ]));
  stage.appendChild(makeStadiumChrome(trainer, rivalSetup));
  stage.appendChild(el('div', { class: 'rt-sky' }));
  stage.appendChild(el('div', { class: 'rt-clouds' }));
  stage.appendChild(el('div', { class: 'rt-ground' }));
  stage.appendChild(makeLaneGrid());

  // Synergy strips
  if (result.playerSynergies.length) stage.appendChild(makeSynergyStrip(result.playerSynergies, 'player'));
  if (result.enemySynergies.length)  stage.appendChild(makeSynergyStrip(result.enemySynergies, 'enemy'));

  // Round indicator (top-center, updated as the battle progresses)
  const roundIndicator = el('div', { class: 'rt-round-indicator', dataset: { role: 'round' } }, [
    el('span', { class: 'rt-round-label' }, ['RONDA']),
    el('span', { class: 'rt-round-num' }, ['1']),
  ]);
  const battleHud = makeBattleHud(result, trainer, roundIndicator, rivalSetup);
  hudEls = battleHud.refs;
  stage.appendChild(battleHud.node);

  feedEl = el('div', { class: 'rt-combat-feed' }, [
    el('div', { class: 'rt-feed-title' }, ['COMBATE']),
  ]);
  stage.appendChild(feedEl);

  // Two team rows
  const enemyRow  = el('div', { class: 'rt-row enemy-row' });
  const playerRow = el('div', { class: 'rt-row player-row' });
  stage.appendChild(enemyRow);
  stage.appendChild(playerRow);

  /** @type {Map<string, HTMLElement>} */
  const fighterEls = new Map();
  result.enemyStart.forEach((f) => {
    const cell = makeFighter(f, 'enemy');
    enemyRow.appendChild(cell);
    fighterEls.set(`enemy-${f.idx}`, cell);
  });
  result.playerStart.forEach((f) => {
    const cell = makeFighter(f, 'player');
    playerRow.appendChild(cell);
    fighterEls.set(`player-${f.idx}`, cell);
  });

  // Bottom dialog
  dialogEl = el('div', { class: 'rt-dialog' }, [
    el('span', { class: 'rt-dialog-text' }, [
      state.mode === 'rival' && rivalSetup
        ? `¡${rivalSetup.player?.name ?? 'Jugador'} contra ${rivalSetup.enemy?.name ?? 'Rival'}!`
        : `¡${trainer.name} te desafía!`,
    ]),
  ]);
  root.appendChild(dialogEl);
  root.appendChild(battleControls.node);

  // ── Timeline playback ─────────────────────────────────────────────
  runBattleTimeline(root, result, fighterEls, roundIndicator);

  return root;
}

function makeStadiumChrome(trainer, rivalSetup = null) {
  const playerLabel = rivalSetup?.player?.name?.toUpperCase() ?? 'TÚ';
  return el('div', { class: 'rt-stadium-chrome' }, [
    el('div', { class: 'rt-jumbotron' }, [
      el('span', { class: 'rt-jumbo-kicker' }, ['POKÉ AUTOBATTLER ARENA']),
      el('strong', {}, [trainer.rule?.name?.toUpperCase() ?? 'COMBATE']),
      el('span', { class: 'rt-jumbo-rule' }, [trainer.rule?.text ?? 'Combate estándar']),
    ]),
    el('div', { class: 'rt-entry-tunnel player' }, [
      el('span', {}, [playerLabel]),
    ]),
    el('div', { class: 'rt-entry-tunnel enemy' }, [
      el('span', {}, [trainer.name.toUpperCase()]),
    ]),
    el('div', { class: 'rt-field-emblem' }),
  ]);
}

async function runBattleTimeline(root, result, fighterEls, roundIndicator) {
  setMusicIntensity(1.04);
  setTimeout(() => setDialog('¡Adelante, equipo! ¡A combatir!'), 350);
  await waitBattle(INTRO_DELAY);
  const total = result.events.length;
  for (let i = 0; i < total; i++) {
    if (battleControls?.skip) break;
    updateBattleProgress(i, total);
    const ev = result.events[i];
    setMusicIntensity(battleIntensityFor(ev, i, total));
    playEvent(ev, fighterEls, roundIndicator);
    await waitBattle(eventDuration(ev));
  }
  updateBattleProgress(total, total);
  await waitBattle(800);
  setMusicIntensity(1);
  showResult(root, result);
}

function battleIntensityFor(ev, idx, total) {
  const progress = total ? idx / total : 0;
  let value = 1.02 + progress * 0.26;
  if (ev.kind === 'attack' && (ev.crit || ev.typeMult >= 2)) value += 0.09;
  if (ev.kind === 'faint') value += 0.12;
  if (ev.kind === 'roundStart') value += 0.04;
  return value;
}

function makeBattleControls() {
  const refs = {};
  const speedBtn = (speed) => el('button', {
    class: `rt-control-btn ${speed === 1 ? 'active' : ''}`,
    onClick: (e) => {
      playSfx('ui');
      if (!battleControls) return;
      battleControls.speed = speed;
      e.currentTarget.parentElement.querySelectorAll('.rt-control-btn').forEach((btn) => btn.classList.remove('active'));
      e.currentTarget.classList.add('active');
    },
  }, [`${speed}x`]);
  const pause = el('button', {
    class: 'rt-control-btn rt-pause-btn',
    onClick: () => {
      playSfx('cancel');
      if (!battleControls) return;
      battleControls.paused = !battleControls.paused;
      refs.pause.textContent = battleControls.paused ? '▶' : 'Ⅱ';
    },
  }, ['Ⅱ']);
  refs.pause = pause;
  const skip = el('button', {
    class: 'rt-control-btn rt-skip-btn',
    title: 'Saltar al resultado',
    onClick: () => {
      playSfx('ui');
      if (!battleControls) return;
      battleControls.skip = true;
      refs.skip.disabled = true;
    },
  }, ['SKIP']);
  refs.skip = skip;
  const node = el('div', { class: 'rt-controls' }, [
    pause,
    el('div', { class: 'rt-speed-group' }, [speedBtn(1), speedBtn(2), speedBtn(3)]),
    skip,
    el('div', { class: 'rt-timeline' }, [
      el('span', { class: 'rt-timeline-text', dataset: { timeline: 'text' } }, ['0%']),
      el('div', { class: 'rt-timeline-track' }, [
        el('div', { class: 'rt-timeline-fill', dataset: { timeline: 'fill' } }),
      ]),
    ]),
  ]);
  refs.fill = node.querySelector('[data-timeline="fill"]');
  refs.text = node.querySelector('[data-timeline="text"]');
  return { node, refs, speed: 1, paused: false, skip: false };
}

function updateBattleProgress(done, total) {
  if (!battleControls?.refs || !total) return;
  const pct = Math.round((done / total) * 100);
  if (battleControls.refs.fill) battleControls.refs.fill.style.width = `${pct}%`;
  if (battleControls.refs.text) battleControls.refs.text.textContent = `${pct}%`;
}

function waitBattle(ms) {
  return new Promise((resolve) => {
    let remaining = ms;
    let last = performance.now();
    const tick = () => {
      const controls = battleControls;
      if (!controls) {
        resolve();
        return;
      }
      if (controls.skip) {
        resolve();
        return;
      }
      const now = performance.now();
      if (!controls.paused) remaining -= (now - last) * controls.speed;
      last = now;
      if (remaining <= 0) resolve();
      else setTimeout(tick, Math.min(80, Math.max(16, remaining / controls.speed)));
    };
    tick();
  });
}

function eventDuration(ev) {
  switch (ev.kind) {
    case 'attack':     return ATTACK_DURATION + POST_ATTACK_GAP;
    case 'faint':      return FAINT_DURATION;
    case 'heal':       return HEAL_DURATION;
    case 'poison':     return STATUS_DURATION;
    case 'recoil':     return STATUS_DURATION;
    case 'sash':       return STATUS_DURATION;
    case 'gold':       return STATUS_DURATION;
    case 'ability':    return STATUS_DURATION;
    case 'dodge':      return DODGE_DURATION;
    case 'status':     return STATUS_DURATION;
    case 'roundStart': return ROUND_DURATION;
    case 'callout':    return CALLOUT_DURATION;
    case 'end':        return 200;
    default:           return 200;
  }
}

// ── Fighter cell ──────────────────────────────────────────────────────

function makeFighter(f, side) {
  const sp = SPECIES[f.speciesId];
  const src = side === 'player' ? ANIMATED_BACK(f.speciesId) : ANIMATED_FRONT(f.speciesId);
  const lane = f.lane ?? laneRole(f.idx);
  const wrapClasses = `rt-fighter ${side === 'player' ? 'player' : 'enemy'} lane-${lane.id}`;

  const cell = el('div', {
    class: wrapClasses,
    dataset: { side, idx: String(f.idx) },
    style: { gridColumn: String(f.idx + 1) },
  }, [
    el('div', { class: `rt-lane-chip lane-${lane.id}`, title: `${f.idx + 1}. ${lane.label} · ${lane.desc}` }, [
      el('span', { class: 'rt-lane-chip-num' }, [String(f.idx + 1)]),
      el('span', { class: 'rt-lane-chip-cue' }, [laneCue(lane.id)]),
      el('span', { class: 'rt-lane-chip-text' }, [
        el('span', { class: 'rt-lane-chip-main' }, [lane.short]),
        el('span', { class: 'rt-lane-chip-sub' }, [lane.label]),
      ]),
    ]),
    el('div', { class: 'rt-name-plate' }, [
      el('span', { class: 'rt-mon-name' }, [f.name]),
      el('span', { class: 'rt-hp-text', dataset: { hp: 'text' } }, [`${f.hp}/${f.maxHp}`]),
    ]),
    el('div', { class: 'rt-hp-bar' }, [
      el('div', { class: 'rt-hp-fill', dataset: { hp: 'fill' }, style: { width: '100%' } }),
    ]),
    el('div', { class: 'rt-sprite-box' }, [
      el('div', { class: 'rt-platform' }),
      el('img', {
        class: 'rt-sprite pixel',
        src,
        alt: f.name,
        onerror: function () {
          if (this.src.includes('gen5ani-back/')) this.src = ANIMATED_FRONT(f.speciesId);
          else if (this.src.includes('/gen5ani/')) this.src = STATIC_FRONT(f.speciesId);
        },
      }),
      f.item ? el('div', { class: 'rt-held-item', title: f.item.name }, [
        el('img', { class: 'pixel', src: ITEM_SPRITE(f.item.sprite), alt: f.item.name }),
      ]) : null,
    ]),
    el('div', { class: 'rt-types' }, sp.types.map(typeBadge)),
    el('div', { class: 'rt-status-tray', dataset: { status: 'tray' } }),
  ]);
  return cell;
}

function makeLaneGrid() {
  return el('div', { class: 'rt-lane-grid' },
    Array.from({ length: 5 }, (_, i) => {
      const role = laneRole(i);
      return el('div', { class: `rt-lane lane-${i} role-${role.id}` }, [
      el('span', { class: 'rt-lane-num' }, [String(i + 1)]),
        el('span', { class: 'rt-lane-cue' }, [laneCue(role.id)]),
        el('span', { class: 'rt-lane-name' }, [role.short]),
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

function makeHealthState(result) {
  const map = new Map();
  for (const f of [...result.playerStart, ...result.enemyStart]) {
    map.set(`${f.side}-${f.idx}`, { side: f.side, idx: f.idx, hp: f.hp, maxHp: f.maxHp });
  }
  return map;
}

function makeBattleHud(result, trainer, roundIndicator, rivalSetup = null) {
  const player = teamSummary(result.playerStart);
  const enemy = teamSummary(result.enemyStart);
  const playerLabel = rivalSetup?.player?.name?.toUpperCase() ?? 'TÚ';
  const enemyLabel = rivalSetup?.enemy?.name?.toUpperCase() ?? trainer.name.toUpperCase();
  const playerSub = rivalSetup ? `Jugador 1 · HP ${rivalSetup.player.hp}` : `${player.total} Pokémon`;
  const enemySub = rivalSetup ? `Jugador 2 · HP ${rivalSetup.enemy.hp}` : trainer.tagline;
  const playerSprite = TRAINER_SPRITE(rivalSetup?.player?.sprite ?? 'red');
  const enemySprite = TRAINER_SPRITE(rivalSetup?.enemy?.sprite ?? trainer.sprite);
  const refs = {};
  const sideHud = (side, label, sub, summary, sprite) => {
    const hpPct = Math.round((summary.hp / summary.maxHp) * 100);
    const node = el('div', { class: `rt-side-hud ${side}` }, [
      side === 'enemy' ? el('img', { class: 'rt-hud-trainer pixel', src: sprite, alt: label }) : null,
      el('div', { class: 'rt-hud-copy' }, [
        el('div', { class: 'rt-hud-label' }, [label]),
        el('div', { class: 'rt-hud-sub' }, [sub]),
        el('div', { class: 'rt-hud-party' }, summary.icons.map((speciesId) =>
          el('span', { class: 'rt-hud-pc-icon' }, [miniIcon(speciesId, { title: SPECIES[speciesId]?.name })]),
        )),
        el('div', { class: 'rt-team-hp' }, [
          el('div', { class: 'rt-team-hp-fill', dataset: { side, hud: 'hp' }, style: { width: `${hpPct}%` } }),
        ]),
        el('div', { class: 'rt-hud-meta' }, [
          el('span', { dataset: { side, hud: 'alive' } }, [`${summary.alive}/${summary.total} activos`]),
          el('span', { dataset: { side, hud: 'totalhp' } }, [`${summary.hp}/${summary.maxHp} HP`]),
        ]),
      ]),
      side === 'player' ? el('img', { class: 'rt-hud-trainer pixel', src: sprite, alt: label }) : null,
    ]);
    refs[side] = {
      hp: node.querySelector('[data-hud="hp"]'),
      alive: node.querySelector('[data-hud="alive"]'),
      totalhp: node.querySelector('[data-hud="totalhp"]'),
    };
    return node;
  };

  return {
    node: el('div', { class: 'rt-hud-layer' }, [
      sideHud('player', playerLabel, playerSub, player, playerSprite),
      el('div', { class: 'rt-score-core' }, [
        roundIndicator,
        el('div', { class: 'rt-vs-medallion' }, ['VS']),
      ]),
      sideHud('enemy', enemyLabel, enemySub, enemy, enemySprite),
    ]),
    refs,
  };
}

function teamSummary(fighters) {
  const hp = fighters.reduce((sum, f) => sum + Math.max(0, f.hp), 0);
  const maxHp = fighters.reduce((sum, f) => sum + f.maxHp, 0);
  return {
    hp,
    maxHp,
    alive: fighters.filter((f) => f.hp > 0).length,
    total: fighters.length,
    icons: fighters.map((f) => f.speciesId),
  };
}

function updateTeamHud() {
  if (!hudEls || !battleHealth) return;
  for (const side of ['player', 'enemy']) {
    const fighters = [...battleHealth.values()].filter((f) => f.side === side);
    const hp = fighters.reduce((sum, f) => sum + Math.max(0, f.hp), 0);
    const maxHp = fighters.reduce((sum, f) => sum + f.maxHp, 0);
    const alive = fighters.filter((f) => f.hp > 0).length;
    const pct = maxHp > 0 ? Math.round((hp / maxHp) * 100) : 0;
    if (hudEls[side]?.hp) hudEls[side].hp.style.width = `${pct}%`;
    if (hudEls[side]?.alive) hudEls[side].alive.textContent = `${alive}/${fighters.length} activos`;
    if (hudEls[side]?.totalhp) hudEls[side].totalhp.textContent = `${hp}/${maxHp} HP`;
  }
}

function updateFighterHealth(side, idx, hp, maxHp) {
  const key = `${side}-${idx}`;
  const current = battleHealth?.get(key);
  if (current) {
    current.hp = Math.max(0, hp);
    current.maxHp = maxHp;
    updateTeamHud();
  }
}

function pushCombatFeed(text, tone = '') {
  if (!feedEl) return;
  const entry = el('div', { class: `rt-feed-entry ${tone}` }, [text]);
  feedEl.appendChild(entry);
  const entries = feedEl.querySelectorAll('.rt-feed-entry');
  if (entries.length > 5) entries[0].remove();
}

// ── Synergy strip ─────────────────────────────────────────────────────

function makeSynergyStrip(synergies, side) {
  const wrap = el('div', { class: `rt-syn-strip ${side}` });
  for (const s of synergies) {
    const def = SYNERGIES_BY_TYPE[s.type];
    if (!def) continue;
    wrap.appendChild(el('div', {
      class: 'rt-syn-pill',
      style: { background: TYPE_COLORS[s.type] },
    }, [`${def.icon} ${TYPE_NAMES_ES[s.type]}×${s.count}`]));
  }
  return wrap;
}

// ── Event playback ────────────────────────────────────────────────────

function setDialog(text) {
  if (!dialogEl) return;
  const txt = dialogEl.querySelector('.rt-dialog-text');
  if (txt) txt.textContent = text;
}

function fkey(ref) { return `${ref.side}-${ref.idx}`; }

function playEvent(ev, fighterEls, roundIndicator) {
  switch (ev.kind) {
    case 'attack':     return playAttack(ev, fighterEls);
    case 'heal':       return playHeal(ev, fighterEls);
    case 'poison':     return playPoison(ev, fighterEls);
    case 'recoil':     return playRecoil(ev, fighterEls);
    case 'sash':       return playSash(ev, fighterEls);
    case 'gold':       return playGold(ev, fighterEls);
    case 'ability':    return playAbility(ev, fighterEls);
    case 'dodge':      return playDodge(ev, fighterEls);
    case 'faint':      return playFaint(ev, fighterEls);
    case 'status':     return playStatus(ev, fighterEls);
    case 'roundStart': return playRoundStart(ev, roundIndicator);
    case 'callout':    return playCallout(ev);
    default:           return;
  }
}

function playRoundStart(ev, indicator) {
  playSfx('round');
  if (indicator) {
    const num = indicator.querySelector('.rt-round-num');
    if (num) num.textContent = String(ev.round);
    indicator.classList.remove('flash');
    void indicator.offsetWidth; // restart animation
    indicator.classList.add('flash');
  }
  setDialog(`— Ronda ${ev.round} —`);
  pushCombatFeed(`Ronda ${ev.round}`, 'round');
}

function playAttack(ev, fighterEls) {
  const att = fighterEls.get(fkey(ev.from));
  const def = fighterEls.get(fkey(ev.to));
  if (!att || !def) return;
  const fxClass = moveFxClass(ev.move.type);
  playSfx('attack', {
    type: ev.move.type,
    mult: ev.typeMult,
    crit: ev.crit,
    stab: ev.stab,
    throttle: 0.02,
  });

  // 1. Banner with the move name
  showMoveBanner(ev.from.name, ev.move.name, ev.move.type, ev.from.side);

  // 2. Activate attacker (glow + lift)
  att.classList.add('rt-active');
  def.classList.add('rt-targeted');
  stageEl?.classList.add('rt-cinematic', fxClass);
  showAttackTelegraph(att, def, ev.move.type, ev.from.side);
  drawAttackLine(att, def, ev.move.type);

  setDialog(`${ev.from.name} usa ${ev.move.name}`);
  pushCombatFeed(`${ev.from.name} usa ${ev.move.name}`, ev.from.side);

  // 3. Lunge animation
  setTimeout(() => {
    if (def.classList.contains('fainted')) return;
    att.classList.add('attacking');
    setTimeout(() => att.classList.remove('attacking'), 380);
  }, STEP_LUNGE);

  // 4. Projectile fires
  setTimeout(() => {
    if (!stageEl) return;
    fireProjectile(att, def, ev.move.type, ev.from.side);
  }, STEP_PROJECTILE);

  // 5. Impact: damage, hit shake, popup, HP bar
  setTimeout(() => {
    if (def.classList.contains('fainted')) return;
    playSfx('impact', {
      type: ev.move.type,
      mult: ev.typeMult,
      crit: ev.crit,
      stab: ev.stab,
      throttle: 0.02,
    });

    def.style.setProperty('--impact-color', TYPE_COLORS[ev.move.type]);
    def.classList.add('hit', 'rt-impacting');
    setTimeout(() => {
      def.classList.remove('hit', 'rt-impacting');
      def.style.removeProperty('--impact-color');
    }, 420);
    stageEl?.classList.add('rt-impact-shake');
    setTimeout(() => stageEl?.classList.remove('rt-impact-shake'), 260);
    showImpactBurst(def, ev.move.type, ev.typeMult);
    showImpactVignette(ev.move.type, ev.typeMult);

    // Damage popup
    const cls = ['rt-dmg'];
    if (ev.crit) cls.push('crit');
    if (ev.swarm) cls.push('crit');
    if (ev.blaze || ev.volcano) cls.push('crit');
    if (ev.typeMult >= 2) cls.push('eff-up');
    if (ev.typeMult > 0 && ev.typeMult < 1) cls.push('eff-down');
    if (ev.typeMult === 0) cls.push('miss');

    const popup = el('div', { class: cls.join(' ') }, [
      ev.typeMult === 0 ? '¡INMUNE!' : `-${ev.damage}${ev.crit ? '!' : ''}`,
    ]);
    def.appendChild(popup);
    setTimeout(() => popup.remove(), 950);

    // Effectiveness banner near target
    const tag =
      ev.typeMult === 0 ? null
      : ev.crit ? '¡CRÍTICO!'
      : ev.swarm ? '¡ENJAMBRE!'
      : ev.blaze ? '¡CORAZÓN ÍGNEO!'
      : ev.volcano ? '¡VOLCÁN!'
      : ev.typeMult >= 2 ? '¡MUY EFICAZ!'
      : ev.typeMult > 0 && ev.typeMult < 1 ? 'Poco eficaz...'
      : null;
    if (tag) {
      const eff = el('div', {
        class: 'rt-eff' + (ev.crit ? ' crit' : ev.typeMult >= 2 ? ' up' : ' down'),
      }, [tag]);
      def.appendChild(eff);
      setTimeout(() => eff.remove(), 950);
    }

    // HP bar
    const fill = def.querySelector('[data-hp="fill"]');
    const text = def.querySelector('[data-hp="text"]');
    if (fill) {
      const pct = Math.max(0, (ev.defHp / ev.defMaxHp) * 100);
      fill.style.width = pct + '%';
      fill.classList.remove('low', 'med');
      if (pct < 25) fill.classList.add('low');
      else if (pct < 55) fill.classList.add('med');
    }
    if (text) text.textContent = `${ev.defHp}/${ev.defMaxHp}`;
    updateFighterHealth(ev.to.side, ev.to.idx, ev.defHp, ev.defMaxHp);

    // Dialog summary
    if (ev.typeMult === 0)        setDialog(`No afecta a ${ev.to.name}...`);
    else if (ev.crit)             setDialog(`¡${ev.from.name} hace un golpe CRÍTICO!`);
    else if (ev.swarm)            setDialog(`¡Enjambre potencia a ${ev.from.name}!`);
    else if (ev.blaze)            setDialog(`¡Corazón Ígneo potencia a ${ev.from.name}!`);
    else if (ev.volcano)          setDialog(`¡La Insignia Volcán potencia a ${ev.from.name}!`);
    else if (ev.typeMult >= 2)    setDialog(`¡Muy eficaz! ${ev.to.name} pierde ${ev.damage} HP.`);
    else if (ev.typeMult < 1)     setDialog(`Poco eficaz... ${ev.to.name} pierde ${ev.damage} HP.`);
    else                           setDialog(`${ev.to.name} pierde ${ev.damage} HP.`);
    const tone = ev.typeMult >= 2 || ev.crit ? 'positive' : ev.typeMult < 1 ? 'muted' : '';
    pushCombatFeed(`${ev.to.name} recibe ${ev.damage} daño`, tone);
  }, STEP_IMPACT);

  // 6. Deactivate attacker
  setTimeout(() => {
    att.classList.remove('rt-active');
    def.classList.remove('rt-targeted');
    stageEl?.classList.remove('rt-cinematic', fxClass);
  }, STEP_DEACTIVATE);
}

function moveFxClass(type) {
  return `fx-${type}`;
}

function showAttackTelegraph(att, def, moveType, side) {
  const color = TYPE_COLORS[moveType];
  const fxClass = moveFxClass(moveType);
  const charge = el('div', {
    class: `rt-charge-ring ${fxClass} ${side === 'enemy' ? 'enemy' : ''}`,
    style: { '--type-color': color },
  }, [
    el('span', { class: 'rt-charge-core' }),
    el('span', { class: 'rt-charge-sweep' }),
  ]);
  const reticle = el('div', {
    class: `rt-target-reticle ${fxClass}`,
    style: { '--type-color': color },
  }, [
    el('span'), el('span'), el('span'), el('span'),
  ]);
  att.appendChild(charge);
  def.appendChild(reticle);
  setTimeout(() => charge.remove(), 820);
  setTimeout(() => reticle.remove(), 1040);
}

function playHeal(ev, fighterEls) {
  const f = fighterEls.get(`${ev.side}-${ev.idx}`);
  if (!f || f.classList.contains('fainted')) return;
  playSfx('heal');
  showEffectFx(f, effectMeta('heal'));
  const popup = el('div', { class: 'rt-dmg heal' }, [`+${ev.amount}`]);
  f.appendChild(popup);
  setTimeout(() => popup.remove(), 900);

  const fill = f.querySelector('[data-hp="fill"]');
  const text = f.querySelector('[data-hp="text"]');
  if (fill) {
    const pct = (ev.hp / ev.maxHp) * 100;
    fill.style.width = pct + '%';
    fill.classList.remove('low', 'med');
    if (pct < 25) fill.classList.add('low');
    else if (pct < 55) fill.classList.add('med');
  }
  if (text) text.textContent = `${ev.hp}/${ev.maxHp}`;
  updateFighterHealth(ev.side, ev.idx, ev.hp, ev.maxHp);
  setDialog(`${ev.name} se cura ${ev.amount} HP.`);
  pushCombatFeed(`${ev.name} recupera ${ev.amount} HP`, 'heal');
}

function updateHpBar(f, hp, maxHp) {
  const fill = f.querySelector('[data-hp="fill"]');
  const text = f.querySelector('[data-hp="text"]');
  if (fill) {
    const pct = Math.max(0, (hp / maxHp) * 100);
    fill.style.width = pct + '%';
    fill.classList.remove('low', 'med');
    if (pct < 25) fill.classList.add('low');
    else if (pct < 55) fill.classList.add('med');
    // Danger zone: pulse + glow on the fighter cell when HP is critical.
    f.classList.toggle('hp-danger', pct > 0 && pct <= 25);
  }
  if (text) text.textContent = `${hp}/${maxHp}`;
}

function playPoison(ev, fighterEls) {
  const f = fighterEls.get(`${ev.side}-${ev.idx}`);
  if (!f || f.classList.contains('fainted')) return;
  playSfx('impact', { type: 'poison', mult: 1 });
  showEffectFx(f, effectMeta('poisoned'));
  const popup = el('div', { class: 'rt-dmg status' }, [`-${ev.amount}`]);
  f.appendChild(popup);
  setTimeout(() => popup.remove(), 900);
  updateHpBar(f, ev.hp, ev.maxHp);
  updateFighterHealth(ev.side, ev.idx, ev.hp, ev.maxHp);
  setDialog(`${ev.name} sufre por el veneno.`);
  pushCombatFeed(`${ev.name} sufre veneno (${ev.amount})`, 'status');
}

function playRecoil(ev, fighterEls) {
  const f = fighterEls.get(`${ev.side}-${ev.idx}`);
  if (!f || f.classList.contains('fainted')) return;
  playSfx('impact', { type: 'normal', mult: 0.5 });
  const popup = el('div', { class: 'rt-dmg miss' }, [`-${ev.amount}`]);
  f.appendChild(popup);
  setTimeout(() => popup.remove(), 900);
  updateHpBar(f, ev.hp, ev.maxHp);
  updateFighterHealth(ev.side, ev.idx, ev.hp, ev.maxHp);
  setDialog(`${ev.name} recibe retroceso.`);
  pushCombatFeed(`${ev.name} recibe retroceso (${ev.amount})`, 'muted');
}

function playSash(ev, fighterEls) {
  const f = fighterEls.get(`${ev.side}-${ev.idx}`);
  if (!f) return;
  playSfx('ability');
  showEffectFx(f, effectMeta('focus'));
  const popup = el('div', { class: 'rt-dmg status' }, ['¡FOCUS!']);
  f.appendChild(popup);
  setTimeout(() => popup.remove(), 900);
  setDialog(`¡${ev.name} resiste con Banda Focus!`);
  addStatusBadge(f, 'focus');
  pushCombatFeed(`${ev.name} aguanta con Focus`, 'status');
}

function playGold(ev, fighterEls) {
  const f = fighterEls.get(`${ev.side}-${ev.idx}`);
  if (!f) return;
  playSfx('gold');
  showEffectFx(f, effectMeta('gold'));
  const popup = el('div', { class: 'rt-dmg heal' }, [`+${ev.amount}💰`]);
  f.appendChild(popup);
  setTimeout(() => popup.remove(), 900);
  setDialog(`¡${ev.name} consigue oro extra!`);
  pushCombatFeed(`${ev.name} genera +${ev.amount} oro`, 'heal');
}

function playAbility(ev, fighterEls) {
  const f = fighterEls.get(`${ev.side}-${ev.idx}`);
  playSfx('ability');
  const meta = abilityMeta(ev);
  if (f && !f.classList.contains('fainted')) {
    showEffectFx(f, meta);
    const popup = el('div', { class: `rt-dmg ability ${meta.kind}` }, [meta.popup ?? ev.ability ?? 'HABILIDAD']);
    f.appendChild(popup);
    setTimeout(() => popup.remove(), 900);
    addStatusBadge(f, meta.badgeStatus ?? meta.kind, meta.badge ?? 'ABL');
  }
  setDialog(ev.text ?? `${ev.name} activa ${ev.ability}.`);
  pushCombatFeed(`${ev.ability}: ${ev.name}`, 'ability');
}

function playDodge(ev, fighterEls) {
  const att = fighterEls.get(fkey(ev.from));
  const def = fighterEls.get(fkey(ev.to));
  if (!def) return;
  playSfx('dodge');
  if (att) {
    att.classList.add('rt-active', 'attacking');
    setTimeout(() => att.classList.remove('rt-active', 'attacking'), 500);
  }
  const popup = el('div', { class: 'rt-dmg miss' }, ['¡FALLÓ!']);
  def.appendChild(popup);
  setTimeout(() => popup.remove(), 900);
  setDialog(`${ev.to.name} esquiva el ataque.`);
  pushCombatFeed(`${ev.to.name} esquiva`, 'muted');
}

function playFaint(ev, fighterEls) {
  const f = fighterEls.get(`${ev.side}-${ev.idx}`);
  if (!f) return;
  playSfx('faint');
  // K.O. badge before fade
  const ko = el('div', { class: 'rt-ko-badge' }, ['¡K.O.!']);
  f.appendChild(ko);
  setTimeout(() => ko.remove(), 700);
  setTimeout(() => f.classList.add('fainted'), 250);
  updateFighterHealth(ev.side, ev.idx, 0, battleHealth?.get(`${ev.side}-${ev.idx}`)?.maxHp ?? 1);
  setDialog(`¡${ev.name} ha caído!`);
  pushCombatFeed(`${ev.name} cae`, 'danger');
}

function playStatus(ev, fighterEls) {
  const f = fighterEls.get(`${ev.side}-${ev.idx}`);
  if (!f) return;
  playSfx('ability');
  const meta = effectMeta(ev.status);
  showEffectFx(f, meta);
  const labels = {
    paralyzed: '¡PARA!',
    mud: '¡LENTO!',
    poisoned: '¡VENENO!',
    toxic: '¡TÓXICO!',
  };
  const popup = el('div', { class: 'rt-dmg status' }, [labels[ev.status] ?? '¡ESTADO!']);
  f.appendChild(popup);
  setTimeout(() => popup.remove(), 900);
  addStatusBadge(f, ev.status, meta.badge);
  const text = {
    paralyzed: `¡${ev.name} está paralizado!`,
    mud: `¡${ev.name} pierde velocidad!`,
    poisoned: `¡${ev.name} queda envenenado!`,
    toxic: `¡${ev.name} queda gravemente envenenado!`,
  };
  setDialog(text[ev.status] ?? `¡${ev.name} cambia de estado!`);
  pushCombatFeed(text[ev.status] ?? `${ev.name}: estado`, 'status');
}

function playCallout(ev) {
  setDialog(ev.text);
  showTeamCalloutFx(ev.text);
}

function abilityMeta(ev) {
  const haystack = `${ev.ability ?? ''} ${ev.text ?? ''}`.toLowerCase();
  if (haystack.includes('viento') || haystack.includes('velocidad') || haystack.includes('vel')) {
    return effectMeta('speed');
  }
  if (haystack.includes('intimid') || haystack.includes('reduce el ataque')) {
    return effectMeta('debuff');
  }
  if (haystack.includes('ataque') || haystack.includes('atq') || haystack.includes('combo')) {
    return effectMeta('attack');
  }
  if (haystack.includes('caparazón') || haystack.includes('robustez') || haystack.includes('defensa') || haystack.includes('primer impacto')) {
    return effectMeta('shield');
  }
  if (haystack.includes('drenaje') || haystack.includes('recupera') || haystack.includes('cura')) {
    return effectMeta('heal');
  }
  if (haystack.includes('maldic')) {
    return effectMeta('curse');
  }
  if (haystack.includes('estática') || haystack.includes('paraliza')) {
    return effectMeta('paralyzed');
  }
  if (haystack.includes('blaze') || haystack.includes('enjambre') || haystack.includes('potencia')) {
    return effectMeta('surge');
  }
  return effectMeta('ability');
}

function effectMeta(kind) {
  const table = {
    attack:   { kind: 'attack',   badge: 'ATQ', popup: '+ATQ', label: 'Ataque' },
    speed:    { kind: 'speed',    badge: 'VEL', popup: '+VEL', label: 'Velocidad' },
    shield:   { kind: 'shield',   badge: 'DEF', popup: 'DEF',  label: 'Defensa' },
    heal:     { kind: 'heal',     badge: 'HP',  popup: '+HP',  label: 'Curación' },
    focus:    { kind: 'focus',    badge: 'FCS', popup: 'FOCUS', label: 'Focus' },
    gold:     { kind: 'gold',     badge: '$',   popup: '+ORO', label: 'Oro' },
    debuff:   { kind: 'debuff',   badge: '-ATQ', popup: '-ATQ', label: 'Debuff' },
    poisoned: { kind: 'poisoned', badge: 'PSN', popup: 'PSN', label: 'Veneno' },
    toxic:    { kind: 'toxic',    badge: 'TOX', popup: 'TOX', label: 'Tóxico' },
    paralyzed:{ kind: 'paralyzed',badge: 'PAR', popup: 'PAR', label: 'Parálisis' },
    mud:      { kind: 'mud',      badge: 'SPD', popup: '-VEL', label: 'Lodo' },
    curse:    { kind: 'curse',    badge: 'CRS', popup: 'MALD', label: 'Maldición' },
    surge:    { kind: 'surge',    badge: 'PWR', popup: 'PWR', label: 'Potencia' },
    badge:    { kind: 'badge',    badge: 'INS', popup: 'INS', label: 'Insignia' },
    ability:  { kind: 'ability',  badge: 'ABL', popup: 'ABL', label: 'Habilidad' },
  };
  return table[kind] ?? table.ability;
}

function showEffectFx(fighterEl, meta) {
  if (!fighterEl || fighterEl.classList.contains('fainted')) return;
  const target = fighterEl.querySelector('.rt-sprite-box') ?? fighterEl;
  const old = target.querySelector('.rt-effect-fx');
  if (old) old.remove();
  const fx = el('div', {
    class: `rt-effect-fx ${meta.kind}`,
    title: meta.label,
  }, makeEffectParts(meta.kind));
  target.appendChild(fx);
  fighterEl.classList.add(`rt-effect-${meta.kind}`);
  setTimeout(() => {
    fx.remove();
    fighterEl.classList.remove(`rt-effect-${meta.kind}`);
  }, 1180);
}

function makeEffectParts(kind) {
  const part = (name, count) => Array.from({ length: count }, (_, i) => (
    el('span', { class: `rt-fx-${name} ${name}-${i + 1}` })
  ));
  const map = {
    attack: [
      el('span', { class: 'rt-fx-aura' }),
      ...part('chevron', 4),
      ...part('slash', 3),
    ],
    speed: [
      el('span', { class: 'rt-fx-speed-core' }),
      ...part('streak', 6),
      ...part('afterimage', 2),
    ],
    shield: [
      el('span', { class: 'rt-fx-barrier' }),
      ...part('facet', 6),
    ],
    focus: [
      el('span', { class: 'rt-fx-focus-ring' }),
      el('span', { class: 'rt-fx-focus-lock' }),
      ...part('focus-spark', 4),
    ],
    heal: [
      el('span', { class: 'rt-fx-heal-pulse' }),
      ...part('mote', 8),
    ],
    gold: [
      ...part('coin', 6),
      el('span', { class: 'rt-fx-gold-flash' }),
    ],
    debuff: [
      el('span', { class: 'rt-fx-pressure' }),
      ...part('down', 4),
    ],
    poisoned: [
      el('span', { class: 'rt-fx-puddle' }),
      ...part('bubble', 7),
    ],
    toxic: [
      el('span', { class: 'rt-fx-puddle toxic' }),
      ...part('bubble', 9),
    ],
    paralyzed: [
      ...part('bolt', 4),
      el('span', { class: 'rt-fx-static-ring' }),
    ],
    mud: [
      el('span', { class: 'rt-fx-mud-puddle' }),
      ...part('splat', 7),
    ],
    curse: [
      el('span', { class: 'rt-fx-curse-shade' }),
      ...part('wisp', 5),
      ...part('curse-ring', 2),
    ],
    surge: [
      el('span', { class: 'rt-fx-surge-core' }),
      ...part('flame', 6),
    ],
    badge: [
      el('span', { class: 'rt-fx-badge-burst' }),
      ...part('badge-ray', 6),
    ],
    ability: [
      el('span', { class: 'rt-fx-ability-pulse' }),
      ...part('ability-note', 5),
    ],
  };
  return map[kind] ?? map.ability;
}

function showTeamCalloutFx(text = '') {
  if (!stageEl) return;
  const haystack = text.toLowerCase();
  const meta = haystack.includes('insignia') || haystack.includes('medalla') || haystack.includes(':')
    ? effectMeta('badge')
    : effectMeta('ability');
  const old = stageEl.querySelector('.rt-team-callout-fx');
  if (old) old.remove();
  const node = el('div', { class: `rt-team-callout-fx ${meta.kind}` }, [
    el('span', { class: 'rt-team-callout-beam' }),
    el('span', { class: 'rt-team-callout-wave w1' }),
    el('span', { class: 'rt-team-callout-wave w2' }),
    el('span', { class: 'rt-team-callout-chip c1' }),
    el('span', { class: 'rt-team-callout-chip c2' }),
    el('span', { class: 'rt-team-callout-chip c3' }),
  ]);
  stageEl.appendChild(node);
  setTimeout(() => node.remove(), 1050);
  pushCombatFeed(text, 'ability');
}

function addStatusBadge(fighterEl, status, label = null) {
  const tray = fighterEl.querySelector('[data-status="tray"]');
  if (!tray) return;
  const key = label ?? (status === 'paralyzed' ? 'PAR'
    : status === 'poisoned' ? 'PSN'
      : status === 'toxic' ? 'TOX'
          : status === 'mud' ? 'SPD'
          : status === 'ability' ? 'ABL'
          : status === 'focus' ? 'FCS'
            : 'STS');
  const existing = tray.querySelector(`[data-status-key="${key}"]`);
  if (existing) return;
  tray.appendChild(el('span', { class: `rt-status-badge ${status}`, dataset: { statusKey: key } }, [key]));
}

// ── Move banner (top center) ──────────────────────────────────────────

function showMoveBanner(attackerName, moveName, moveType, side) {
  if (!stageEl) return;
  const old = stageEl.querySelector('.rt-move-banner');
  if (old) old.remove();
  const banner = el('div', {
    class: `rt-move-banner ${side === 'enemy' ? 'enemy' : ''} ${moveFxClass(moveType)}`,
    style: { '--type-color': TYPE_COLORS[moveType] },
  }, [
    el('span', { class: 'rt-mb-arrow' }, [side === 'enemy' ? '◀' : '▶']),
    el('span', { class: 'rt-mb-name' }, [attackerName.toUpperCase()]),
    el('span', { class: 'rt-mb-sep' }, ['→']),
    el('span', { class: 'rt-mb-move' }, [moveName]),
    el('span', {
      class: `rt-mb-type type-badge type-${moveType}`,
      style: { '--type-color': TYPE_COLORS[moveType] },
      dataset: { type: moveType },
    }, [TYPE_NAMES_ES[moveType] || moveType]),
  ]);
  stageEl.appendChild(banner);
  setTimeout(() => banner.remove(), BANNER_LIFETIME);
}

// ── Projectile ────────────────────────────────────────────────────────

function fireProjectile(att, def, moveType, side) {
  if (!stageEl) return;
  const sRect = stageEl.getBoundingClientRect();
  const aSprite = att.querySelector('.rt-sprite');
  const dSprite = def.querySelector('.rt-sprite');
  if (!aSprite || !dSprite) return;
  const a = aSprite.getBoundingClientRect();
  const d = dSprite.getBoundingClientRect();

  const startX = a.left + a.width / 2 - sRect.left;
  const startY = a.top + a.height / 2 - sRect.top;
  const endX = d.left + d.width / 2 - sRect.left;
  const endY = d.top + d.height / 2 - sRect.top;
  const dx = endX - startX;
  const dy = endY - startY;
  // Arc apex offset (perpendicular bias) — bigger for cross-team shots.
  const apex = side === 'enemy' ? 60 : -60;
  const vars = {
    left: startX + 'px',
    top: startY + 'px',
    '--type-color': TYPE_COLORS[moveType],
    '--dx': dx + 'px',
    '--dy': dy + 'px',
    '--apex': apex + 'px',
    '--angle': `${Math.atan2(dy, dx) * 180 / Math.PI}deg`,
    '--travel': PROJECTILE_TRAVEL + 'ms',
  };

  for (let i = 0; i < 6; i++) {
    const trail = el('div', {
      class: `rt-projectile-trail ${moveFxClass(moveType)}`,
      style: {
        ...vars,
        '--delay': `${i * 34}ms`,
        '--trail-scale': String(Math.max(0.35, 0.96 - i * 0.1)),
      },
    });
    stageEl.appendChild(trail);
    setTimeout(() => trail.remove(), PROJECTILE_TRAVEL + i * 34 + 180);
  }

  const proj = el('div', {
    class: `rt-projectile ${moveFxClass(moveType)}`,
    style: vars,
  });
  stageEl.appendChild(proj);
  setTimeout(() => proj.remove(), PROJECTILE_TRAVEL + 80);
}

function spriteCenter(elm) {
  if (!stageEl) return null;
  const sRect = stageEl.getBoundingClientRect();
  const sprite = elm.querySelector('.rt-sprite');
  if (!sprite) return null;
  const rect = sprite.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2 - sRect.left,
    y: rect.top + rect.height / 2 - sRect.top,
  };
}

function drawAttackLine(att, def, moveType) {
  if (!stageEl) return;
  const a = spriteCenter(att);
  const d = spriteCenter(def);
  if (!a || !d) return;
  const dx = d.x - a.x;
  const dy = d.y - a.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const line = el('div', {
    class: 'rt-attack-line',
    style: {
      left: `${a.x}px`,
      top: `${a.y}px`,
      width: `${len}px`,
      transform: `rotate(${angle}deg)`,
      '--type-color': TYPE_COLORS[moveType],
    },
  });
  stageEl.appendChild(line);
  setTimeout(() => line.remove(), 520);
}

function showImpactBurst(target, moveType, typeMult) {
  if (!stageEl) return;
  const d = spriteCenter(target);
  if (!d) return;
  const burst = el('div', {
    class: `rt-impact-burst ${moveFxClass(moveType)} ${typeMult >= 2 ? 'big' : ''}`,
    style: {
      left: `${d.x}px`,
      top: `${d.y}px`,
      '--type-color': TYPE_COLORS[moveType],
    },
  });
  stageEl.appendChild(burst);
  setTimeout(() => burst.remove(), 650);

  const ring = el('div', {
    class: `rt-impact-ring ${typeMult >= 2 ? 'big' : ''}`,
    style: {
      left: `${d.x}px`,
      top: `${d.y}px`,
      '--type-color': TYPE_COLORS[moveType],
    },
  });
  stageEl.appendChild(ring);
  setTimeout(() => ring.remove(), 720);

  const sparks = el('div', {
    class: `rt-impact-sparks ${moveFxClass(moveType)}`,
    style: {
      left: `${d.x}px`,
      top: `${d.y}px`,
      '--type-color': TYPE_COLORS[moveType],
    },
  }, Array.from({ length: typeMult >= 2 ? 14 : 10 }, (_, i) => el('span', {
    style: {
      '--angle': `${(360 / (typeMult >= 2 ? 14 : 10)) * i}deg`,
      '--distance': `${typeMult >= 2 ? 48 + (i % 4) * 8 : 34 + (i % 3) * 7}px`,
      '--delay': `${i * 16}ms`,
    },
  })));
  stageEl.appendChild(sparks);
  setTimeout(() => sparks.remove(), 780);
}

function showImpactVignette(moveType, typeMult) {
  if (!stageEl) return;
  const flash = el('div', {
    class: `rt-impact-vignette ${typeMult >= 2 ? 'big' : ''}`,
    style: { '--type-color': TYPE_COLORS[moveType] },
  });
  stageEl.appendChild(flash);
  setTimeout(() => flash.remove(), 520);
}

// ── Result ────────────────────────────────────────────────────────────

function showResult(root, result) {
  if (state.mode === 'rival') {
    showRivalResult(root, result);
    return;
  }

  const winner = result.winner;
  const isWin = winner === 'player';
  const isDraw = winner === 'draw';

  endBattle(result);
  setMusicScene('result', state);
  playSfx(isWin ? 'win' : isDraw ? 'draw' : 'loss');
  const lb = state.lastBattle;
  const isLeagueWin = isWin && state.round >= currentLeagueMaxRound();
  const isGameEnd = state.hp <= 0 || isLeagueWin;

  setDialog(isWin ? '¡Victoria!' : isDraw ? 'Combate igualado.' : 'Has perdido...');

  const titleText = isWin ? '¡VICTORIA!' : isDraw ? 'EMPATE' : 'DERROTA';
  const titleClass = isWin ? 'win' : isDraw ? 'draw' : 'lose';
  const report = result.report;
  const mvp = report?.mvp;
  const threat = report?.threat;
  const badgeChoices = state.pendingBadgeChoices ?? [];

  const overlay = el('div', { class: 'result-overlay' });
  overlay.appendChild(el('div', { class: 'result-card' }, [
    el('div', { class: `result-title ${titleClass}` }, [titleText]),
    el('div', { class: 'result-sub' }, [
      isWin
        ? lb.hpRecovered > 0
          ? `Recuperas ${lb.hpRecovered} HP por avanzar.`
          : '¡Bien hecho, entrenador!'
        : isDraw ? 'Igualado, sin daños.' : `Pierdes ${lb.hpLost} HP.`,
    ]),
    report ? el('div', { class: 'result-insights' }, [
      mvp ? resultInsightCard('MVP', mvp, `${mvp.damageDone} daño · ${mvp.kills} K.O. · ${mvp.abilityTriggers} habilidad`) : null,
      threat ? resultInsightCard('Amenaza', threat, `${threat.damageDone} daño rival · ${threat.kills} K.O.`) : null,
      el('div', { class: 'result-mini-metric' }, [
        el('span', {}, ['Daño total']),
        el('strong', {}, [`${report.totals.playerDamage} / ${report.totals.enemyDamage}`]),
      ]),
    ]) : null,
    el('div', { class: 'result-stats' }, [
      el('div', { class: 'result-row' }, [
        el('span', {}, ['Ingreso base']),
        el('strong', {}, [`+${lb.income.base} 💰`]),
      ]),
      lb.income.interest > 0 ? el('div', { class: 'result-row' }, [
        el('span', {}, ['Interés (1/5 oro)']),
        el('strong', {}, [`+${lb.income.interest} 💰`]),
      ]) : null,
      lb.income.winBonus > 0 ? el('div', { class: 'result-row' }, [
        el('span', {}, ['Bonus victoria']),
        el('strong', {}, [`+${lb.income.winBonus} 💰`]),
      ]) : null,
      lb.income.streakBonus > 0 ? el('div', { class: 'result-row' }, [
        el('span', {}, [`Racha ×${state.streak}`]),
        el('strong', {}, [`+${lb.income.streakBonus} 💰`]),
      ]) : null,
      lb.income.comebackBonus > 0 ? el('div', { class: 'result-row' }, [
        el('span', {}, ['Bonus remontada']),
        el('strong', {}, [`+${lb.income.comebackBonus} 💰`]),
      ]) : null,
      lb.income.itemBonus > 0 ? el('div', { class: 'result-row' }, [
        el('span', {}, ['Objetos']),
        el('strong', {}, [`+${lb.income.itemBonus} 💰`]),
      ]) : null,
      lb.hpRecovered > 0 ? el('div', { class: 'result-row' }, [
        el('span', {}, ['Descanso de líder']),
        el('strong', {}, [`+${lb.hpRecovered} HP`]),
      ]) : null,
      el('div', { class: 'result-row total' }, [
        el('span', {}, ['Total']),
        el('strong', {}, [`+${lb.income.total} 💰`]),
      ]),
    ]),
    badgeChoices.length ? renderBadgeDraft(badgeChoices, isLeagueWin, isGameEnd) : el('button', {
      class: 'btn btn-primary btn-lg',
      onClick: () => {
        playSfx(isWin ? 'win' : isDraw ? 'draw' : 'cancel');
        nextRound();
      },
    }, [isLeagueWin ? '🏆  VER FINAL' : isGameEnd ? '☠️  GAME OVER' : isWin ? '➜  SIGUIENTE RONDA' : '↻  PREPARAR REVANCHA']),
  ]));

  root.appendChild(overlay);
}

function showRivalResult(root, result) {
  if (state.rival?.transport === 'online') {
    showOnlineRivalResult(root, result);
    return;
  }

  endRivalBattle(result);
  setMusicScene('result', state);
  const duel = state.rival?.lastDuel;
  const players = state.rival?.players ?? [];
  const winnerIndex = duel?.winnerIndex;
  const isDraw = winnerIndex == null;
  playSfx(isDraw ? 'draw' : 'win');

  const titleText = isDraw ? 'EMPATE' : `GANA ${players[winnerIndex]?.name?.toUpperCase() ?? 'RIVAL'}`;
  const titleClass = isDraw ? 'draw' : winnerIndex === 0 ? 'win' : 'lose';
  const report = result.report;
  const mvp = report?.mvp;
  const threat = report?.threat;
  const matchOver = duel?.matchOver;
  const finalWinner = duel?.matchWinnerIndex;

  setDialog(isDraw ? 'Combate igualado.' : `${players[winnerIndex]?.name} se lleva la ronda.`);

  const overlay = el('div', { class: 'result-overlay rival-result-overlay' });
  overlay.appendChild(el('div', { class: 'result-card rival-result-card' }, [
    el('div', { class: `result-title ${titleClass}` }, [titleText]),
    el('div', { class: 'result-sub' }, [
      matchOver
        ? finalWinner == null
          ? 'La serie termina empatada.'
          : `${players[finalWinner]?.name} gana el Rival Link.`
        : `Ronda ${duel?.round ?? state.round}/${state.rival?.maxRounds ?? 5}`,
    ]),
    report ? el('div', { class: 'result-insights' }, [
      mvp ? resultInsightCard('MVP Rojo', mvp, `${mvp.damageDone} daño · ${mvp.kills} K.O.`) : null,
      threat ? resultInsightCard('MVP Azul', threat, `${threat.damageDone} daño · ${threat.kills} K.O.`) : null,
      el('div', { class: 'result-mini-metric' }, [
        el('span', {}, ['Daño total']),
        el('strong', {}, [`${report.totals.playerDamage} / ${report.totals.enemyDamage}`]),
      ]),
    ]) : null,
    el('div', { class: 'rival-result-grid' }, players
      .filter((player) => player?.connected !== false)
      .map((player, idx) =>
        rivalResultPlayerCard(player, player.index ?? idx, duel?.income?.[player.index ?? idx], duel?.hpLost?.[player.index ?? idx] ?? 0))),
    el('button', {
      class: 'btn btn-primary btn-lg',
      onClick: () => {
        playSfx(matchOver ? 'win' : 'start');
        nextRivalRound();
      },
    }, [matchOver ? '🏆  VER RESULTADO FINAL' : '➜  SIGUIENTE PREP']),
  ]));

  root.appendChild(overlay);
}

function showOnlineRivalResult(root, result) {
  completeOnlineBattle();
  setMusicScene('result', state);
  const playerIndex = state.rival?.online?.playerIndex ?? 0;
  const roundResult = state.rival?.lastDuel;
  const duel = roundResult?.byPlayer?.[playerIndex] ?? roundResult;
  const opponentIndex = duel?.players?.find((idx) => idx !== playerIndex) ?? 1;
  const players = state.rival?.players ?? [];
  const winnerIndex = duel?.winnerIndex ?? (
    result.winner === 'player' ? playerIndex :
    result.winner === 'enemy' ? opponentIndex :
    null
  );
  const isDraw = winnerIndex == null;
  const resultClass = isDraw ? 'draw' : winnerIndex === playerIndex ? 'win' : 'lose';
  playSfx(isDraw ? 'draw' : 'win');
  setDialog(isDraw ? 'Combate igualado.' : `${players[winnerIndex]?.name} se lleva la ronda.`);

  const report = result.report;
  const mvp = report?.mvp;
  const threat = report?.threat;
  const overlay = el('div', { class: 'result-overlay rival-result-overlay' });
  overlay.appendChild(el('div', { class: 'result-card rival-result-card' }, [
    el('div', { class: `result-title ${resultClass}` }, [
      isDraw ? 'EMPATE' : `GANA ${players[winnerIndex]?.name?.toUpperCase() ?? 'RIVAL'}`,
    ]),
    el('div', { class: 'result-sub' }, [
      roundResult?.matchOver
        ? 'La serie terminó en el servidor.'
        : `Sala ${state.rival?.online?.code ?? ''} · ronda ${roundResult?.round ?? state.rival?.round}/${state.rival?.maxRounds}`,
    ]),
    report ? el('div', { class: 'result-insights' }, [
      mvp ? resultInsightCard('MVP Rojo', mvp, `${mvp.damageDone} daño · ${mvp.kills} K.O.`) : null,
      threat ? resultInsightCard('MVP Azul', threat, `${threat.damageDone} daño · ${threat.kills} K.O.`) : null,
      el('div', { class: 'result-mini-metric' }, [
        el('span', {}, ['Daño total']),
        el('strong', {}, [`${report.totals.playerDamage} / ${report.totals.enemyDamage}`]),
      ]),
    ]) : null,
    el('div', { class: 'rival-result-grid' }, players
      .filter((player) => player?.connected !== false)
      .map((player, idx) =>
        rivalResultPlayerCard(player, player.index ?? idx, roundResult?.income?.[player.index ?? idx], roundResult?.hpLost?.[player.index ?? idx] ?? 0))),
    el('button', {
      class: 'btn btn-primary btn-lg',
      onClick: () => {
        playSfx(roundResult?.matchOver ? 'win' : 'start');
        nextOnlineRound();
      },
    }, [roundResult?.matchOver ? '🏆  VER RESULTADO FINAL' : '➜  SIGUIENTE PREP']),
  ]));

  root.appendChild(overlay);
}

function rivalResultPlayerCard(player, idx, income, hpLost) {
  const resultKey = state.rival?.lastDuel?.resultKeyByPlayer?.[idx] ?? 'draw';
  const maxHp = RULES.STARTING_HP;
  return el('div', { class: `rival-result-player ${resultKey}` }, [
    el('div', { class: 'rival-result-player-head' }, [
      el('img', { class: 'pixel', src: TRAINER_SPRITE(player.sprite), alt: player.name }),
      el('div', {}, [
        el('span', {}, [`J${idx + 1}`]),
        el('strong', {}, [player.name]),
      ]),
    ]),
    el('div', { class: 'rival-result-metrics' }, [
      el('span', {}, ['HP']),
      el('strong', {}, [`${player.hp}/${maxHp}`]),
      hpLost ? el('em', {}, [`-${hpLost}`]) : el('em', {}, ['sin daño']),
    ]),
    income ? el('div', { class: 'rival-result-metrics' }, [
      el('span', {}, ['Oro']),
      el('strong', {}, [`+${income.total}`]),
      el('em', {}, [`base ${income.base} · int ${income.interest}${income.perkBonus ? ` · perk ${income.perkBonus > 0 ? '+' : ''}${income.perkBonus}` : ''}`]),
    ]) : null,
  ]);
}

function resultInsightCard(label, fighter, detail) {
  return el('div', { class: `result-insight-card ${fighter.side}` }, [
    el('span', { class: 'result-insight-label' }, [label]),
    el('div', { class: 'result-insight-main' }, [
      miniIcon(fighter.speciesId, { title: fighter.name }),
      el('strong', {}, [fighter.name]),
    ]),
    el('span', { class: 'result-insight-detail' }, [detail]),
  ]);
}

function renderBadgeDraft(choices, isLeagueWin, isGameEnd) {
  return el('div', { class: 'badge-draft' }, [
    el('div', { class: 'badge-draft-title' }, ['ELIGE INSIGNIA']),
    el('div', { class: 'badge-draft-copy' }, ['Una recompensa permanente para esta run.']),
    el('div', { class: 'badge-draft-grid' }, choices.map((badge) => {
      const full = BADGES_BY_ID[badge.id] ?? badge;
      return el('button', {
        class: 'badge-draft-card',
        style: { '--type-color': TYPE_COLORS[full.theme] },
        onClick: () => {
          if (claimBadge(full.id)) {
            playSfx('badge');
            nextRound();
          }
        },
      }, [
        el('span', { class: 'badge-draft-mark' }, ['◆']),
        el('strong', {}, [full.name]),
        el('span', {}, [full.text]),
      ]);
    })),
    isGameEnd || isLeagueWin ? el('div', { class: 'badge-draft-note' }, ['Después verás el cierre de la Liga.']) : null,
  ]);
}

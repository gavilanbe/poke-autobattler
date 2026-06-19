// Procedural Web Audio score + semantic SFX for Poké Autobattler.
// The core motif is intentionally small so every scene can mutate it without
// feeling like a separate song.

const STORE_KEY = 'coliseo-audio-muted';
const LOOKAHEAD_MS = 28;
const SCHEDULE_AHEAD = 0.16;

const MOTIF = [0, 3, 7, 10, 12, 10, 7, 3];
const MOTIF_STEPS = [0, 2, 4, 6, 8, 10, 12, 14];
const CHORDS = [0, -3, 5, 7];
const TITLE_CHORDS = [0, 7, 5, 3, -2, 3, 5, 7];
const STARTER_CHORDS = [0, 5, 7, 3];
const SHOP_CHORDS = [0, 3, 5, -2];
const RESULT_WIN_CHORDS = [0, 5, 7, 12];
const RESULT_LOSE_CHORDS = [0, -2, -5, -7];
const VICTORY_CHORDS = [0, 5, 7, 12];
const GAMEOVER_CHORDS = [0, -5, -7, -2];
const TITLE_LEADS = [
  { 0: 0, 3: 7, 6: 12, 10: 15, 14: 12 },
  { 0: 12, 4: 19, 7: 17, 10: 15, 13: 12 },
  { 0: 7, 4: 10, 8: 15, 11: 17, 14: 19 },
  { 0: 19, 3: 17, 6: 15, 10: 12, 14: 10 },
  { 0: 3, 4: 7, 8: 12, 12: 15 },
  { 0: 15, 5: 17, 8: 19, 12: 22 },
  { 0: 12, 4: 15, 8: 19, 11: 22, 14: 24 },
  { 0: 24, 4: 22, 8: 19, 12: 17, 15: 15 },
];
const STARTER_LEADS = [
  { 0: 12, 3: 15, 6: 17, 10: 15, 13: 12 },
  { 0: 7, 4: 12, 8: 14, 11: 12, 14: 10 },
  { 0: 10, 3: 12, 6: 15, 10: 17, 13: 15 },
  { 0: 12, 5: 10, 8: 7, 12: 10 },
];
const SHOP_LEADS = [
  { 0: 7, 6: 10, 10: 12, 14: 10 },
  { 2: 5, 6: 7, 10: 10, 14: 12 },
  { 0: 12, 5: 10, 10: 7, 13: 5 },
  { 0: 3, 6: 7, 10: 10, 14: 7 },
];
const RESULT_WIN_LEADS = [
  { 0: 12, 4: 15, 8: 19, 12: 17 },
  { 0: 19, 5: 17, 9: 15, 13: 12 },
];
const RESULT_LOSE_LEADS = [
  { 0: 7, 5: 5, 9: 3, 13: 0 },
  { 0: 3, 6: 0, 10: -2, 14: -5 },
];
const VICTORY_LEADS = [
  { 0: 12, 3: 15, 6: 19, 10: 24, 14: 22 },
  { 0: 19, 4: 22, 8: 24, 12: 27 },
  { 0: 24, 5: 22, 8: 19, 12: 17 },
  { 0: 19, 4: 24, 8: 27, 12: 31 },
];
const GAMEOVER_LEADS = [
  { 0: 0, 6: -2, 10: -5 },
  { 0: 3, 7: 0, 12: -2 },
];
const BATTLE_LOOP_BARS = 16;
const BATTLE_CHORDS = [
  0, 0, -5, -5,
  -3, -3, -7, -7,
  0, -2, -3, -5,
  -7, -5, -3, -2,
];
const BATTLE_OPENING_RUN = [
  12, 12, 15, 17, 15, 12, 10, 10, 12, 15, 17, 19, 17, 15, 12, 10,
  7, 7, 10, 12, 10, 7, 5, 5, 7, 10, 12, 15, 14, 12, 10, 7,
];
const BATTLE_BASS = [0, null, null, 7, 0, null, 10, null, 0, null, null, 7, -2, null, 0, null];
const BATTLE_BASS_HEAVY = [0, null, 0, 7, 0, null, 10, 7, 0, null, 0, 7, -2, null, 0, 7];
const BATTLE_LEADS = [
  { 0: 12, 4: 15, 7: 14, 10: 12, 12: 10 },
  { 0: 15, 3: 17, 6: 15, 10: 12, 14: 10 },
  { 0: 10, 4: 12, 8: 15, 11: 17, 14: 15 },
  { 0: 17, 4: 19, 7: 17, 10: 15, 13: 12 },
  { 0: 12, 3: 15, 8: 19, 12: 17, 15: 15 },
  { 0: 15, 4: 14, 8: 12, 11: 10, 14: 12 },
  { 0: 7, 4: 10, 8: 12, 12: 15, 15: 14 },
  { 0: 12, 6: 17, 10: 19, 14: 17 },
];
const BATTLE_COUNTERS = [
  { 6: 24, 14: 22 },
  { 4: 22, 12: 24 },
];

const SCENES = {
  title:   { bpm: 112, root: 57, density: 0.72, drum: 'title', lead: 'wide',   mood: 'major' },
  starter: { bpm: 108, root: 57, density: 0.64, drum: 'light', lead: 'pluck',  mood: 'major' },
  shop:    { bpm: 104, root: 57, density: 0.58, drum: 'light', lead: 'pluck',  mood: 'major' },
  battle:  { bpm: 136, root: 57, density: 0.88, drum: 'drive', lead: 'pluck',  mood: 'minor' },
  result:  { bpm: 94,  root: 57, density: 0.42, drum: 'none',  lead: 'soft',   mood: 'major' },
  victory: { bpm: 118, root: 57, density: 0.72, drum: 'light', lead: 'wide',   mood: 'major' },
  gameover:{ bpm: 72,  root: 57, density: 0.32, drum: 'none',  lead: 'soft',   mood: 'minor' },
};

const TYPE_SFX = {
  normal:   { freq: 520, wave: 'triangle', filter: 1300 },
  fire:     { freq: 196, wave: 'sawtooth', filter: 1800 },
  water:    { freq: 330, wave: 'sine',     filter: 900 },
  electric: { freq: 880, wave: 'square',   filter: 2600 },
  grass:    { freq: 392, wave: 'triangle', filter: 1050 },
  ice:      { freq: 740, wave: 'sine',     filter: 2200 },
  fighting: { freq: 165, wave: 'square',   filter: 900 },
  poison:   { freq: 247, wave: 'sawtooth', filter: 720 },
  ground:   { freq: 110, wave: 'triangle', filter: 520 },
  flying:   { freq: 660, wave: 'triangle', filter: 1900 },
  psychic:  { freq: 622, wave: 'sine',     filter: 2400 },
  bug:      { freq: 466, wave: 'square',   filter: 1500 },
  rock:     { freq: 123, wave: 'triangle', filter: 620 },
  ghost:    { freq: 185, wave: 'sine',     filter: 680 },
  dragon:   { freq: 147, wave: 'sawtooth', filter: 1300 },
  dark:     { freq: 208, wave: 'sawtooth', filter: 600 },
  steel:    { freq: 784, wave: 'triangle', filter: 3200 },
  fairy:    { freq: 932, wave: 'sine',     filter: 2800 },
};

let ctx = null;
let master = null;
let musicBus = null;
let sfxBus = null;
let delaySend = null;
let delay = null;
let noiseBuffer = null;
let timer = null;
let step = 0;
let nextNoteTime = 0;
let scene = 'title';
let previousScene = null;
let resultTone = 'draw';
let installed = false;
let muted = false;
let started = false;
let audioButton = null;
let intensity = 1;
let lastSfxAt = new Map();

export function installAudioUX() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  muted = localStorage.getItem(STORE_KEY) === '1';
  createAudioButton();

  window.addEventListener('pointerdown', () => {
    ensureAudio();
  }, { capture: true });

  document.addEventListener('click', (event) => {
    const target = event.target?.closest?.('button,.slot,.league-cell,.starter-card');
    if (!target || target.disabled) return;
    playSfx('ui');
  }, true);

  document.addEventListener('visibilitychange', () => {
    if (!master || !ctx) return;
    const value = document.hidden || muted ? 0 : 1;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(value, ctx.currentTime, 0.035);
  });
}

export function setMusicScene(phase, gameState = null) {
  if (phase === 'result' && gameState?.lastBattle?.winner) {
    resultTone = gameState.lastBattle.winner === 'player'
      ? 'win'
      : gameState.lastBattle.winner === 'enemy'
        ? 'lose'
        : 'draw';
  }
  const next = phase === 'gameover' ? 'gameover'
    : phase === 'victory' ? 'victory'
    : phase === 'battle' ? 'battle'
    : phase === 'starter' ? 'starter'
    : phase === 'result' ? 'result'
    : phase === 'shop' ? 'shop'
    : 'title';

  if (next === scene) return;
  previousScene = scene;
  scene = next;
  step = 0;
  if (ctx) nextNoteTime = ctx.currentTime + 0.05;
  if (started) {
    if (scene === 'victory') playSfx('victory');
    else if (scene === 'gameover') playSfx('loss');
    else if (scene === 'battle') playSfx('battleStart');
  }
}

export function setMusicIntensity(value = 1) {
  intensity = Math.max(0.35, Math.min(1.45, value));
}

export function toggleMute() {
  muted = !muted;
  localStorage.setItem(STORE_KEY, muted ? '1' : '0');
  if (master && ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.035);
  }
  updateAudioButton();
  if (!muted) playSfx('ui');
  return muted;
}

export function playSfx(name, data = {}) {
  ensureAudio();
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  const throttle = data.throttle ?? (name === 'ui' ? 0.035 : 0);
  const last = lastSfxAt.get(name) ?? 0;
  if (throttle && now - last < throttle) return;
  lastSfxAt.set(name, now);

  switch (name) {
    case 'ui': return blip(now, 740, 0.045, 0.035);
    case 'cancel': return blip(now, 420, 0.08, 0.04);
    case 'error': return errorBuzz(now);
    case 'start': return startFanfare(now);
    case 'pack': return arpeggio(now, [62, 67, 74, 79], 0.055, 0.055);
    case 'buy': return coin(now);
    case 'sell': return fallingCoin(now);
    case 'roll': return rollTick(now);
    case 'lock': return lockThunk(now);
    case 'counter': return radar(now);
    case 'formation': return shuffle(now);
    case 'promote': return arpeggio(now, [57, 62, 69], 0.06, 0.05);
    case 'equip': return sparkle(now, 780);
    case 'tm': return sparkle(now, 980);
    case 'evolve': return evolution(now);
    case 'battleTransition': return battleTransition(now);
    case 'battleStart': return battleStart(now);
    case 'round': return tomFill(now);
    case 'attack': return typeAttack(data, now);
    case 'impact': return impact(data, now);
    case 'heal': return heal(now);
    case 'faint': return faint(now);
    case 'dodge': return dodge(now);
    case 'ability': return sparkle(now, 700);
    case 'gold': return coin(now);
    case 'badge': return arpeggio(now, [62, 66, 69, 74, 81], 0.06, 0.065);
    case 'win': return winStinger(now);
    case 'victory': return victoryStinger(now);
    case 'loss': return lossStinger(now);
    case 'draw': return drawStinger(now);
    default: return blip(now, 600, 0.04, 0.025);
  }
}

function ensureAudio() {
  if (typeof window === 'undefined') return;
  if (!ctx) initAudio();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (!started) {
    started = true;
    nextNoteTime = ctx.currentTime + 0.05;
    startTransport();
    updateAudioButton();
  }
}

function initAudio() {
  const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextCtor) return;
  ctx = new AudioContextCtor();
  master = ctx.createGain();
  musicBus = ctx.createGain();
  sfxBus = ctx.createGain();
  delaySend = ctx.createGain();
  delay = ctx.createDelay(0.55);
  const feedback = ctx.createGain();
  const delayFilter = ctx.createBiquadFilter();
  const comp = ctx.createDynamicsCompressor();

  master.gain.value = muted ? 0 : 1;
  musicBus.gain.value = 0.42;
  sfxBus.gain.value = 0.72;
  delaySend.gain.value = 0.16;
  delay.delayTime.value = 0.24;
  feedback.gain.value = 0.28;
  delayFilter.type = 'lowpass';
  delayFilter.frequency.value = 1800;
  comp.threshold.value = -18;
  comp.knee.value = 18;
  comp.ratio.value = 4;
  comp.attack.value = 0.006;
  comp.release.value = 0.18;

  musicBus.connect(comp);
  sfxBus.connect(comp);
  musicBus.connect(delaySend);
  delaySend.connect(delay);
  delay.connect(delayFilter);
  delayFilter.connect(feedback);
  feedback.connect(delay);
  delayFilter.connect(comp);
  comp.connect(master);
  master.connect(ctx.destination);
  noiseBuffer = makeNoiseBuffer();
}

function startTransport() {
  if (timer) clearInterval(timer);
  timer = setInterval(scheduleLoop, LOOKAHEAD_MS);
}

function scheduleLoop() {
  if (!ctx || !musicBus) return;
  if (muted) {
    nextNoteTime = ctx.currentTime + 0.05;
    return;
  }
  const cfg = SCENES[scene] ?? SCENES.title;
  const stepSeconds = 60 / cfg.bpm / 4;
  while (nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD) {
    scheduleStep(step, nextNoteTime, cfg);
    step += 1;
    nextNoteTime += stepSeconds;
  }
}

function scheduleStep(i, time, cfg) {
  if (scene === 'battle') {
    scheduleBattleStep(i, time, cfg);
    return;
  }

  const pos = i % 16;
  const bar = Math.floor(i / 16);
  const chord = sceneChordOffset(scene, bar);
  const root = cfg.root + chord;
  const density = cfg.density * (scene === 'result' || scene === 'gameover' ? 1 : intensity);

  if (pos === 0 && scene !== previousScene) previousScene = scene;

  scheduleSceneDrums(pos, time, cfg, density);
  scheduleSceneBass(pos, time, root, density);
  scheduleSceneHarmony(pos, time, root, density);
  scheduleSceneLead(pos, bar, time, root, cfg, density);
}

function sceneChordOffset(name, bar) {
  if (name === 'title') return TITLE_CHORDS[bar % TITLE_CHORDS.length];
  if (name === 'starter') return STARTER_CHORDS[bar % STARTER_CHORDS.length];
  if (name === 'shop') return SHOP_CHORDS[bar % SHOP_CHORDS.length];
  if (name === 'victory') return VICTORY_CHORDS[bar % VICTORY_CHORDS.length];
  if (name === 'gameover') return GAMEOVER_CHORDS[bar % GAMEOVER_CHORDS.length];
  if (name === 'result') {
    const chords = resultTone === 'lose' ? RESULT_LOSE_CHORDS : RESULT_WIN_CHORDS;
    return chords[bar % chords.length];
  }
  return CHORDS[bar % CHORDS.length];
}

function scheduleSceneDrums(pos, time, cfg, density) {
  if (scene === 'title') {
    if (pos === 0 || pos === 8) kick(time, 0.17 * density, musicBus);
    if (pos === 4 || pos === 12) snare(time, 0.07 * density, musicBus);
    if (pos === 2 || pos === 6 || pos === 10 || pos === 14) hat(time, 0.026 * density);
    if (pos === 15) note(156, time, 0.055, {
      type: 'triangle',
      gain: 0.024 * density,
      filter: 760,
      release: 0.03,
      bus: musicBus,
    });
    return;
  }
  if (cfg.drum !== 'light') return;
  if (scene === 'shop') {
    if (pos === 0 || pos === 8) kick(time, 0.16 * density, musicBus);
    if (pos === 4 || pos === 12) snare(time, 0.085 * density, musicBus);
    if (pos === 3 || pos === 7 || pos === 11 || pos === 15) hat(time, 0.026 * density);
    return;
  }
  if (scene === 'starter') {
    if (pos === 0 || pos === 8 || pos === 11) kick(time, 0.21 * density, musicBus);
    if (pos === 4 || pos === 12) snare(time, 0.105 * density, musicBus);
    if (pos === 2 || pos === 6 || pos === 10 || pos === 14) hat(time, 0.036 * density);
    return;
  }
  if (scene === 'victory') {
    if (pos === 0 || pos === 6 || pos === 8) kick(time, 0.2 * density, musicBus);
    if (pos === 4 || pos === 12 || pos === 15) snare(time, 0.1 * density, musicBus);
    if (pos % 4 === 2) hat(time, 0.032 * density);
    return;
  }
  if (pos === 0 || pos === 8) kick(time, 0.2 * density, musicBus);
  if (pos === 4 || pos === 12) snare(time, 0.1 * density, musicBus);
  if (pos % 4 === 2) hat(time, 0.035 * density);
}

function scheduleSceneBass(pos, time, root, density) {
  if (scene === 'title') {
    const titleLifts = { 0: 0, 4: 7, 8: 12, 12: 7 };
    const lift = titleLifts[pos];
    if (lift == null) return;
    note(midi(root - 24 + lift), time, pos === 0 ? 0.34 : 0.18, {
      type: 'triangle',
      gain: (pos === 0 ? 0.064 : 0.046) * density,
      filter: 720,
      attack: 0.006,
      release: 0.075,
      bus: musicBus,
    });
    if (pos === 0 || pos === 8) {
      note(midi(root - 12 + lift), time + 0.018, 0.13, {
        type: 'triangle',
        gain: 0.018 * density,
        filter: 980,
        release: 0.05,
        bus: musicBus,
      });
    }
    return;
  }
  if (pos !== 0 && pos !== 8 && !(scene === 'shop' && pos === 11) && !(scene === 'starter' && pos === 13)) return;
  const lift = pos === 8 ? 7 : pos === 11 ? 10 : pos === 13 ? 12 : 0;
  const dur = scene === 'gameover' ? 0.46 : scene === 'title' ? 0.62 : 0.24;
  const gain = scene === 'title' || scene === 'gameover' ? 0.045 : 0.058;
  note(midi(root - 24 + lift), time, dur, {
    type: 'triangle',
    gain: gain * density,
    filter: scene === 'gameover' ? 360 : 620,
    attack: scene === 'title' || scene === 'gameover' ? 0.025 : 0.006,
    release: scene === 'title' || scene === 'gameover' ? 0.18 : 0.065,
    bus: musicBus,
  });
}

function scheduleSceneHarmony(pos, time, root, density) {
  if (scene === 'title') {
    if (pos === 0) chordPad([root, root + 7, root + 12, root + 16], time, 1.25, 0.028 * density);
    if (pos === 8) chordPad([root + 7, root + 12, root + 15, root + 19], time, 0.52, 0.018 * density);
    if (pos === 6 || pos === 14) {
      [root + 19, root + 24].forEach((m, idx) => note(midi(m), time + idx * 0.014, 0.07, {
        type: 'sine',
        gain: 0.012 * density,
        filter: 2600,
        release: 0.055,
        bus: musicBus,
      }));
    }
    return;
  }
  if (scene === 'starter') {
    if (pos === 0 || pos === 8) chordPad([root + 7, root + 12, root + 16], time, 0.24, 0.019 * density);
    if (pos === 14) chordPad([root + 5, root + 9, root + 12], time, 0.12, 0.014 * density);
    return;
  }
  if (scene === 'shop') {
    if (pos === 0 || pos === 10) chordPad([root + 7, root + 12, root + 15], time, 0.32, 0.017 * density);
    if (pos === 6 || pos === 14) note(midi(root + 19), time, 0.08, {
      type: 'sine',
      gain: 0.01 * density,
      filter: 1500,
      release: 0.06,
      bus: musicBus,
    });
    return;
  }
  if (scene === 'result') {
    const isLoss = resultTone === 'lose';
    if (pos === 0) {
      chordPad(
        isLoss ? [root, root + 3, root + 7] : [root, root + 7, root + 12],
        time,
        1.05,
        (isLoss ? 0.018 : 0.025) * density,
      );
    }
    return;
  }
  if (scene === 'victory') {
    if (pos === 0 || pos === 8) chordPad([root, root + 7, root + 12, root + 16], time, 0.7, 0.024 * density);
    return;
  }
  if (scene === 'gameover') {
    if (pos === 0) chordPad([root - 12, root - 5, root], time, 1.8, 0.018 * density);
  }
}

function scheduleSceneLead(pos, bar, time, root, cfg, density) {
  const leadMap = sceneLeadMap(scene, bar);
  const degree = leadMap?.[pos];
  if (degree != null) {
    const octave = scene === 'gameover' ? 12 : scene === 'title' || scene === 'result' ? 12 : 12;
    const dur = scene === 'title' ? 0.14 : scene === 'gameover' ? 0.22 : scene === 'victory' ? 0.13 : 0.1;
    const gain = scene === 'title' ? 0.046 : scene === 'shop' ? 0.03 : scene === 'starter' ? 0.036 : scene === 'victory' ? 0.04 : 0.032;
    note(midi(root + degree + octave), time, dur, {
      type: cfg.lead === 'wide' ? 'triangle' : cfg.lead === 'soft' ? 'sine' : 'triangle',
      gain: gain * density,
      filter: scene === 'title' ? 2350 : cfg.lead === 'soft' ? 1300 : cfg.lead === 'wide' ? 1700 : 1550,
      detune: cfg.lead === 'wide' ? 4 : 0,
      release: scene === 'title' ? 0.07 : scene === 'gameover' ? 0.12 : 0.055,
      bus: musicBus,
    });
    return;
  }

  const motifIdx = MOTIF_STEPS.indexOf(pos);
  if (motifIdx === -1 || scene !== 'shop') return;
  if (motifIdx === 1 || motifIdx === 5) {
    leadNote(midi(root + MOTIF[motifIdx] + 12), time, 0.08, cfg);
  }
}

function sceneLeadMap(name, bar) {
  if (name === 'title') return TITLE_LEADS[bar % TITLE_LEADS.length];
  if (name === 'starter') return STARTER_LEADS[bar % STARTER_LEADS.length];
  if (name === 'shop') return SHOP_LEADS[bar % SHOP_LEADS.length];
  if (name === 'victory') return VICTORY_LEADS[bar % VICTORY_LEADS.length];
  if (name === 'gameover') return GAMEOVER_LEADS[bar % GAMEOVER_LEADS.length];
  if (name === 'result') {
    const maps = resultTone === 'lose' ? RESULT_LOSE_LEADS : RESULT_WIN_LEADS;
    return maps[bar % maps.length];
  }
  return null;
}

function scheduleBattleStep(i, time, cfg) {
  const pos = i % 16;
  const bar = Math.floor(i / 16);
  const loopBar = bar % BATTLE_LOOP_BARS;
  const phrase = Math.max(0, Math.floor((loopBar - 2) / 2));
  const section = Math.floor(loopBar / 8);
  const chord = BATTLE_CHORDS[loopBar];
  const root = cfg.root + chord;
  const tension = Math.max(0, intensity - 1);
  const phraseLift = section === 1 ? 0.06 : 0;
  const density = cfg.density * (0.9 + phraseLift + tension * 0.36);

  if ([0, 8, 11].includes(pos) || (section === 1 && pos === 3)) {
    kick(time, 0.24 * density, musicBus);
  }
  if (pos === 4 || pos === 12) snare(time, 0.145 * density, musicBus);
  if (section === 1 && (pos === 7 || pos === 15)) {
    snare(time, 0.038 * density, musicBus);
  }
  if (pos === 2 || pos === 6 || pos === 10 || pos === 14 || (tension > 0.2 && pos % 8 === 1)) {
    hat(time, 0.045 * density);
  }

  if (loopBar % 8 === 7) {
    if (pos === 12) battleTomRun(time, density);
    if (pos === 15) noise(time, 0.11, {
      filterType: 'highpass',
      filter: 1900 + tension * 900,
      gain: 0.018 + tension * 0.018,
      bus: musicBus,
    });
  }

  const bassPattern = section >= 1 ? BATTLE_BASS_HEAVY : BATTLE_BASS;
  const bassDegree = bassPattern[pos];
  if (bassDegree != null) {
    const accent = pos === 0 || pos === 3 || pos === 11 || pos === 15;
    if (pos === 0) {
      note(midi(root - 36), time, 0.18, {
        type: 'triangle',
        gain: 0.038 + tension * 0.012,
        filter: 360,
        release: 0.07,
        bus: musicBus,
      });
    }
    note(midi(root - 24 + bassDegree), time, accent ? 0.118 : 0.076, {
      type: 'triangle',
      gain: (accent ? 0.092 : 0.07) + phraseLift * 0.035 + tension * 0.02,
      filter: 560 + tension * 170,
      release: 0.04,
      bus: musicBus,
    });
  }

  if (pos === 6 || pos === 14 || (section === 1 && pos === 10)) {
    const color = pos === 14 ? [7, 12, 15] : [10, 12, 17];
    color.forEach((degree, idx) => note(midi(root + degree), time + idx * 0.006, 0.055, {
      type: idx === 0 ? 'triangle' : 'sine',
      gain: 0.014 + phraseLift * 0.007 + tension * 0.004,
      filter: 1250 + phraseLift * 580,
      release: 0.055,
      bus: musicBus,
    }));
  }

  if (loopBar < 2) {
    const introDegree = BATTLE_OPENING_RUN[loopBar * 16 + pos];
    const introAccent = [0, 3, 6, 10, 13, 15].includes(pos);
    if (introAccent) {
      note(midi(cfg.root + introDegree), time, 0.082, {
        type: 'triangle',
        gain: 0.042 + tension * 0.008,
        filter: 1650 + tension * 320,
        release: 0.04,
        bus: musicBus,
      });
    }
    return;
  }

  const leadMap = BATTLE_LEADS[phrase];
  const leadDegree = leadMap[pos];
  if (leadDegree != null) {
    const climb = loopBar % 8 === 7 && pos >= 13 ? 7 : 0;
    const clipped = pos === 15;
    if (pos === 0 && bar % 2 === 0) {
      note(midi(root + leadDegree - 1), time - 0.018, 0.035, {
        type: 'triangle',
        gain: 0.012,
        filter: 1500,
        release: 0.035,
        bus: musicBus,
      });
    }
    note(midi(root + leadDegree + climb), time, clipped ? 0.056 : 0.092, {
      type: 'triangle',
      gain: 0.038 + phraseLift * 0.018 + tension * 0.01,
      filter: 1700 + phraseLift * 520 + tension * 300,
      release: clipped ? 0.04 : 0.065,
      bus: musicBus,
    });
  }

  const counterMap = BATTLE_COUNTERS[section] ?? BATTLE_COUNTERS[0];
  const counterDegree = counterMap[pos];
  if (counterDegree != null && loopBar % 2 === 1) {
    note(midi(root + counterDegree), time, 0.055, {
      type: 'sine',
      gain: 0.014 + phraseLift * 0.006 + tension * 0.004,
      filter: 1900,
      release: 0.065,
      bus: musicBus,
    });
  }

  if (tension > 0.22 && pos === 9) {
    note(midi(root + 17), time, 0.045, {
      type: 'triangle',
      gain: 0.01 + tension * 0.008,
      filter: 2100,
      release: 0.04,
      bus: musicBus,
    });
  }
}

function leadNote(freq, time, dur, cfg) {
  const type = cfg.lead === 'soft' ? 'sine' : cfg.lead === 'wide' ? 'triangle' : cfg.lead === 'pluck' ? 'triangle' : 'square';
  const gain = cfg.lead === 'wide' ? 0.026 : cfg.lead === 'soft' ? 0.022 : 0.032;
  note(freq, time, dur, {
    type,
    gain,
    filter: cfg.lead === 'wide' ? 1500 : cfg.lead === 'soft' ? 1250 : 1700,
    detune: cfg.lead === 'wide' ? 4 : 0,
    bus: musicBus,
  });
}

function chordPad(notes, time, dur, gain) {
  notes.forEach((m, idx) => note(midi(m), time + idx * 0.012, dur, {
    type: 'triangle',
    gain,
    attack: 0.035,
    release: 0.18,
    filter: 1050,
    bus: musicBus,
  }));
}

function note(freq, time, dur, opts = {}) {
  if (!ctx) return;
  const bus = opts.bus ?? sfxBus;
  const out = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const osc = ctx.createOscillator();
  const attack = opts.attack ?? 0.006;
  const release = opts.release ?? 0.055;
  const peak = opts.gain ?? 0.05;

  osc.type = opts.type ?? 'square';
  osc.frequency.setValueAtTime(freq, time);
  if (opts.detune) osc.detune.setValueAtTime(opts.detune, time);
  filter.type = opts.filterType ?? 'lowpass';
  filter.frequency.setValueAtTime(opts.filter ?? 1800, time);
  filter.Q.value = opts.q ?? 0.8;

  out.gain.setValueAtTime(0, time);
  out.gain.linearRampToValueAtTime(peak, time + attack);
  out.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(attack + 0.01, dur + release));

  osc.connect(filter);
  filter.connect(out);
  out.connect(bus);
  osc.start(time);
  osc.stop(time + dur + release + 0.04);

  if (opts.detune) {
    const osc2 = ctx.createOscillator();
    osc2.type = osc.type;
    osc2.frequency.setValueAtTime(freq, time);
    osc2.detune.setValueAtTime(-opts.detune, time);
    osc2.connect(filter);
    osc2.start(time);
    osc2.stop(time + dur + release + 0.04);
  }
}

function sweep(fromFreq, toFreq, time, dur, opts = {}) {
  if (!ctx) return;
  const bus = opts.bus ?? sfxBus;
  const out = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const osc = ctx.createOscillator();
  const attack = opts.attack ?? 0.004;
  const release = opts.release ?? 0.04;
  const peak = opts.gain ?? 0.05;
  const endTime = time + dur;

  osc.type = opts.type ?? 'sawtooth';
  osc.frequency.setValueAtTime(Math.max(1, fromFreq), time);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, toFreq), endTime);
  if (opts.detune) osc.detune.setValueAtTime(opts.detune, time);
  filter.type = opts.filterType ?? 'lowpass';
  filter.frequency.setValueAtTime(opts.filter ?? 1800, time);
  if (opts.filterEnd) filter.frequency.exponentialRampToValueAtTime(Math.max(1, opts.filterEnd), endTime);
  filter.Q.value = opts.q ?? 0.8;
  out.gain.setValueAtTime(0, time);
  out.gain.linearRampToValueAtTime(peak, time + attack);
  out.gain.exponentialRampToValueAtTime(0.0001, time + dur + release);
  osc.connect(filter);
  filter.connect(out);
  out.connect(bus);
  osc.start(time);
  osc.stop(time + dur + release + 0.04);
}

function noise(time, dur, opts = {}) {
  if (!ctx || !noiseBuffer) return;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const out = ctx.createGain();
  src.buffer = noiseBuffer;
  src.loop = true;
  filter.type = opts.filterType ?? 'bandpass';
  filter.frequency.setValueAtTime(opts.filter ?? 1200, time);
  filter.Q.value = opts.q ?? 1;
  out.gain.setValueAtTime(0, time);
  out.gain.linearRampToValueAtTime(opts.gain ?? 0.1, time + (opts.attack ?? 0.004));
  out.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  src.connect(filter);
  filter.connect(out);
  out.connect(opts.bus ?? sfxBus);
  src.start(time);
  src.stop(time + dur + 0.025);
}

function noiseSweep(time, dur, fromFilter, toFilter, opts = {}) {
  if (!ctx || !noiseBuffer) return;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const out = ctx.createGain();
  const endTime = time + dur;
  src.buffer = noiseBuffer;
  src.loop = true;
  filter.type = opts.filterType ?? 'bandpass';
  filter.frequency.setValueAtTime(Math.max(1, fromFilter), time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(1, toFilter), endTime);
  filter.Q.value = opts.q ?? 1;
  out.gain.setValueAtTime(0, time);
  out.gain.linearRampToValueAtTime(opts.gain ?? 0.1, time + (opts.attack ?? 0.004));
  out.gain.exponentialRampToValueAtTime(0.0001, endTime);
  src.connect(filter);
  filter.connect(out);
  out.connect(opts.bus ?? sfxBus);
  src.start(time);
  src.stop(time + dur + 0.025);
}

function makeNoiseBuffer() {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function midi(n) {
  return 440 * Math.pow(2, (n - 69) / 12);
}

function blip(time, freq, dur, gain) {
  note(freq, time, dur, { type: 'triangle', gain, filter: 1800 });
}

function arpeggio(time, notes, gap, gain) {
  notes.forEach((n, i) => note(midi(n), time + i * gap, 0.08, {
    type: 'square',
    gain,
    filter: 2400,
    release: 0.04,
  }));
}

function sparkle(time, base = 880) {
  [0, 4, 7, 12].forEach((semi, i) => note(base * Math.pow(2, semi / 12), time + i * 0.035, 0.07, {
    type: 'sine',
    gain: 0.055,
    filter: 3600,
    release: 0.05,
  }));
  noise(time, 0.18, { filterType: 'highpass', filter: 3600, gain: 0.032 });
}

function coin(time) {
  arpeggio(time, [83, 88, 91], 0.035, 0.052);
}

function fallingCoin(time) {
  [84, 79, 74].forEach((n, i) => note(midi(n), time + i * 0.04, 0.075, {
    type: 'triangle',
    gain: 0.045,
    filter: 2200,
  }));
}

function errorBuzz(time) {
  note(164, time, 0.18, { type: 'sawtooth', gain: 0.06, filter: 600 });
  note(146, time + 0.04, 0.18, { type: 'sawtooth', gain: 0.04, filter: 560 });
}

function startFanfare(time) {
  kick(time, 0.18);
  [57, 64, 69, 72, 76].forEach((n, i) => note(midi(n), time + i * 0.07, 0.12, {
    type: 'triangle',
    gain: 0.046 - i * 0.003,
    filter: 1650 + i * 120,
    release: 0.055,
  }));
  chordPad([57, 64, 69], time + 0.22, 0.65, 0.018);
  noise(time + 0.25, 0.14, { filterType: 'highpass', filter: 1900, gain: 0.018 });
}

function rollTick(time) {
  for (let i = 0; i < 6; i++) blip(time + i * 0.026, 360 + i * 95, 0.035, 0.032);
  noise(time, 0.16, { filterType: 'highpass', filter: 1800, gain: 0.035 });
}

function lockThunk(time) {
  note(92, time, 0.08, { type: 'square', gain: 0.085, filter: 360 });
  noise(time, 0.08, { filter: 420, gain: 0.08 });
}

function radar(time) {
  [0, 0.13, 0.26].forEach((offset, i) => blip(time + offset, 720 + i * 130, 0.07, 0.04));
}

function shuffle(time) {
  [0, 0.045, 0.09, 0.145].forEach((offset, i) => {
    note(300 + i * 90, time + offset, 0.045, { type: 'triangle', gain: 0.032, filter: 1400 });
  });
}

function evolution(time) {
  duckMusic(time, 2.05, 0.035);

  kick(time, 0.16);
  chordPad([57, 64, 69], time, 0.62, 0.018);
  [57, 64, 69, 76].forEach((n, i) => note(midi(n), time + i * 0.075, 0.13, {
    type: 'triangle',
    gain: 0.04 - i * 0.002,
    filter: 1500 + i * 160,
    release: 0.06,
  }));

  [69, 72, 76, 81, 84, 88, 93, 96].forEach((n, i) => note(midi(n), time + 0.48 + i * 0.07, 0.12, {
    type: i % 2 ? 'sine' : 'triangle',
    gain: 0.034 + Math.min(0.012, i * 0.0015),
    filter: 1750 + i * 130,
    release: 0.075,
  }));

  sweep(330, 880, time + 0.82, 0.7, {
    type: 'triangle',
    gain: 0.032,
    filter: 1300,
    filterEnd: 3200,
    release: 0.1,
  });
  noiseSweep(time + 0.9, 0.58, 900, 3400, { filterType: 'bandpass', gain: 0.028, q: 1.4 });

  kick(time + 1.48, 0.2);
  chordPad([69, 76, 81, 88], time + 1.46, 0.78, 0.024);
  [88, 93, 96, 100].forEach((n, i) => note(midi(n), time + 1.52 + i * 0.085, 0.13, {
    type: 'triangle',
    gain: 0.038 - i * 0.002,
    filter: 2400 + i * 180,
    release: 0.08,
  }));
  noise(time + 1.76, 0.2, { filterType: 'highpass', filter: 2600, gain: 0.022, q: 0.5 });
}

function duckMusic(time, hold = 0.85, target = 0.08) {
  if (!musicBus || !ctx) return;
  const current = musicBus.gain.value || 0.42;
  musicBus.gain.cancelScheduledValues(time);
  musicBus.gain.setValueAtTime(current, time);
  musicBus.gain.linearRampToValueAtTime(target, time + 0.18);
  musicBus.gain.setValueAtTime(target, time + hold);
  musicBus.gain.linearRampToValueAtTime(0.42, time + hold + 0.28);
}

function battleTransition(time) {
  duckMusic(time, 0.68, 0.002);

  const alert = [62, 65, 69, 74];
  alert.forEach((n, i) => note(midi(n), time + i * 0.048, 0.045, {
    type: 'triangle',
    gain: 0.034,
    filter: 1900,
    release: 0.024,
  }));

  [0.01, 0.095, 0.18].forEach((offset, i) => noise(time + offset, 0.022, {
    filterType: 'highpass',
    filter: 2200 + i * 260,
    gain: 0.013,
    q: 0.35,
  }));

  sweep(620, 220, time + 0.22, 0.13, {
    type: 'triangle',
    gain: 0.03,
    filter: 1600,
    filterEnd: 760,
    release: 0.02,
  });
  note(midi(43), time + 0.32, 0.08, { type: 'triangle', gain: 0.058, filter: 420, release: 0.022 });
}

function battleStart(time) {
  kick(time, 0.4);
  noise(time + 0.015, 0.07, { filterType: 'highpass', filter: 2100, gain: 0.03, q: 0.55 });
  note(midi(38), time, 0.24, { type: 'triangle', gain: 0.066, filter: 520, release: 0.055 });

  [50, 57, 62, 65].forEach((n, i) => note(midi(n), time + 0.05 + i * 0.036, 0.07, {
    type: 'triangle',
    gain: 0.036 - i * 0.003,
    filter: 1450,
    release: 0.04,
  }));
  snare(time + 0.22, 0.095);
}

function kick(time, gain = 0.32, bus = sfxBus) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const out = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(128, time);
  osc.frequency.exponentialRampToValueAtTime(44, time + 0.13);
  out.gain.setValueAtTime(gain, time);
  out.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
  osc.connect(out);
  out.connect(bus);
  osc.start(time);
  osc.stop(time + 0.18);
}

function snare(time, gain = 0.18, bus = sfxBus) {
  noise(time, 0.13, { filter: 1300, q: 0.8, gain, bus });
  note(180, time, 0.07, { type: 'triangle', gain: gain * 0.32, filter: 900, bus });
}

function hat(time, gain = 0.08) {
  noise(time, 0.045, { filterType: 'highpass', filter: 5200, gain, q: 0.4, bus: musicBus });
}

function tomFill(time) {
  [160, 130, 98].forEach((f, i) => note(f, time + i * 0.075, 0.08, {
    type: 'triangle',
    gain: 0.07,
    filter: 620,
  }));
}

function battleTomRun(time, density = 1) {
  [196, 164, 131, 98].forEach((f, i) => note(f, time + i * 0.052, 0.06, {
    type: 'triangle',
    gain: 0.035 * density,
    filter: 760,
    release: 0.03,
    bus: musicBus,
  }));
}

function typeAttack(data, time) {
  const type = typeof data === 'string' ? data : data?.type;
  const cfg = TYPE_SFX[type] ?? TYPE_SFX.normal;
  const strong = Boolean(data?.crit || data?.stab || data?.mult >= 2);
  const gain = strong ? 1.14 : 1;

  switch (type) {
    case 'electric':
      [0, 0.018, 0.038, 0.064].forEach((o, i) => note(cfg.freq * (1.0 + i * 0.38), time + o, 0.038, {
        type: 'square',
        gain: 0.05 * gain,
        filter: 2800 + i * 620,
        release: 0.018,
      }));
      noiseSweep(time, 0.095, 5200, 2200, { filterType: 'highpass', gain: 0.045 * gain, q: 0.35 });
      return;
    case 'fire':
      noiseSweep(time, 0.2, 420, 1700, { gain: 0.085 * gain, q: 0.7 });
      sweep(120, 260, time + 0.012, 0.16, { type: 'sawtooth', gain: 0.052 * gain, filter: 1500, filterEnd: 2400 });
      return;
    case 'water':
      noiseSweep(time, 0.19, 380, 980, { gain: 0.052 * gain, q: 1.2 });
      [0, 0.043, 0.088].forEach((o, i) => note(cfg.freq * [1, 1.34, 1.68][i], time + o, 0.08, {
        type: 'sine',
        gain: 0.035 * gain,
        filter: 1200,
        release: 0.045,
      }));
      return;
    case 'grass':
      noiseSweep(time, 0.16, 900, 1800, { filterType: 'bandpass', gain: 0.045 * gain, q: 1.8 });
      [0, 7, 12].forEach((semi, i) => note(cfg.freq * Math.pow(2, semi / 12), time + i * 0.035, 0.075, {
        type: 'triangle',
        gain: 0.04 * gain,
        filter: 1600,
        release: 0.035,
      }));
      return;
    case 'ice':
      [0, 7, 12, 19].forEach((semi, i) => note(cfg.freq * Math.pow(2, semi / 12), time + i * 0.026, 0.095, {
        type: 'sine',
        gain: (0.038 - i * 0.004) * gain,
        filter: 3600,
        release: 0.075,
      }));
      noise(time + 0.02, 0.13, { filterType: 'highpass', filter: 4300, gain: 0.032 * gain, q: 0.5 });
      return;
    case 'fighting':
      kick(time, 0.26 * gain);
      sweep(190, 88, time + 0.01, 0.105, { type: 'square', gain: 0.07 * gain, filter: 700, release: 0.025 });
      noise(time + 0.025, 0.075, { filter: 900, gain: 0.06 * gain });
      return;
    case 'poison':
      [0, 0.045, 0.09].forEach((o, i) => sweep(cfg.freq * (1 + i * 0.16), cfg.freq * (0.72 + i * 0.12), time + o, 0.09, {
        type: 'sawtooth',
        gain: 0.035 * gain,
        filter: 820,
        q: 1.8,
      }));
      noise(time, 0.18, { filter: 640, gain: 0.045 * gain, q: 1.5 });
      return;
    case 'ground':
      kick(time, 0.26 * gain);
      sweep(82, 46, time, 0.22, { type: 'triangle', gain: 0.082 * gain, filter: 360, release: 0.055 });
      noise(time + 0.035, 0.13, { filter: 280, gain: 0.075 * gain, q: 0.55 });
      return;
    case 'flying':
      noiseSweep(time, 0.22, 780, 4200, { filterType: 'highpass', gain: 0.055 * gain, q: 0.42 });
      sweep(420, 860, time + 0.025, 0.15, { type: 'triangle', gain: 0.038 * gain, filter: 2100, filterEnd: 3400 });
      return;
    case 'psychic':
      [0, 6, 13].forEach((semi, i) => note(cfg.freq * Math.pow(2, semi / 12), time + i * 0.045, 0.18, {
        type: 'sine',
        gain: 0.034 * gain,
        filter: 2800,
        detune: 8,
        release: 0.09,
      }));
      noise(time + 0.03, 0.18, { filter: 2400, gain: 0.022 * gain, q: 4 });
      return;
    case 'bug':
      [0, 0.028, 0.055, 0.095].forEach((o, i) => note(cfg.freq * (i % 2 ? 1.22 : 0.94), time + o, 0.045, {
        type: 'square',
        gain: 0.038 * gain,
        filter: 1900 + i * 220,
        release: 0.022,
      }));
      noise(time, 0.11, { filter: 1600, gain: 0.028 * gain, q: 2.2 });
      return;
    case 'rock':
      kick(time, 0.24 * gain);
      [0, 0.035, 0.078].forEach((o, i) => note([128, 103, 82][i], time + o, 0.065, {
        type: 'triangle',
        gain: 0.058 * gain,
        filter: 560,
        release: 0.028,
      }));
      noise(time + 0.02, 0.16, { filter: 520, gain: 0.075 * gain, q: 0.7 });
      return;
    case 'ghost':
      sweep(280, 150, time, 0.22, { type: 'sine', gain: 0.048 * gain, filter: 760, filterEnd: 520, detune: -9, release: 0.08 });
      sweep(190, 360, time + 0.055, 0.16, { type: 'sine', gain: 0.025 * gain, filter: 900, detune: 11, release: 0.07 });
      noise(time, 0.2, { filter: 620, gain: 0.025 * gain, q: 3 });
      return;
    case 'dragon':
      sweep(108, 180, time, 0.2, { type: 'sawtooth', gain: 0.08 * gain, filter: 980, filterEnd: 1700, release: 0.055 });
      note(72, time, 0.18, { type: 'square', gain: 0.045 * gain, filter: 420, release: 0.05 });
      noise(time + 0.025, 0.17, { filter: 1120, gain: 0.055 * gain, q: 0.8 });
      return;
    case 'dark':
      sweep(230, 120, time, 0.16, { type: 'sawtooth', gain: 0.066 * gain, filter: 620, filterEnd: 460, release: 0.045 });
      note(116, time + 0.045, 0.11, { type: 'square', gain: 0.045 * gain, filter: 480, release: 0.035 });
      noise(time, 0.14, { filter: 460, gain: 0.04 * gain, q: 1.2 });
      return;
    case 'steel':
      [0, 6, 11].forEach((semi, i) => note(cfg.freq * Math.pow(2, semi / 12), time + i * 0.014, 0.12, {
        type: 'triangle',
        gain: 0.052 * gain,
        filter: 4200,
        release: 0.09,
      }));
      noise(time + 0.015, 0.09, { filterType: 'highpass', filter: 3600, gain: 0.045 * gain, q: 0.6 });
      return;
    case 'fairy':
      [0, 4, 7, 14].forEach((semi, i) => note(cfg.freq * Math.pow(2, semi / 12), time + i * 0.034, 0.085, {
        type: 'sine',
        gain: 0.042 * gain,
        filter: 4200,
        release: 0.065,
      }));
      noise(time + 0.06, 0.14, { filterType: 'highpass', filter: 4800, gain: 0.028 * gain, q: 0.55 });
      return;
    default:
      noiseSweep(time, 0.11, 1100, 2400, { filterType: 'highpass', gain: 0.032 * gain, q: 0.5 });
      sweep(cfg.freq * 0.8, cfg.freq * 1.18, time, 0.12, {
        type: cfg.wave,
        gain: 0.058 * gain,
        filter: cfg.filter,
        filterEnd: cfg.filter * 1.35,
        release: 0.04,
      });
  }
}

function impact(data, time) {
  const type = typeof data === 'string' ? data : data?.type;
  const mult = typeof data === 'object' ? data.mult ?? 1 : 1;
  const cfg = TYPE_SFX[type] ?? TYPE_SFX.normal;
  const big = mult >= 2 || data?.crit;
  const weak = mult > 0 && mult < 1;
  const immune = mult === 0;
  const gain = immune ? 0.42 : weak ? 0.68 : big ? 1.28 : 1;

  if (immune) {
    noise(time, 0.09, { filterType: 'highpass', filter: 3200, gain: 0.028 });
    note(980, time, 0.055, { type: 'triangle', gain: 0.032, filter: 2600, release: 0.032 });
    note(620, time + 0.04, 0.07, { type: 'sine', gain: 0.02, filter: 1400, release: 0.045 });
    return;
  }

  kick(time, big ? 0.28 : 0.18);
  noise(time, big ? 0.2 : 0.13, {
    filter: weak ? 820 : cfg.filter,
    gain: (big ? 0.12 : 0.07) * gain,
    q: weak ? 0.7 : 1,
  });
  note(big ? cfg.freq * 1.5 : cfg.freq * 0.72, time, big ? 0.14 : 0.09, {
    type: big ? 'square' : 'triangle',
    gain: (big ? 0.075 : 0.046) * gain,
    filter: big ? 2400 : 1200,
    release: big ? 0.052 : 0.036,
  });

  if (big) {
    note(cfg.freq * 2.02, time + 0.022, 0.075, {
      type: 'square',
      gain: 0.045,
      filter: 3200,
      release: 0.03,
    });
    noise(time + 0.025, 0.11, { filterType: 'highpass', filter: 4300, gain: 0.036, q: 0.55 });
  }

  switch (type) {
    case 'electric':
      [0.018, 0.045, 0.072].forEach((o, i) => note(1200 + i * 420, time + o, 0.035, {
        type: 'square',
        gain: 0.032 * gain,
        filter: 4200,
        release: 0.016,
      }));
      break;
    case 'fire':
      noiseSweep(time + 0.02, 0.14, 900, 2400, { gain: 0.05 * gain, q: 0.8 });
      break;
    case 'water':
      noiseSweep(time + 0.012, 0.17, 520, 1250, { gain: 0.055 * gain, q: 1.1 });
      break;
    case 'ice':
      [0, 9, 16].forEach((semi, i) => note(820 * Math.pow(2, semi / 12), time + i * 0.025, 0.09, {
        type: 'sine',
        gain: 0.028 * gain,
        filter: 3800,
        release: 0.08,
      }));
      break;
    case 'steel':
      [720, 1080, 1480].forEach((f, i) => note(f, time + i * 0.013, 0.12, {
        type: 'triangle',
        gain: 0.04 * gain,
        filter: 4400,
        release: 0.1,
      }));
      break;
    case 'rock':
    case 'ground':
      sweep(74, 42, time, 0.18, { type: 'triangle', gain: 0.052 * gain, filter: 320, release: 0.07 });
      noise(time + 0.035, 0.16, { filter: 380, gain: 0.058 * gain, q: 0.55 });
      break;
    case 'psychic':
    case 'ghost':
      [0, 6, 12].forEach((semi, i) => note(cfg.freq * Math.pow(2, semi / 12), time + i * 0.03, 0.16, {
        type: 'sine',
        gain: 0.025 * gain,
        filter: 2600,
        detune: 7,
        release: 0.08,
      }));
      break;
    case 'fairy':
      sparkle(time + 0.015, 1120);
      break;
    default:
      break;
  }
}

function heal(time) {
  arpeggio(time, [69, 74, 81], 0.06, 0.052);
  note(midi(86), time + 0.18, 0.18, { type: 'sine', gain: 0.035, filter: 3600 });
}

function faint(time) {
  [50, 45, 38].forEach((n, i) => note(midi(n), time + i * 0.09, 0.12, {
    type: 'sawtooth',
    gain: 0.055,
    filter: 620,
  }));
}

function dodge(time) {
  noise(time, 0.18, { filterType: 'highpass', filter: 1900, gain: 0.055 });
  note(920, time + 0.02, 0.07, { type: 'triangle', gain: 0.035, filter: 2600 });
}

function winStinger(time) {
  kick(time, 0.24);
  chordPad([57, 64, 69, 76], time, 0.55, 0.026);
  [69, 72, 76, 81, 88].forEach((n, i) => note(midi(n), time + 0.05 + i * 0.065, 0.11, {
    type: 'triangle',
    gain: 0.052 - i * 0.003,
    filter: 1850 + i * 160,
    release: 0.055,
  }));
  noise(time + 0.25, 0.12, { filterType: 'highpass', filter: 2300, gain: 0.02 });
}

function victoryStinger(time) {
  winStinger(time);
  kick(time + 0.34, 0.18);
  [88, 91, 93, 96].forEach((n, i) => note(midi(n), time + 0.36 + i * 0.07, 0.12, {
    type: 'triangle',
    gain: 0.042 - i * 0.002,
    filter: 2200 + i * 150,
    release: 0.06,
  }));
  chordPad([69, 76, 81, 88], time + 0.58, 0.85, 0.02);
}

function lossStinger(time) {
  duckMusic(time, 0.48, 0.16);
  kick(time, 0.16);
  [57, 55, 52, 50, 45].forEach((n, i) => note(midi(n), time + i * 0.12, 0.18, {
    type: 'triangle',
    gain: 0.05 - i * 0.004,
    filter: 620 - i * 35,
    release: 0.09,
  }));
  chordPad([45, 52, 57], time + 0.34, 0.9, 0.017);
  noise(time + 0.12, 0.22, { filter: 520, gain: 0.026, q: 0.6 });
}

function drawStinger(time) {
  [57, 60, 64, 60, 57].forEach((n, i) => note(midi(n), time + i * 0.075, 0.11, {
    type: 'triangle',
    gain: 0.038,
    filter: 1250,
    release: 0.06,
  }));
  chordPad([57, 64, 69], time + 0.24, 0.46, 0.014);
}

function createAudioButton() {
  if (audioButton || !document.body) return;
  audioButton = document.createElement('button');
  audioButton.className = 'audio-toggle';
  audioButton.type = 'button';
  audioButton.addEventListener('click', (event) => {
    event.stopPropagation();
    ensureAudio();
    toggleMute();
  });
  document.body.appendChild(audioButton);
  updateAudioButton();
}

function updateAudioButton() {
  if (!audioButton) return;
  audioButton.textContent = muted ? 'AUDIO OFF' : started ? 'AUDIO ON' : 'AUDIO';
  audioButton.classList.toggle('is-muted', muted);
  audioButton.title = muted ? 'Activar musica y efectos' : 'Silenciar musica y efectos';
  audioButton.setAttribute('aria-label', audioButton.title);
}

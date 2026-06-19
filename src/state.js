// Game state — single source of truth, simple pub/sub for view updates.
// All mutations should go through the helper functions exposed below so
// the UI layer can subscribe to a coherent stream of changes.

import { ONLINE_TRAINERS, SPECIES, evolutionRequirement, isEvolutionAncestor, shopPool, SHOP_COST, starterPacksForGeneration } from './data/pokemon.js';
import { ITEMS, ITEMS_BY_ID } from './data/items.js';
import { TMS, TMS_BY_ID, tmMove } from './data/tms.js';
import { MAX_ROUND, trainersForGeneration } from './data/trainers.js';
import { effectiveness } from './data/types.js';
import { badgeChoicesForRound, BADGES_BY_ID } from './data/badges.js';
import { adjustRankedDamage, adjustRankedIncome } from './data/ranked.js';
import { createRng } from './game/rng.js';

const STARTING_GOLD = 5;
const STARTING_HP = 16;
const LEAGUE_WIN_HEAL = 2;
const LEAGUE_LOSS_DAMAGE_CAP = 3;
const LEAGUE_COMEBACK_BONUS = 3;
const SHOP_SLOTS = 5;
const BENCH_SLOTS = 5;
const RESERVE_SLOTS = 4;
const REROLL_COST = 1;
const COUNTER_SCOUT_COST = 2;
const SELL_REFUND = 1;
const ITEM_COST = 2;
const TM_COST = 2;
const ITEM_SHOP_CHANCE = 0.18; // each shop slot has this chance of being an item
const TM_SHOP_CHANCE = 0.16;
const RIVAL_MAX_ROUNDS = 5;
const ONLINE_MAX_PLAYERS = 5;
const SELECTED_TRAINER_STORAGE_KEY = 'coliseo.league.selectedTrainer';
const CHAMPIONS_STORAGE_KEY = 'coliseo.league.champions';
const CHEAT_UNLOCKED_GENERATIONS_STORAGE_KEY = 'coliseo.league.cheatUnlockedGenerations';
const LEAGUE_GENERATIONS = ONLINE_TRAINERS.map((trainer) => trainer.generation);

let runRng = createRng('coliseo-boot');
let onlinePollTimer = null;
let onlinePollInFlight = false;

export const STARTER_PACKS = starterPacksForGeneration(1);

let _id = 0;
const uid = () => `inst_${++_id}`;

const subs = new Set();

function storageGet(key) {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key, value) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // localStorage can be unavailable in private/restricted contexts.
  }
}

function trainerById(trainerId) {
  return ONLINE_TRAINERS.find((trainer) => trainer.id === trainerId) ?? ONLINE_TRAINERS[0];
}

function loadSelectedTrainerId() {
  const stored = storageGet(SELECTED_TRAINER_STORAGE_KEY);
  return trainerById(stored).id;
}

function loadChampionTrainerIds() {
  try {
    const raw = JSON.parse(storageGet(CHAMPIONS_STORAGE_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((id) => ONLINE_TRAINERS.some((trainer) => trainer.id === id));
  } catch {
    return [];
  }
}

function sanitizeGenerationList(generations) {
  const allowed = new Set(LEAGUE_GENERATIONS);
  return [...new Set((Array.isArray(generations) ? generations : [generations])
    .map((generation) => Number(generation))
    .filter((generation) => allowed.has(generation)))]
    .sort((a, b) => a - b);
}

function loadCheatUnlockedGenerations() {
  try {
    return sanitizeGenerationList(JSON.parse(storageGet(CHEAT_UNLOCKED_GENERATIONS_STORAGE_KEY) || '[]'));
  } catch {
    return [];
  }
}

/** @typedef {{
 *   phase: 'title' | 'starter' | 'shop' | 'battle' | 'result' | 'gameover' | 'victory' | 'rivalHandoff' | 'rivalGameover',
 *   mode: 'league' | 'rival',
 *   round: number,
 *   gold: number,
 *   hp: number,
 *   bench: (Instance|null)[],
 *   reserve: (Instance|null)[],
 *   shop: (ShopSlot|null)[],
 *   shopLocked: boolean,
 *   selectedItemShopIdx: number | null,
 *   selectedTmShopIdx: number | null,
 *   selectedHeldItem: { zone: 'bench' | 'reserve', idx: number } | null,
 *   streak: number,
 *   seed: string,
 *   battleNonce: number,
 *   badges: string[],
 *   pendingBadgeChoices: any[],
 *   lastBattle: any | null,
 *   losses: number,
 *   lossStreak: number,
 * }} GameState */

/** @typedef {{ kind: 'pokemon', id: string, speciesId: string }} ShopPokemon */
/** @typedef {{ kind: 'item', id: string, itemId: string }} ShopItem */
/** @typedef {{ kind: 'tm', id: string, tmId: string }} ShopTm */
/** @typedef {ShopPokemon | ShopItem | ShopTm} ShopSlot */

/** @typedef {{
 *   id: string, speciesId: string, item: string | null, evoProgress?: number, move?: any | null
 * }} Instance */

/** @type {GameState} */
export const state = {
  phase: 'title',
  mode: 'league',
  round: 1,
  gold: STARTING_GOLD,
  hp: STARTING_HP,
  bench: Array(BENCH_SLOTS).fill(null),
  reserve: Array(RESERVE_SLOTS).fill(null),
  shop: Array(SHOP_SLOTS).fill(null),
  shopLocked: false,
  selectedItemShopIdx: null,
  selectedTmShopIdx: null,
  selectedHeldItem: null,
  streak: 0,
  seed: 'coliseo-boot',
  battleNonce: 0,
  badges: [],
  pendingBadgeChoices: [],
  lastBattle: null,
  results: [], // 'win' | 'lose' | 'draw' per past round, indexed by round-1
  losses: 0,
  lossStreak: 0,
  rival: null,
  selectedTrainerId: loadSelectedTrainerId(),
  playerTrainer: trainerById(loadSelectedTrainerId()),
  completedTrainerIds: loadChampionTrainerIds(),
  cheatUnlockedGenerations: loadCheatUnlockedGenerations(),
};

if (!isLeagueTrainerUnlocked(state.selectedTrainerId)) {
  const trainer = firstUnlockedLeagueTrainer();
  state.selectedTrainerId = trainer.id;
  state.playerTrainer = trainer;
  storageSet(SELECTED_TRAINER_STORAGE_KEY, trainer.id);
}

export const GAME_LIMITS = { SHOP_SLOTS, BENCH_SLOTS, RESERVE_SLOTS, STARTING_HP, MAX_ROUND, RIVAL_MAX_ROUNDS, ONLINE_MAX_PLAYERS };

export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
function emit() {
  syncActiveRivalPlayerFromState();
  for (const fn of subs) fn(state);
}

// ── Helpers ─────────────────────────────────────────────────────────────

export function getSpecies(id) { return SPECIES[id]; }

export function speciesOf(inst) { return inst ? SPECIES[inst.speciesId] : null; }

function random() { return runRng.float(); }

function pickRandom(arr) { return runRng.pick(arr); }

function findEmpty(arr) { return arr.findIndex((s) => s == null); }

function cloneInstance(inst) {
  return inst ? {
    id: inst.id,
    speciesId: inst.speciesId,
    item: inst.item ?? null,
    evoProgress: inst.evoProgress ?? 0,
    move: inst.move ? { ...inst.move } : null,
  } : null;
}

function cloneSlots(slots, size = slots.length) {
  const source = Array.isArray(slots) ? slots : [];
  return Array.from({ length: size }, (_, i) => cloneInstance(source[i] ?? null));
}

function cloneShopSlot(slot) {
  return slot ? { ...slot } : null;
}

function cloneShop(shop) {
  return Array.from({ length: SHOP_SLOTS }, (_, i) => cloneShopSlot(shop?.[i] ?? null));
}

function currentShopGeneration() {
  if (state.mode !== 'rival') return currentLeagueGeneration();
  return currentRivalPlayer()?.generation ?? 1;
}

function createShopForRound(round, previousShop = [], locked = false) {
  const pool = shopPool(round, currentShopGeneration(), {
    trainer: currentTrainer(),
    bench: state.bench,
    reserve: state.reserve,
  });
  return Array.from({ length: SHOP_SLOTS }, (_, i) => {
    if (locked && previousShop?.[i]) return cloneShopSlot(previousShop[i]);
    const roll = random();
    if (roll < ITEM_SHOP_CHANCE) {
      return { kind: 'item', id: uid(), itemId: pickRandom(ITEMS).id };
    }
    if (roll < ITEM_SHOP_CHANCE + TM_SHOP_CHANCE) {
      return { kind: 'tm', id: uid(), tmId: pickRandom(TMS).id };
    }
    return { kind: 'pokemon', id: uid(), speciesId: pickRandom(pool) };
  });
}

function createRivalPlayer(id, name, sprite) {
  return {
    id,
    name,
    sprite,
    hp: STARTING_HP,
    gold: STARTING_GOLD,
    bench: Array(BENCH_SLOTS).fill(null),
    reserve: Array(RESERVE_SLOTS).fill(null),
    shop: Array(SHOP_SLOTS).fill(null),
    shopLocked: false,
    streak: 0,
    losses: 0,
    results: [],
    ready: false,
    starterChosen: false,
  };
}

function createOnlinePlaceholder(index) {
  const trainer = ONLINE_TRAINERS[index] ?? ONLINE_TRAINERS[0];
  return {
    id: `p${index + 1}`,
    name: trainer?.name ?? `J${index + 1}`,
    trainerId: trainer?.id ?? 'red',
    generation: trainer?.generation ?? 1,
    region: trainer?.region ?? 'Kanto',
    sprite: trainer?.sprite ?? 'red',
    connected: false,
    hp: STARTING_HP,
    gold: STARTING_GOLD,
    bench: Array(BENCH_SLOTS).fill(null),
    reserve: Array(RESERVE_SLOTS).fill(null),
    shop: Array(SHOP_SLOTS).fill(null),
    shopLocked: false,
    streak: 0,
    losses: 0,
    results: [],
    ready: false,
    starterChosen: false,
    battleSeen: false,
    nextReady: false,
  };
}

function resetCurrentRunFields() {
  state.round = 1;
  state.gold = STARTING_GOLD;
  state.hp = STARTING_HP;
  state.bench = Array(BENCH_SLOTS).fill(null);
  state.reserve = Array(RESERVE_SLOTS).fill(null);
  state.shop = Array(SHOP_SLOTS).fill(null);
  state.shopLocked = false;
  state.selectedItemShopIdx = null;
  state.selectedTmShopIdx = null;
  state.selectedHeldItem = null;
  state.streak = 0;
  state.battleNonce = 0;
  state.badges = [];
  state.pendingBadgeChoices = [];
  state.lastBattle = null;
  state.results = [];
  state.losses = 0;
  state.lossStreak = 0;
}

function syncActiveRivalPlayerFromState(force = false) {
  const rival = state.rival;
  if (state.mode !== 'rival' || !rival) return;
  if (rival.transport === 'online') return;
  if (rival.loadedPlayer !== rival.activePlayer) return;
  if (!force && state.phase !== 'shop') return;
  const player = rival.players[rival.activePlayer];
  if (!player) return;

  player.hp = state.hp;
  player.gold = state.gold;
  player.bench = cloneSlots(state.bench, BENCH_SLOTS);
  player.reserve = cloneSlots(state.reserve, RESERVE_SLOTS);
  player.shop = cloneShop(state.shop);
  player.shopLocked = state.shopLocked;
  player.streak = state.streak;
  player.losses = state.losses;
  player.results = [...state.results];
}

function loadRivalPlayer(idx) {
  const rival = state.rival;
  const player = rival?.players[idx];
  if (!rival || !player) return false;
  state.round = rival.round;
  state.gold = player.gold;
  state.hp = player.hp;
  state.bench = cloneSlots(player.bench, BENCH_SLOTS);
  state.reserve = cloneSlots(player.reserve, RESERVE_SLOTS);
  state.shop = cloneShop(player.shop);
  state.shopLocked = player.shopLocked;
  state.selectedItemShopIdx = null;
  state.selectedTmShopIdx = null;
  state.selectedHeldItem = null;
  state.streak = player.streak;
  state.badges = [];
  state.pendingBadgeChoices = [];
  state.results = [...player.results];
  state.losses = player.losses;
  state.lossStreak = 0;
  state.lastBattle = rival.transport === 'online'
    ? onlineDuelForPlayer(idx)?.battle ?? rival.lastDuel?.battle ?? null
    : rival.lastDuel?.battle ?? null;
  rival.activePlayer = idx;
  rival.loadedPlayer = idx;
  return true;
}

function normalizeOnlinePlayer(player, idx) {
  if (!player) return createOnlinePlaceholder(idx);
  return {
    ...createOnlinePlaceholder(idx),
    ...player,
    id: `p${idx + 1}`,
    bench: cloneSlots(player.bench, BENCH_SLOTS),
    reserve: cloneSlots(player.reserve, RESERVE_SLOTS),
    shop: cloneShop(player.shop),
  };
}

function syncOnlineRoom(room, meta = {}) {
  if (!room) return;
  const previous = state.rival;
  const playerIndex = meta.playerIndex ?? previous?.online?.playerIndex ?? 0;
  const tokenValue = meta.token ?? previous?.online?.token ?? null;
  const playerCount = Math.max(ONLINE_MAX_PLAYERS, room.maxPlayers ?? 0, room.players?.length ?? 0);
  const players = Array.from({ length: playerCount }, (_, idx) =>
    normalizeOnlinePlayer(room.players?.[idx], idx));

  state.mode = 'rival';
  state.round = room.round ?? 1;
  state.rival = {
    ...(previous || {}),
    transport: 'online',
    status: room.status,
    round: room.round ?? 1,
    maxRounds: room.maxRounds ?? RIVAL_MAX_ROUNDS,
    maxPlayers: room.maxPlayers ?? ONLINE_MAX_PLAYERS,
    activePlayer: playerIndex,
    loadedPlayer: previous?.loadedPlayer ?? null,
    battleNonce: room.lastDuel?.round ?? previous?.battleNonce ?? 0,
    lastDuel: room.lastDuel ?? previous?.lastDuel ?? null,
    matchWinnerIndex: room.matchWinnerIndex,
    players,
    online: {
      code: room.code,
      token: tokenValue,
      playerIndex,
    },
  };

  if (state.phase !== 'shop') {
    const me = players[playerIndex];
    state.hp = me.hp;
    state.gold = me.gold;
    state.bench = cloneSlots(me.bench, BENCH_SLOTS);
    state.reserve = cloneSlots(me.reserve, RESERVE_SLOTS);
    state.shop = cloneShop(me.shop);
    state.shopLocked = me.shopLocked;
    state.streak = me.streak;
    state.results = [...me.results];
    state.losses = me.losses;
    state.lossStreak = 0;
  }
}

function onlineSnapshot() {
  return {
    gold: state.gold,
    bench: cloneSlots(state.bench, BENCH_SLOTS),
    reserve: cloneSlots(state.reserve, RESERVE_SLOTS),
    shop: cloneShop(state.shop),
    shopLocked: state.shopLocked,
  };
}

function resetForRivalStarter() {
  resetCurrentRunFields();
  state.round = state.rival?.round ?? 1;
  state.phase = 'starter';
  if (state.rival) state.rival.loadedPlayer = null;
}

function rosterArrays() {
  return [
    { zone: 'bench', arr: state.bench },
    { zone: 'reserve', arr: state.reserve },
  ];
}

function getRosterSlot(zone, idx) {
  const arr = zone === 'reserve' ? state.reserve : state.bench;
  return arr?.[idx] ?? null;
}

function setRosterSlot(zone, idx, value) {
  const arr = zone === 'reserve' ? state.reserve : state.bench;
  if (!arr || idx < 0 || idx >= arr.length) return false;
  arr[idx] = value;
  return true;
}

function findEvolutionCandidateLocation(speciesId) {
  for (const { zone, arr } of rosterArrays()) {
    const idx = arr.findIndex((b) =>
      b && b.speciesId === speciesId && SPECIES[b.speciesId]?.evolvesTo
    );
    if (idx !== -1) return { zone, idx };
  }

  for (const { zone, arr } of rosterArrays()) {
    const idx = arr.findIndex((b) =>
      b &&
      b.speciesId !== speciesId &&
      SPECIES[b.speciesId]?.evolvesTo &&
      isEvolutionAncestor(speciesId, b.speciesId)
    );
    if (idx !== -1) return { zone, idx };
  }
  return null;
}

export function previewEvolutionForShop(speciesId) {
  const loc = findEvolutionCandidateLocation(speciesId);
  if (!loc) return null;
  const inst = getRosterSlot(loc.zone, loc.idx);
  const fromSpeciesId = inst.speciesId;
  const toSpeciesId = SPECIES[fromSpeciesId]?.evolvesTo;
  if (!toSpeciesId) return null;
  const required = evolutionRequirement(fromSpeciesId);
  const current = inst.evoProgress ?? 0;
  const after = Math.min(required, current + 1);
  return {
    benchIdx: loc.idx,
    zone: loc.zone,
    fromSpeciesId,
    toSpeciesId,
    current,
    after,
    required,
    remainingAfter: Math.max(0, required - after),
    willEvolve: after >= required,
  };
}

// ── Lifecycle ──────────────────────────────────────────────────────────

function isGenerationCompleted(generation) {
  return state.completedTrainerIds.some((trainerId) => trainerById(trainerId).generation === generation);
}

function currentLeagueGeneration() {
  return state.playerTrainer?.generation ?? trainerById(state.selectedTrainerId)?.generation ?? 1;
}

export function currentLeagueTrainers() {
  return trainersForGeneration(currentLeagueGeneration());
}

export function currentLeagueMaxRound() {
  return currentLeagueTrainers().length;
}

export function unlockedLeagueGenerations() {
  return LEAGUE_GENERATIONS.filter((generation) => isLeagueGenerationUnlocked(generation));
}

export function isLeagueGenerationUnlocked(generation) {
  const targetGeneration = Number(generation) || 1;
  if (targetGeneration <= 1) return true;
  if (state.cheatUnlockedGenerations.includes(targetGeneration)) return true;
  for (let previous = 1; previous < targetGeneration; previous += 1) {
    if (!isGenerationCompleted(previous)) return false;
  }
  return true;
}

export function isLeagueTrainerUnlocked(trainerId) {
  const trainer = trainerById(trainerId);
  return isLeagueGenerationUnlocked(trainer.generation);
}

export function firstUnlockedLeagueTrainer() {
  return ONLINE_TRAINERS.find((trainer) => isLeagueTrainerUnlocked(trainer.id)) ?? ONLINE_TRAINERS[0];
}

export function selectLeagueTrainer(trainerId, { silent = false } = {}) {
  const trainer = trainerById(trainerId);
  if (!isLeagueTrainerUnlocked(trainer.id)) return false;
  state.selectedTrainerId = trainer.id;
  state.playerTrainer = trainer;
  storageSet(SELECTED_TRAINER_STORAGE_KEY, trainer.id);
  if (!silent) emit();
  return trainer;
}

export function isTrainerCompleted(trainerId) {
  return state.completedTrainerIds.includes(trainerId);
}

function markSelectedTrainerCompleted() {
  const trainerId = state.playerTrainer?.id ?? state.selectedTrainerId;
  if (!trainerId || state.completedTrainerIds.includes(trainerId)) return;
  state.completedTrainerIds = [...state.completedTrainerIds, trainerId];
  storageSet(CHAMPIONS_STORAGE_KEY, JSON.stringify(state.completedTrainerIds));
}

export function unlockLeagueGenerationCheat(generation) {
  const unlocked = sanitizeGenerationList([...state.cheatUnlockedGenerations, generation]);
  state.cheatUnlockedGenerations = unlocked;
  storageSet(CHEAT_UNLOCKED_GENERATIONS_STORAGE_KEY, JSON.stringify(unlocked));
  emit();
  return { unlockedGenerations: unlockedLeagueGenerations() };
}

export function unlockAllLeagueGenerationsCheat() {
  state.cheatUnlockedGenerations = [...LEAGUE_GENERATIONS];
  storageSet(CHEAT_UNLOCKED_GENERATIONS_STORAGE_KEY, JSON.stringify(state.cheatUnlockedGenerations));
  emit();
  return { unlockedGenerations: unlockedLeagueGenerations() };
}

export function clearLeagueGenerationCheat() {
  state.cheatUnlockedGenerations = [];
  storageSet(CHEAT_UNLOCKED_GENERATIONS_STORAGE_KEY, JSON.stringify([]));
  if (!isLeagueTrainerUnlocked(state.selectedTrainerId)) {
    const trainer = firstUnlockedLeagueTrainer();
    state.selectedTrainerId = trainer.id;
    state.playerTrainer = trainer;
    storageSet(SELECTED_TRAINER_STORAGE_KEY, trainer.id);
  }
  emit();
  return { unlockedGenerations: unlockedLeagueGenerations() };
}

export function startNewGame({ trainerId = state.selectedTrainerId } = {}) {
  const seed = `run-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  runRng = createRng(seed);
  const trainer = selectLeagueTrainer(trainerId, { silent: true }) || selectLeagueTrainer(firstUnlockedLeagueTrainer().id, { silent: true });
  state.mode = 'league';
  state.rival = null;
  state.phase = 'starter';
  state.playerTrainer = trainer;
  state.seed = seed;
  resetCurrentRunFields();
  state.phase = 'starter';
  emit();
}

export function startRivalLink({ maxRounds = RIVAL_MAX_ROUNDS } = {}) {
  stopOnlinePolling();
  const seed = `rival-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  runRng = createRng(seed);
  state.mode = 'rival';
  state.seed = seed;
  resetCurrentRunFields();
  state.rival = {
    transport: 'local',
    status: 'starter',
    round: 1,
    maxRounds,
    activePlayer: 0,
    loadedPlayer: null,
    battleNonce: 0,
    lastDuel: null,
    matchWinnerIndex: null,
    players: [
      createRivalPlayer('p1', 'Rojo', 'red'),
      createRivalPlayer('p2', 'Azul', 'blue'),
    ],
  };
  state.phase = 'rivalHandoff';
  emit();
}

export function openOnlineLobby() {
  stopOnlinePolling();
  state.mode = 'online';
  state.rival = null;
  state.phase = 'onlineLobby';
  emit();
}

export async function createOnlineRoom({ name = 'Rojo', trainerId = 'red', serverUrl } = {}) {
  const api = await import('./net/online.js');
  if (serverUrl) api.setOnlineServerUrl(serverUrl);
  const data = await api.createRoom({ name, trainerId });
  syncOnlineRoom(data.room, { playerIndex: data.playerIndex, token: data.token });
  state.phase = 'rivalHandoff';
  startOnlinePolling();
  emit();
  return data;
}

export async function joinOnlineRoom({ code, name = 'Azul', trainerId = 'ethan', serverUrl } = {}) {
  const api = await import('./net/online.js');
  if (serverUrl) api.setOnlineServerUrl(serverUrl);
  const data = await api.joinRoom({ code, name, trainerId });
  syncOnlineRoom(data.room, { playerIndex: data.playerIndex, token: data.token });
  state.phase = 'rivalHandoff';
  startOnlinePolling();
  emit();
  return data;
}

export async function startOnlineRoom() {
  const rival = state.rival;
  if (!rival?.online) return false;
  try {
    const api = await import('./net/online.js');
    const data = await api.startRoom({ code: rival.online.code, token: rival.online.token });
    syncOnlineRoom(data.room, { playerIndex: rival.online.playerIndex, token: rival.online.token });
    applyOnlinePhaseFromRoom();
    emit();
    return true;
  } catch (error) {
    state.lastBattle = { onlineError: error.message };
    emit();
    return false;
  }
}

function stopOnlinePolling() {
  if (onlinePollTimer) {
    clearInterval(onlinePollTimer);
    onlinePollTimer = null;
  }
  onlinePollInFlight = false;
}

function startOnlinePolling() {
  stopOnlinePolling();
  onlinePollTimer = setInterval(async () => {
    const rival = state.rival;
    if (!rival?.online?.code || !rival.online.token) return;
    if (onlinePollInFlight) return;
    onlinePollInFlight = true;
    const { code, token, playerIndex } = rival.online;
    try {
      const api = await import('./net/online.js');
      const data = await api.getRoom({ code, token });
      const current = state.rival;
      if (current?.online?.code !== code || current.online.token !== token) return;
      syncOnlineRoom(data.room, { playerIndex: data.playerIndex ?? playerIndex, token });
      applyOnlinePhaseFromRoom();
      emit();
    } catch (error) {
      const current = state.rival;
      if (current?.online?.code === code && current.online.token === token) {
        state.lastBattle = { onlineError: error.message };
        emit();
      }
    } finally {
      onlinePollInFlight = false;
    }
  }, 1200);
}

function applyOnlinePhaseFromRoom() {
  const rival = state.rival;
  if (!rival || rival.transport !== 'online') return;
  const me = rival.players[rival.online.playerIndex];
  const connectedCount = connectedRivalPlayers(rival).length;

  if (rival.status === 'waiting' || connectedCount < 2) {
    if (state.phase !== 'onlineLobby') state.phase = 'rivalHandoff';
    return;
  }
  if (rival.status === 'starter') {
    if (!me.starterChosen && state.phase !== 'starter') state.phase = 'rivalHandoff';
    else if (me.starterChosen && state.phase !== 'starter') state.phase = 'rivalHandoff';
    return;
  }
  if (rival.status === 'prep') {
    if (state.phase !== 'shop') state.phase = 'rivalHandoff';
    return;
  }
  if (rival.status === 'battle') {
    if (onlineByeForPlayer(rival.online.playerIndex) || !onlineDuelForPlayer(rival.online.playerIndex)) {
      if (state.phase !== 'onlineResult') state.phase = 'onlineResult';
      return;
    }
    if (state.phase !== 'battle' && state.phase !== 'result') state.phase = 'battle';
    return;
  }
  if (rival.status === 'result') {
    if (state.phase !== 'battle') state.phase = 'onlineResult';
    return;
  }
  if (rival.status === 'finished') {
    state.phase = 'rivalGameover';
  }
}

export function chooseStarterPack(packId) {
  if (state.mode === 'rival') return chooseRivalStarterPack(packId);

  const packs = currentStarterPacks();
  const pack = packs.find((p) => p.id === packId) ?? packs[0];
  state.bench = Array(BENCH_SLOTS).fill(null);
  state.reserve = Array(RESERVE_SLOTS).fill(null);
  pack.pokemon.forEach((speciesId, idx) => {
    state.bench[idx] = { id: uid(), speciesId, item: null, evoProgress: 0, move: null };
  });
  state.phase = 'shop';
  rollShop({ free: true });
  emit();
}

export function returnToTitle() {
  stopOnlinePolling();
  state.mode = 'league';
  state.rival = null;
  state.phase = 'title';
  emit();
}

function chooseRivalStarterPack(packId) {
  const rival = state.rival;
  if (!rival) return false;
  if (rival.transport === 'online') {
    chooseOnlineStarterPack(packId);
    return true;
  }
  const player = rival.players[rival.activePlayer];
  const pack = starterPacksForGeneration(player?.generation ?? 1).find((p) => p.id === packId) ?? STARTER_PACKS[0];
  player.hp = STARTING_HP;
  player.gold = STARTING_GOLD;
  player.bench = Array(BENCH_SLOTS).fill(null);
  player.reserve = Array(RESERVE_SLOTS).fill(null);
  pack.pokemon.forEach((speciesId, idx) => {
    player.bench[idx] = { id: uid(), speciesId, item: null, evoProgress: 0, move: null };
  });
  player.shop = createShopForRound(rival.round, player.shop, false);
  player.shopLocked = false;
  player.ready = false;
  player.starterChosen = true;
  player.results = [];
  player.losses = 0;
  player.streak = 0;

  const nextStarterIdx = rival.players.findIndex((p) => !p.starterChosen);
  if (nextStarterIdx !== -1) {
    rival.activePlayer = nextStarterIdx;
    rival.loadedPlayer = null;
    state.phase = 'rivalHandoff';
  } else {
    rival.status = 'prep';
    rival.activePlayer = 0;
    rival.loadedPlayer = null;
    state.phase = 'rivalHandoff';
  }
  emit();
  return true;
}

async function chooseOnlineStarterPack(packId) {
  const rival = state.rival;
  if (!rival?.online) return false;
  try {
    const api = await import('./net/online.js');
    const data = await api.chooseStarter({
      code: rival.online.code,
      token: rival.online.token,
      packId,
    });
    syncOnlineRoom(data.room, { playerIndex: rival.online.playerIndex, token: rival.online.token });
    state.phase = 'rivalHandoff';
    emit();
    return true;
  } catch (error) {
    state.lastBattle = { onlineError: error.message };
    state.phase = 'rivalHandoff';
    emit();
    return false;
  }
}

export function enterRivalTurn() {
  const rival = state.rival;
  if (state.mode !== 'rival' || !rival) return false;
  if (rival.transport === 'online') {
    const me = rival.players[rival.online.playerIndex];
    if (rival.status === 'waiting' || connectedRivalPlayers(rival).length < 2) return false;
    if (me.hp <= 0) return false;
    if (rival.status === 'starter' && !me.starterChosen) {
      resetForRivalStarter();
      emit();
      return true;
    }
    if (rival.status === 'prep' && !me.ready) {
      loadRivalPlayer(rival.online.playerIndex);
      state.phase = 'shop';
      emit();
      return true;
    }
    return false;
  }
  if (rival.status === 'starter') {
    resetForRivalStarter();
  } else {
    loadRivalPlayer(rival.activePlayer);
    state.phase = 'shop';
  }
  emit();
  return true;
}

// ── Shop ───────────────────────────────────────────────────────────────

export function rollShop({ free = false } = {}) {
  if (!free) {
    if (state.gold < REROLL_COST) return false;
    state.gold -= REROLL_COST;
  }
  state.selectedItemShopIdx = null;
  state.selectedTmShopIdx = null;
  state.selectedHeldItem = null;
  state.shop = createShopForRound(state.round, state.shop, state.shopLocked);
  state.shopLocked = false;
  emit();
  return true;
}

function pickCounterPool() {
  const trainer = currentTrainer();
  const maxRarity = Math.min(5, Math.max(2, Math.ceil(state.round / 2) + 1));
  const weightedBaseSpecies = shopPool(state.round, currentShopGeneration(), {
    trainer,
    bench: state.bench,
    reserve: state.reserve,
    forceCounter: true,
  });
  const counters = weightedBaseSpecies.filter((id) => {
    const sp = SPECIES[id];
    if (!sp || sp.rarity > maxRarity) return false;
    return trainer.team.some((enemyId) => {
      const enemy = SPECIES[enemyId];
      return enemy && effectiveness(sp.move.type, enemy.types) >= 2;
    });
  });
  return counters.length ? counters : shopPool(state.round, currentShopGeneration(), {
    trainer,
    bench: state.bench,
    reserve: state.reserve,
  });
}

function pickCounterTmPool() {
  const trainer = currentTrainer();
  const counters = TMS.filter((tm) =>
    trainer.team.some((enemyId) => {
      const enemy = SPECIES[enemyId];
      return enemy && effectiveness(tm.move.type, enemy.types) >= 2;
    }),
  );
  return counters.length ? counters : TMS;
}

export function scoutCounterShop() {
  if (state.gold < COUNTER_SCOUT_COST) return false;
  state.gold -= COUNTER_SCOUT_COST;
  state.selectedItemShopIdx = null;
  state.selectedTmShopIdx = null;
  state.selectedHeldItem = null;
  state.shopLocked = false;

  const counters = pickCounterPool();
  const tmCounters = pickCounterTmPool();
  const regular = shopPool(state.round, currentShopGeneration(), {
    trainer: currentTrainer(),
    bench: state.bench,
    reserve: state.reserve,
  });
  for (let i = 0; i < SHOP_SLOTS; i++) {
    const useCounter = i < 2;
    const pool = useCounter ? counters : regular;
    if (i === 2) {
      state.shop[i] = { kind: 'tm', id: uid(), tmId: pickRandom(tmCounters).id };
      continue;
    }
    if (!useCounter && random() < ITEM_SHOP_CHANCE) {
      state.shop[i] = { kind: 'item', id: uid(), itemId: pickRandom(ITEMS).id };
    } else {
      state.shop[i] = { kind: 'pokemon', id: uid(), speciesId: pickRandom(pool) };
    }
  }
  emit();
  return true;
}

export function toggleShopLock() {
  state.shopLocked = !state.shopLocked;
  state.selectedItemShopIdx = null;
  state.selectedTmShopIdx = null;
  state.selectedHeldItem = null;
  emit();
}

/**
 * Buy a shop slot. Tries to merge into an existing bench Pokémon if a
 * matching species is found; otherwise lands in the first empty bench slot.
 * @param {number} shopIdx
 * @returns {{ ok: boolean, reason?: string, merged?: boolean, evolvedTo?: string, fromSpeciesId?: string }}
 */
export function buyShop(shopIdx) {
  const slot = state.shop[shopIdx];
  if (!slot) return { ok: false, reason: 'empty' };

  if (slot.kind === 'pokemon') {
    if (state.gold < SHOP_COST) return { ok: false, reason: 'gold' };
    const speciesId = slot.speciesId;
    const result = addPokemonToBench(speciesId);
    if (!result.ok) return result;
    state.gold -= SHOP_COST;
    state.shop[shopIdx] = null;
    emit();
    return result;
  }
  return { ok: false, reason: 'targetRequired' };
}

export function selectShopItem(shopIdx) {
  const slot = state.shop[shopIdx];
  if (!slot || slot.kind !== 'item') return false;
  state.selectedItemShopIdx = state.selectedItemShopIdx === shopIdx ? null : shopIdx;
  state.selectedTmShopIdx = null;
  state.selectedHeldItem = null;
  emit();
  return true;
}

export function selectShopTm(shopIdx) {
  const slot = state.shop[shopIdx];
  if (!slot || slot.kind !== 'tm') return false;
  state.selectedTmShopIdx = state.selectedTmShopIdx === shopIdx ? null : shopIdx;
  state.selectedItemShopIdx = null;
  state.selectedHeldItem = null;
  emit();
  return true;
}

export function cancelSelectedItem() {
  state.selectedItemShopIdx = null;
  state.selectedTmShopIdx = null;
  state.selectedHeldItem = null;
  emit();
}

export function buySelectedItemForBench(benchIdx) {
  return buySelectedItemForRoster('bench', benchIdx);
}

export function buySelectedItemForReserve(reserveIdx) {
  return buySelectedItemForRoster('reserve', reserveIdx);
}

export function buySelectedTmForBench(benchIdx) {
  return buySelectedTmForRoster('bench', benchIdx);
}

export function buySelectedTmForReserve(reserveIdx) {
  return buySelectedTmForRoster('reserve', reserveIdx);
}

/**
 * Add a species to the bench. A matching line copy fills the evolution
 * meter; evolution is intentionally expensive enough to be a real economy
 * plan instead of an automatic duplicate merge.
 */
function addPokemonToBench(speciesId) {
  const species = SPECIES[speciesId];
  if (!species) return { ok: false, reason: 'unknown' };

  // A shop copy advances the matching evolutionary line. Since the shop only
  // sells base forms, Bulbasaur can advance Ivysaur into Venusaur.
  const loc = findEvolutionCandidateLocation(speciesId);

  if (loc) {
    const inst = getRosterSlot(loc.zone, loc.idx);
    const fromSpeciesId = inst.speciesId;
    const evolvedTo = SPECIES[fromSpeciesId].evolvesTo;
    const required = evolutionRequirement(fromSpeciesId);
    const current = inst.evoProgress ?? 0;
    const after = current + 1;
    inst.evoProgress = after;

    if (after >= required) {
      inst.speciesId = evolvedTo;
      inst.evoProgress = 0;
      return { ok: true, merged: true, fromSpeciesId, evolvedTo, mergedAt: loc.idx, mergedZone: loc.zone, required };
    }

    return {
      ok: true,
      progressed: true,
      mergedAt: loc.idx,
      mergedZone: loc.zone,
      fromSpeciesId,
      evolvedTo,
      current: after,
      required,
      remaining: Math.max(0, required - after),
    };
  }

  // No merge — drop into empty slot
  const empty = findEmpty(state.bench);
  if (empty !== -1) {
    state.bench[empty] = { id: uid(), speciesId, item: null, evoProgress: 0, move: null };
    return { ok: true, merged: false, slot: empty, zone: 'bench' };
  }
  const reserveEmpty = findEmpty(state.reserve);
  if (reserveEmpty === -1) return { ok: false, reason: 'rosterFull' };
  state.reserve[reserveEmpty] = { id: uid(), speciesId, item: null, evoProgress: 0, move: null };
  return { ok: true, merged: false, slot: reserveEmpty, zone: 'reserve' };
}

/** Sell a bench Pokémon. */
export function sellBench(idx) {
  if (!state.bench[idx]) return false;
  state.bench[idx] = null;
  if (state.selectedHeldItem?.zone === 'bench' && state.selectedHeldItem.idx === idx) {
    state.selectedHeldItem = null;
  }
  state.gold += SELL_REFUND;
  emit();
  return true;
}

export function sellReserve(idx) {
  if (!state.reserve[idx]) return false;
  state.reserve[idx] = null;
  if (state.selectedHeldItem?.zone === 'reserve' && state.selectedHeldItem.idx === idx) {
    state.selectedHeldItem = null;
  }
  state.gold += SELL_REFUND;
  emit();
  return true;
}

/** Swap two bench positions (drag-and-drop reorder). */
export function swapBench(a, b) {
  if (a === b) return;
  [state.bench[a], state.bench[b]] = [state.bench[b], state.bench[a]];
  emit();
}

export function swapReserve(a, b) {
  if (a === b) return;
  [state.reserve[a], state.reserve[b]] = [state.reserve[b], state.reserve[a]];
  emit();
}

export function swapRosterSlots(zoneA, idxA, zoneB, idxB) {
  const a = getRosterSlot(zoneA, idxA);
  const b = getRosterSlot(zoneB, idxB);
  if (zoneA === zoneB && idxA === idxB) return;
  if (!setRosterSlot(zoneA, idxA, b)) return;
  if (!setRosterSlot(zoneB, idxB, a)) return;
  emit();
}

export function promoteReserve(idx) {
  const empty = findEmpty(state.bench);
  if (empty === -1 || !state.reserve[idx]) return false;
  state.bench[empty] = state.reserve[idx];
  state.reserve[idx] = null;
  emit();
  return true;
}

export function autoArrangeFormation(mode = 'balance') {
  const filled = state.bench.filter(Boolean);
  if (!filled.length) return false;

  const movePower = (inst) => inst.move?.power ?? SPECIES[inst.speciesId]?.move?.power ?? 0;
  const hp = (inst) => SPECIES[inst.speciesId]?.stats.hp ?? 0;
  const atk = (inst) => SPECIES[inst.speciesId]?.stats.atk ?? 0;
  const spd = (inst) => SPECIES[inst.speciesId]?.stats.spd ?? 0;
  const stage = (inst) => SPECIES[inst.speciesId]?.stage ?? 1;
  const offense = (inst) => atk(inst) + movePower(inst) + stage(inst) * 6;
  const durability = (inst) => hp(inst) + stage(inst) * 8;

  let arranged;
  if (mode === 'wall') {
    arranged = filled.sort((a, b) =>
      durability(b) - durability(a) ||
      offense(b) - offense(a) ||
      spd(b) - spd(a));
  } else if (mode === 'tempo') {
    arranged = filled.sort((a, b) =>
      spd(b) - spd(a) ||
      offense(b) - offense(a) ||
      durability(b) - durability(a));
  } else {
    const pool = [...filled];
    const takeBest = (score) => {
      let bestIdx = 0;
      let bestScore = -Infinity;
      pool.forEach((inst, idx) => {
        const s = score(inst);
        if (s > bestScore) {
          bestScore = s;
          bestIdx = idx;
        }
      });
      return pool.splice(bestIdx, 1)[0];
    };
    arranged = [
      takeBest((inst) => durability(inst) * 1.2 + atk(inst) * 0.25),
      pool.length ? takeBest((inst) => durability(inst) + offense(inst) * 0.35) : null,
      pool.length ? takeBest((inst) => offense(inst) * 1.15 + spd(inst) * 0.2) : null,
      pool.length ? takeBest((inst) => spd(inst) + offense(inst) * 0.45) : null,
      ...pool.sort((a, b) => offense(b) + spd(b) - offense(a) - spd(a)),
    ].filter(Boolean);
  }

  state.bench = [
    ...arranged.slice(0, BENCH_SLOTS),
    ...Array(Math.max(0, BENCH_SLOTS - arranged.length)).fill(null),
  ];
  emit();
  return true;
}

/** Equip a held item from the items list onto a bench slot. */
export function equipItem(itemId, benchIdx) {
  const slot = state.bench[benchIdx];
  if (!slot) return false;
  slot.item = itemId;
  emit();
  return true;
}

export function selectHeldItem(zone, idx) {
  const slot = getRosterSlot(zone, idx);
  if (!slot?.item) return false;
  if (state.selectedHeldItem?.zone === zone && state.selectedHeldItem.idx === idx) {
    state.selectedHeldItem = null;
  } else {
    state.selectedHeldItem = { zone, idx };
  }
  state.selectedItemShopIdx = null;
  state.selectedTmShopIdx = null;
  emit();
  return true;
}

export function moveSelectedHeldItemTo(zone, idx) {
  const sourceRef = state.selectedHeldItem;
  if (!sourceRef) return { ok: false, reason: 'noItemSelected' };
  const source = getRosterSlot(sourceRef.zone, sourceRef.idx);
  const target = getRosterSlot(zone, idx);
  if (!source?.item) {
    state.selectedHeldItem = null;
    emit();
    return { ok: false, reason: 'empty' };
  }
  if (!target) return { ok: false, reason: 'noTarget' };
  if (sourceRef.zone === zone && sourceRef.idx === idx) {
    state.selectedHeldItem = null;
    emit();
    return { ok: true, same: true };
  }

  const movingItem = source.item;
  const targetItem = target.item;
  target.item = movingItem;
  source.item = targetItem ?? null;
  state.selectedHeldItem = null;
  emit();
  return { ok: true, itemId: movingItem, swapped: Boolean(targetItem) };
}

function buySelectedItemForRoster(zone, idx) {
  const shopIdx = state.selectedItemShopIdx;
  if (shopIdx == null) return { ok: false, reason: 'noItemSelected' };
  const slot = state.shop[shopIdx];
  if (!slot || slot.kind !== 'item') return { ok: false, reason: 'empty' };
  if (state.gold < ITEM_COST) return { ok: false, reason: 'gold' };

  const target = getRosterSlot(zone, idx);
  if (!target) return { ok: false, reason: 'noTarget' };

  target.item = slot.itemId;
  state.gold -= ITEM_COST;
  state.shop[shopIdx] = null;
  state.selectedItemShopIdx = null;
  state.selectedHeldItem = null;
  emit();
  return { ok: true };
}

function buySelectedTmForRoster(zone, idx) {
  const shopIdx = state.selectedTmShopIdx;
  if (shopIdx == null) return { ok: false, reason: 'noTmSelected' };
  const slot = state.shop[shopIdx];
  if (!slot || slot.kind !== 'tm') return { ok: false, reason: 'empty' };
  if (state.gold < TM_COST) return { ok: false, reason: 'gold' };

  const target = getRosterSlot(zone, idx);
  if (!target) return { ok: false, reason: 'noTarget' };

  const tm = TMS_BY_ID[slot.tmId];
  const learnedMove = tmMove(slot.tmId);
  if (!tm || !learnedMove) return { ok: false, reason: 'unknown' };

  const oldMove = target.move ?? SPECIES[target.speciesId]?.move ?? null;
  target.move = learnedMove;
  state.gold -= TM_COST;
  state.shop[shopIdx] = null;
  state.selectedTmShopIdx = null;
  state.selectedHeldItem = null;
  emit();
  return { ok: true, tm, oldMove, newMove: learnedMove };
}

/** Remove a held item (refund nothing — it's discarded). */
export function unequipItem(benchIdx) {
  const slot = state.bench[benchIdx];
  if (!slot || !slot.item) return false;
  slot.item = null;
  if (state.selectedHeldItem?.zone === 'bench' && state.selectedHeldItem.idx === benchIdx) {
    state.selectedHeldItem = null;
  }
  emit();
  return true;
}

// ── Round flow ─────────────────────────────────────────────────────────

export function currentTrainer() {
  if (state.mode === 'rival') return currentRivalOpponentTrainer();
  return currentLeagueTrainers()[state.round - 1];
}

export function nextTrainer() {
  if (state.mode === 'rival') return null;
  return currentLeagueTrainers()[state.round];
}

export function startBattle() {
  if (state.mode === 'rival') return readyRivalPlayer();
  if (!state.bench.some((b) => b)) return false;
  state.selectedItemShopIdx = null;
  state.selectedTmShopIdx = null;
  state.selectedHeldItem = null;
  state.battleNonce += 1;
  state.phase = 'battle';
  emit();
  return true;
}

export function currentBattleSeed() {
  if (state.mode === 'rival') {
    const rival = state.rival;
    if (rival?.transport === 'online') {
      return onlineDuelForPlayer()?.seed ?? `${state.seed}:online-round-${rival?.round ?? state.round}`;
    }
    return `${state.seed}:rival-round-${rival?.round ?? state.round}:battle-${rival?.battleNonce ?? state.battleNonce}`;
  }
  return `${state.seed}:round-${state.round}:battle-${state.battleNonce}`;
}

function activeRivalPlayer() {
  return state.rival?.players[state.rival.activePlayer] ?? null;
}

function connectedRivalPlayers(rival = state.rival) {
  return (rival?.players ?? []).filter((player) => player?.connected !== false);
}

function onlinePlayerIndex() {
  return state.rival?.online?.playerIndex ?? state.rival?.activePlayer ?? 0;
}

function onlineDuelForPlayer(playerIndex = onlinePlayerIndex()) {
  return state.rival?.lastDuel?.byPlayer?.[playerIndex] ?? null;
}

function onlineByeForPlayer(playerIndex = onlinePlayerIndex()) {
  return state.rival?.lastDuel?.byePlayers?.includes(playerIndex) ?? false;
}

function opponentRivalPlayer() {
  const rival = state.rival;
  if (!rival) return null;
  if (rival.transport === 'online') {
    const playerIndex = onlinePlayerIndex();
    const duel = onlineDuelForPlayer(playerIndex);
    const opponentIndex = duel?.players?.find((idx) => idx !== playerIndex);
    if (opponentIndex != null) return rival.players[opponentIndex] ?? null;
    return connectedRivalPlayers(rival).find((player) => player.index !== playerIndex) ?? null;
  }
  return rival.players[rival.activePlayer === 0 ? 1 : 0] ?? null;
}

function dominantTypeForBench(bench) {
  const counts = new Map();
  for (const inst of bench ?? []) {
    if (!inst) continue;
    for (const type of SPECIES[inst.speciesId]?.types ?? []) {
      counts.set(type, (counts.get(type) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'normal';
}

function currentRivalOpponentTrainer() {
  const opponent = opponentRivalPlayer();
  const active = activeRivalPlayer();
  const team = (opponent?.bench ?? []).filter(Boolean).map((inst) => inst.speciesId);
  const teamSlots = battleSlotsFromPlayer(opponent);
  return {
    round: state.rival?.round ?? 1,
    name: opponent?.name ?? 'Rival',
    sprite: opponent?.sprite ?? 'blue',
    theme: dominantTypeForBench(opponent?.bench),
    tagline: opponent
      ? `Jugador humano · HP ${opponent.hp}/${STARTING_HP}`
      : 'Rival humano',
    team,
    teamSlots,
    rule: {
      id: 'rival_link',
      name: 'Rival Link',
      text: `${active?.name ?? 'Jugador'} prepara sin ver la tienda rival.`,
    },
  };
}

function battleSlotsFromPlayer(player) {
  return (player?.bench ?? [])
    .map((inst, idx) => inst ? ({
      speciesId: inst.speciesId,
      item: inst.item ?? null,
      move: inst.move ? { ...inst.move } : null,
      boardIdx: idx,
    }) : null)
    .filter(Boolean);
}

function swapBattleSide(side) {
  if (side === 'player') return 'enemy';
  if (side === 'enemy') return 'player';
  return side;
}

function mirrorBattleRef(ref) {
  return ref ? { ...ref, side: swapBattleSide(ref.side) } : ref;
}

function mirrorBattleFighter(fighter) {
  return fighter ? { ...fighter, side: swapBattleSide(fighter.side) } : fighter;
}

function mirrorBattleEvent(event) {
  const copy = { ...event };
  if (copy.side) copy.side = swapBattleSide(copy.side);
  if (copy.from) copy.from = mirrorBattleRef(copy.from);
  if (copy.to) copy.to = mirrorBattleRef(copy.to);
  if (copy.kind === 'end') {
    copy.winner = swapBattleSide(copy.winner);
    [copy.playerAlive, copy.enemyAlive] = [copy.enemyAlive, copy.playerAlive];
    [copy.playerHp, copy.enemyHp] = [copy.enemyHp, copy.playerHp];
  }
  return copy;
}

function mirrorBattleResult(result) {
  if (!result) return null;
  return {
    ...result,
    winner: swapBattleSide(result.winner),
    survivors: {
      player: result.survivors?.enemy ?? 0,
      enemy: result.survivors?.player ?? 0,
    },
    events: (result.events ?? []).map(mirrorBattleEvent),
    playerSynergies: result.enemySynergies ?? [],
    enemySynergies: result.playerSynergies ?? [],
    playerStart: (result.enemyStart ?? []).map(mirrorBattleFighter),
    enemyStart: (result.playerStart ?? []).map(mirrorBattleFighter),
    playerBonusGold: result.enemyBonusGold ?? 0,
    enemyBonusGold: result.playerBonusGold ?? result.bonusGold ?? 0,
    bonusGold: result.enemyBonusGold ?? 0,
    report: result.report ? {
      player: (result.report.enemy ?? []).map(mirrorBattleFighter),
      enemy: (result.report.player ?? []).map(mirrorBattleFighter),
      mvp: mirrorBattleFighter(result.report.threat),
      threat: mirrorBattleFighter(result.report.mvp),
      totals: {
        playerDamage: result.report.totals?.enemyDamage ?? 0,
        enemyDamage: result.report.totals?.playerDamage ?? 0,
        playerKills: result.report.totals?.enemyKills ?? 0,
        enemyKills: result.report.totals?.playerKills ?? 0,
        abilityTriggers: result.report.totals?.abilityTriggers ?? 0,
      },
    } : null,
  };
}

export function getRivalContext() {
  const rival = state.rival;
  if (!rival) return null;
  return {
    ...rival,
    players: rival.players.map((player) => ({
      ...player,
      bench: cloneSlots(player.bench, BENCH_SLOTS),
      reserve: cloneSlots(player.reserve, RESERVE_SLOTS),
      shop: cloneShop(player.shop),
    })),
  };
}

export function currentRivalPlayer() {
  return activeRivalPlayer();
}

export function currentRivalOpponent() {
  return opponentRivalPlayer();
}

export function currentStarterPacks() {
  if (state.mode === 'rival') {
    const player = currentRivalPlayer();
    return starterPacksForGeneration(player?.generation ?? 1);
  }
  return starterPacksForGeneration(state.playerTrainer?.generation ?? trainerById(state.selectedTrainerId)?.generation ?? 1);
}

export function rivalBattleSetup() {
  const rival = state.rival;
  if (!rival) return null;
  if (rival.transport === 'online') {
    const playerIndex = rival.online?.playerIndex ?? rival.activePlayer;
    const duel = onlineDuelForPlayer(playerIndex);
    if (!duel) return null;
    const opponentIndex = duel.players?.find((idx) => idx !== playerIndex);
    const player = rival.players[playerIndex];
    const enemy = rival.players[opponentIndex];
    const isServerPlayerSide = duel.players?.[0] === playerIndex;
    const serverBattle = isServerPlayerSide ? duel.battle : mirrorBattleResult(duel.battle);
    return {
      player,
      enemy,
      playerSlots: battleSlotsFromPlayer(player),
      enemySlots: battleSlotsFromPlayer(enemy),
      serverBattle,
      duel,
      trainer: {
        round: rival.round,
        name: enemy?.name ?? 'Rival',
        sprite: enemy?.sprite ?? 'blue',
        theme: dominantTypeForBench(enemy?.bench),
        tagline: enemy ? `Jugador humano · HP ${enemy.hp}/${STARTING_HP}` : 'Emparejando',
        team: (enemy?.bench ?? []).filter(Boolean).map((inst) => inst.speciesId),
        teamSlots: battleSlotsFromPlayer(enemy),
        rule: { id: 'rival_link_online', name: 'Rival Link Online', text: `Sala ${rival.online?.code ?? ''}: duelo de ${connectedRivalPlayers(rival).length} jugadores.` },
      },
    };
  }
  const player = rival.players[0];
  const enemy = rival.players[1];
  return {
    player,
    enemy,
    playerSlots: battleSlotsFromPlayer(player),
    enemySlots: battleSlotsFromPlayer(enemy),
    trainer: {
      round: rival.round,
      name: enemy.name,
      sprite: enemy.sprite,
      theme: dominantTypeForBench(enemy.bench),
      tagline: `Jugador 2 · HP ${enemy.hp}/${STARTING_HP}`,
      team: enemy.bench.filter(Boolean).map((inst) => inst.speciesId),
      teamSlots: battleSlotsFromPlayer(enemy),
      rule: { id: 'rival_link', name: 'Rival Link', text: `Ronda ${rival.round}/${rival.maxRounds}: duelo humano.` },
    },
  };
}

export function readyRivalPlayer() {
  const rival = state.rival;
  if (state.mode !== 'rival' || !rival) return false;
  if (rival.transport === 'online') return false;
  if (!state.bench.some(Boolean)) return false;
  syncActiveRivalPlayerFromState(true);
  const player = rival.players[rival.activePlayer];
  player.ready = true;

  const nextIdx = rival.players.findIndex((p) => !p.ready);
  if (nextIdx !== -1) {
    rival.activePlayer = nextIdx;
    rival.loadedPlayer = null;
    state.phase = 'rivalHandoff';
    emit();
    return true;
  }

  startRivalBattle();
  return true;
}

export async function readyOnlinePlayer() {
  const rival = state.rival;
  if (state.mode !== 'rival' || rival?.transport !== 'online') return false;
  if (!state.bench.some(Boolean)) return false;
  const snapshot = onlineSnapshot();
  try {
    const api = await import('./net/online.js');
    const data = await api.readyPlayer({
      code: rival.online.code,
      token: rival.online.token,
      snapshot,
    });
    syncOnlineRoom(data.room, { playerIndex: rival.online.playerIndex, token: rival.online.token });
    applyOnlinePhaseFromRoom();
    emit();
    return true;
  } catch (error) {
    state.lastBattle = { onlineError: error.message };
    emit();
    return false;
  }
}

function startRivalBattle() {
  const rival = state.rival;
  if (!rival) return false;
  rival.battleNonce += 1;
  rival.activePlayer = 0;
  loadRivalPlayer(0);
  state.battleNonce = rival.battleNonce;
  state.phase = 'battle';
  emit();
  return true;
}

function rivalDamage(round, survivors) {
  return Math.min(5, 1 + Math.floor(round / 3) + Math.max(0, survivors - 1));
}

function rivalIncomeFor(player, resultKey, round, streak, itemBonus = 0) {
  const base = 4 + Math.floor(round / 2);
  const interest = Math.min(4, Math.floor(player.gold / 5));
  const winBonus = resultKey === 'win' ? 1 : resultKey === 'draw' ? 1 : 0;
  const comebackBonus = resultKey === 'lose' ? 2 : 0;
  const streakBonus = resultKey === 'win' ? Math.min(2, Math.max(0, streak - 1)) : 0;
  const total = base + interest + winBonus + comebackBonus + streakBonus + itemBonus;
  return { base, interest, winBonus, comebackBonus, streakBonus, itemBonus, total };
}

function rivalMatchWinnerIndex() {
  const rival = state.rival;
  if (!rival) return undefined;
  const [a, b] = rival.players;
  const forcedEnd = a.hp <= 0 || b.hp <= 0 || rival.round >= rival.maxRounds;
  if (!forcedEnd) return undefined;
  if (a.hp !== b.hp) return a.hp > b.hp ? 0 : 1;
  const aWins = a.results.filter((r) => r === 'win').length;
  const bWins = b.results.filter((r) => r === 'win').length;
  if (aWins !== bWins) return aWins > bWins ? 0 : 1;
  return null;
}

export function endRivalBattle(result) {
  const rival = state.rival;
  if (!rival) return false;
  if (rival.transport === 'online') return false;
  const [p1, p2] = rival.players;
  const winnerIndex =
    result.winner === 'player' ? 0 :
    result.winner === 'enemy' ? 1 :
    null;
  const keys = [
    winnerIndex == null ? 'draw' : winnerIndex === 0 ? 'win' : 'lose',
    winnerIndex == null ? 'draw' : winnerIndex === 1 ? 'win' : 'lose',
  ];
  const hpLost = [0, 0];
  if (winnerIndex === 0) hpLost[1] = adjustRankedDamage(p2, rivalDamage(rival.round, result.survivors?.player ?? 1), keys[1]);
  if (winnerIndex === 1) hpLost[0] = adjustRankedDamage(p1, rivalDamage(rival.round, result.survivors?.enemy ?? 1), keys[0]);

  [p1, p2].forEach((player, idx) => {
    player.hp = Math.max(0, player.hp - hpLost[idx]);
    player.results[rival.round - 1] = keys[idx];
    if (keys[idx] === 'win') player.streak += 1;
    else player.streak = 0;
    if (keys[idx] === 'lose') player.losses += 1;
  });

  const bonuses = [
    result.playerBonusGold ?? result.bonusGold ?? 0,
    result.enemyBonusGold ?? 0,
  ];
  const income = [p1, p2].map((player, idx) =>
    adjustRankedIncome(player, rivalIncomeFor(player, keys[idx], rival.round, player.streak, bonuses[idx]), keys[idx], rival.round));
  [p1, p2].forEach((player, idx) => {
    player.gold += income[idx].total;
  });

  const matchWinnerIndex = rivalMatchWinnerIndex();
  rival.matchWinnerIndex = matchWinnerIndex;
  rival.lastDuel = {
    round: rival.round,
    winnerIndex,
    resultKeyByPlayer: keys,
    hpLost,
    income,
    matchOver: matchWinnerIndex !== undefined,
    matchWinnerIndex,
    battle: result,
  };

  state.lastBattle = {
    ...result,
    hpLost: hpLost[0],
    income: income[0],
    rival: rival.lastDuel,
  };
  state.phase = 'result';
  emit();
  return true;
}

export function nextRivalRound() {
  const rival = state.rival;
  if (!rival) return false;
  if (rival.transport === 'online') return false;
  const matchWinnerIndex = rivalMatchWinnerIndex();
  if (matchWinnerIndex !== undefined) {
    rival.matchWinnerIndex = matchWinnerIndex;
    rival.loadedPlayer = null;
    state.phase = 'rivalGameover';
    emit();
    return true;
  }

  rival.round += 1;
  rival.players.forEach((player) => {
    player.ready = false;
    player.shop = createShopForRound(rival.round, player.shop, player.shopLocked);
    player.shopLocked = false;
  });
  rival.activePlayer = 0;
  rival.loadedPlayer = null;
  state.phase = 'rivalHandoff';
  emit();
  return true;
}

export async function completeOnlineBattle() {
  const rival = state.rival;
  if (!rival?.online) return false;
  try {
    const api = await import('./net/online.js');
    const data = await api.battleSeen({ code: rival.online.code, token: rival.online.token });
    syncOnlineRoom(data.room, { playerIndex: rival.online.playerIndex, token: rival.online.token });
    applyOnlinePhaseFromRoom();
    emit();
    return true;
  } catch (error) {
    state.lastBattle = { onlineError: error.message };
    emit();
    return false;
  }
}

export async function nextOnlineRound() {
  const rival = state.rival;
  if (!rival?.online) return false;
  try {
    const api = await import('./net/online.js');
    const data = await api.nextRound({ code: rival.online.code, token: rival.online.token });
    syncOnlineRoom(data.room, { playerIndex: rival.online.playerIndex, token: rival.online.token });
    applyOnlinePhaseFromRoom();
    emit();
    return true;
  } catch (error) {
    state.lastBattle = { onlineError: error.message };
    emit();
    return false;
  }
}

/**
 * Apply the result of a finished battle to the state.
 * @param {{ winner: 'player' | 'enemy' | 'draw', survivors: number, log: any[] }} result
 */
export function endBattle(result) {
  state.lastBattle = result;
  const win = result.winner === 'player';
  const draw = result.winner === 'draw';

  // Track per-round result for league map
  state.results[state.round - 1] = win ? 'win' : (draw ? 'draw' : 'lose');

  // Damage on loss scales with round
  if (result.winner === 'enemy') {
    const enemySurvivors = result.survivors?.enemy ?? 1;
    const survivorPressure = Math.min(1, Math.max(0, enemySurvivors - 1));
    const roundPressure = Math.floor((state.round - 1) / 5);
    const dmg = Math.min(LEAGUE_LOSS_DAMAGE_CAP, 1 + roundPressure + survivorPressure);
    state.hp = Math.max(0, state.hp - dmg);
    state.streak = 0;
    state.losses += 1;
    state.lossStreak += 1;
    state.lastBattle.hpLost = dmg;
  } else if (win) {
    state.streak += 1;
    state.lossStreak = 0;
    const recovered = Math.min(LEAGUE_WIN_HEAL, STARTING_HP - state.hp);
    if (recovered > 0) state.hp += recovered;
    state.lastBattle.hpRecovered = recovered;
  } else if (draw) {
    state.streak = 0;
    state.lastBattle.hpRecovered = 0;
  }

  // Income: enough to recover after a loss, but wins still accelerate.
  // Curve smoothed (was step every 3 rounds, now every 2) to soften the
  // round 3-4 wall where evolution gates were impossible to clear.
  // Interest cap raised 3→4 to give savers a real compounding option.
  const treasureBonus = state.badges.includes('badge-treasure') ? 1 : 0;
  const base = 4 + Math.floor(state.round / 2) + treasureBonus;
  const interest = Math.min(4, Math.floor(state.gold / 5));
  const winBonus = win ? 1 : draw ? 1 : 0;
  const comebackBonus = result.winner === 'enemy' ? LEAGUE_COMEBACK_BONUS : 0;
  const streakBonus = win ? Math.min(2, Math.max(0, state.streak - 1)) : 0;
  const itemBonus = result.bonusGold ?? 0;
  const income = base + interest + winBonus + comebackBonus + streakBonus + itemBonus;
  state.lastBattle.income = { base, interest, winBonus, comebackBonus, streakBonus, itemBonus, total: income };

  if (win && state.round < currentLeagueMaxRound()) {
    state.pendingBadgeChoices = badgeChoicesForRound(state.round, state.badges);
  } else {
    state.pendingBadgeChoices = [];
  }

  state.phase = 'result';
  emit();
}

export function claimBadge(badgeId) {
  const badge = BADGES_BY_ID[badgeId];
  if (!badge) return false;
  if (!state.pendingBadgeChoices.some((b) => b.id === badgeId)) return false;
  if (!state.badges.includes(badgeId)) state.badges.push(badgeId);
  state.pendingBadgeChoices = [];
  return true;
}

export function nextRound() {
  if (state.mode === 'rival') {
    nextRivalRound();
    return;
  }
  if (state.pendingBadgeChoices.length) return;
  if (state.lastBattle?.income) state.gold += state.lastBattle.income.total;

  if (state.hp <= 0) {
    state.phase = 'gameover';
    emit();
    return;
  }

  const lastResult = state.results[state.round - 1];
  if (lastResult === 'win' && state.round >= currentLeagueMaxRound()) {
    markSelectedTrainerCompleted();
    state.phase = 'victory';
    emit();
    return;
  }

  if (lastResult === 'win') state.round += 1;
  state.lastBattle = null;
  state.phase = 'shop';
  rollShop({ free: true });
}

// ── Tooling ────────────────────────────────────────────────────────────

export const RULES = {
  STARTING_GOLD,
  STARTING_HP,
  SHOP_SLOTS,
  BENCH_SLOTS,
  RESERVE_SLOTS,
  REROLL_COST,
  COUNTER_SCOUT_COST,
  SELL_REFUND,
  SHOP_COST,
  ITEM_COST,
  TM_COST,
  EVO_REQUIREMENT: evolutionRequirement,
};

import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ITEMS } from './src/data/items.js';
import { TMS } from './src/data/tms.js';
import { ONLINE_TRAINER_BY_ID, ONLINE_TRAINERS, SPECIES, shopPool, starterPacksForGeneration } from './src/data/pokemon.js';
import { adjustRankedDamage, adjustRankedIncome } from './src/data/ranked.js';
import { simulateRealtime } from './src/game/battle-realtime.js';
import { createRng } from './src/game/rng.js';

const PORT = Number(process.env.PORT || 8787);
const SERVE_CLIENT = process.env.POKECHESS_SERVE_CLIENT === '1';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
]);
const STARTING_HP = 12;
const STARTING_GOLD = 5;
const SHOP_SLOTS = 5;
const BENCH_SLOTS = 5;
const RESERVE_SLOTS = 4;
const RIVAL_MAX_ROUNDS = 5;
const MAX_ONLINE_PLAYERS = 5;
const ITEM_SHOP_CHANCE = 0.18;
const TM_SHOP_CHANCE = 0.16;
const ROOM_TTL_MS = 1000 * 60 * 60 * 6;

const rooms = new Map();

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function staticHeaders(filePath) {
  const type = MIME_TYPES.get(path.extname(filePath).toLowerCase()) || 'application/octet-stream';
  return {
    'Content-Type': type,
    'Cache-Control': path.basename(filePath) === 'index.html'
      ? 'no-store'
      : 'public, max-age=31536000, immutable',
  };
}

function safeStaticPath(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const candidate = decoded === '/' ? '/index.html' : decoded;
  const resolved = path.resolve(DIST_DIR, `.${candidate}`);
  if (resolved !== DIST_DIR && !resolved.startsWith(`${DIST_DIR}${path.sep}`)) return null;
  return resolved;
}

async function serveClient(req, res, url) {
  if (!SERVE_CLIENT) return false;
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  if (url.pathname === '/health' || url.pathname.startsWith('/api/')) return false;

  const requestedPath = safeStaticPath(url.pathname);
  if (!requestedPath) return false;

  let filePath = requestedPath;
  let file;
  try {
    const info = await stat(filePath);
    if (info.isDirectory()) filePath = path.join(filePath, 'index.html');
    file = await readFile(filePath);
  } catch {
    filePath = path.join(DIST_DIR, 'index.html');
    try {
      file = await readFile(filePath);
    } catch {
      return false;
    }
  }

  res.writeHead(200, staticHeaders(filePath));
  if (req.method === 'HEAD') return res.end();
  res.end(file);
  return true;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 512) {
        req.destroy();
        reject(new Error('payload-too-large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('bad-json'));
      }
    });
  });
}

function cleanRooms() {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.updatedAt > ROOM_TTL_MS) rooms.delete(code);
  }
}

function roomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return code;
}

function token() {
  return randomUUID();
}

function emptySlots(size) {
  return Array(size).fill(null);
}

function resolveTrainer(trainerId, fallbackIndex = 0) {
  return ONLINE_TRAINER_BY_ID[trainerId] ?? ONLINE_TRAINERS[fallbackIndex % ONLINE_TRAINERS.length] ?? ONLINE_TRAINERS[0];
}

function createPlayer(index, name, trainerId) {
  const trainer = resolveTrainer(trainerId, index);
  return {
    index,
    token: token(),
    name: cleanName(name, trainer.name),
    trainerId: trainer.id,
    generation: trainer.generation,
    region: trainer.region,
    sprite: trainer.sprite,
    connected: true,
    hp: STARTING_HP,
    gold: STARTING_GOLD,
    bench: emptySlots(BENCH_SLOTS),
    reserve: emptySlots(RESERVE_SLOTS),
    shop: emptySlots(SHOP_SLOTS),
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

function cleanName(name, fallback) {
  const value = String(name || '').trim().slice(0, 14);
  return value || fallback;
}

function publicPlayer(player) {
  if (!player) return null;
  return {
    index: player.index,
    name: player.name,
    trainerId: player.trainerId,
    generation: player.generation,
    region: player.region,
    sprite: player.sprite,
    connected: player.connected,
    hp: player.hp,
    gold: player.gold,
    bench: player.bench,
    reserve: player.reserve,
    shop: player.shop,
    shopLocked: player.shopLocked,
    streak: player.streak,
    losses: player.losses,
    results: player.results,
    ready: player.ready,
    starterChosen: player.starterChosen,
    battleSeen: player.battleSeen,
    nextReady: player.nextReady,
  };
}

function publicRoom(room) {
  return {
    code: room.code,
    status: room.status,
    round: room.round,
    maxRounds: room.maxRounds,
    maxPlayers: MAX_ONLINE_PLAYERS,
    seed: room.seed,
    players: room.players.map(publicPlayer),
    lastDuel: room.lastDuel,
    matchWinnerIndex: room.matchWinnerIndex,
    updatedAt: room.updatedAt,
  };
}

function touch(room) {
  room.updatedAt = Date.now();
}

function makeRng(room) {
  return createRng(`${room.seed}:server:${room.rngStep++}`);
}

function pick(rng, arr) {
  return arr[Math.floor(rng.float() * arr.length)];
}

function activePlayers(room) {
  return room.players.filter(Boolean);
}

function alivePlayers(room) {
  return activePlayers(room).filter((player) => player.hp > 0);
}

function rotate(arr, offset) {
  if (!arr.length) return arr;
  const pos = ((offset % arr.length) + arr.length) % arr.length;
  return arr.slice(pos).concat(arr.slice(0, pos));
}

function createShop(room, player) {
  const rng = makeRng(room);
  const pool = shopPool(room.round, player?.generation ?? 1);
  return Array.from({ length: SHOP_SLOTS }, () => {
    const roll = rng.float();
    if (roll < ITEM_SHOP_CHANCE) return { kind: 'item', id: randomUUID(), itemId: pick(rng, ITEMS).id };
    if (roll < ITEM_SHOP_CHANCE + TM_SHOP_CHANCE) return { kind: 'tm', id: randomUUID(), tmId: pick(rng, TMS).id };
    return { kind: 'pokemon', id: randomUUID(), speciesId: pick(rng, pool) };
  });
}

function safeInstance(inst) {
  if (!inst || !SPECIES[inst.speciesId]) return null;
  return {
    id: String(inst.id || randomUUID()),
    speciesId: inst.speciesId,
    item: inst.item || null,
    evoProgress: Number(inst.evoProgress || 0),
    move: inst.move && inst.move.name && inst.move.type
      ? { name: String(inst.move.name), type: String(inst.move.type), power: Number(inst.move.power || 0) }
      : null,
  };
}

function safeSlots(slots, size) {
  const src = Array.isArray(slots) ? slots : [];
  return Array.from({ length: size }, (_, i) => safeInstance(src[i]));
}

function applySnapshot(player, snapshot = {}) {
  player.gold = Math.max(0, Math.min(99, Number(snapshot.gold ?? player.gold)));
  player.bench = safeSlots(snapshot.bench ?? player.bench, BENCH_SLOTS);
  player.reserve = safeSlots(snapshot.reserve ?? player.reserve, RESERVE_SLOTS);
  player.shop = Array.from({ length: SHOP_SLOTS }, (_, i) => snapshot.shop?.[i] ?? player.shop[i] ?? null);
  player.shopLocked = Boolean(snapshot.shopLocked);
  player.streak = Math.max(0, Number(snapshot.streak ?? player.streak));
  player.losses = Math.max(0, Number(snapshot.losses ?? player.losses));
}

function requireRoom(code) {
  const room = rooms.get(String(code || '').toUpperCase());
  if (!room) throw Object.assign(new Error('room-not-found'), { status: 404 });
  return room;
}

function requirePlayer(room, tokenValue) {
  const player = room.players.find((p) => p?.token === tokenValue);
  if (!player) throw Object.assign(new Error('bad-token'), { status: 403 });
  return player;
}

function chooseStarter(room, player, packId) {
  if (room.status !== 'starter') throw Object.assign(new Error('room-not-started'), { status: 409 });
  const packs = starterPacksForGeneration(player.generation);
  const pack = packs.find((candidate) => candidate.id === packId) ?? packs[0];
  player.hp = STARTING_HP;
  player.gold = STARTING_GOLD;
  player.bench = emptySlots(BENCH_SLOTS);
  player.reserve = emptySlots(RESERVE_SLOTS);
  pack.pokemon.forEach((speciesId, idx) => {
    player.bench[idx] = { id: randomUUID(), speciesId, item: null, evoProgress: 0, move: null };
  });
  player.shop = createShop(room, player);
  player.shopLocked = false;
  player.ready = false;
  player.starterChosen = true;
  player.battleSeen = false;
  player.nextReady = false;
  if (activePlayers(room).every((p) => p.starterChosen)) room.status = 'prep';
}

function battleSlots(player) {
  return player.bench
    .filter(Boolean)
    .map((inst) => ({ speciesId: inst.speciesId, item: inst.item ?? null, move: inst.move ?? null }));
}

function dominantType(player) {
  const counts = new Map();
  for (const inst of player.bench ?? []) {
    if (!inst) continue;
    for (const type of SPECIES[inst.speciesId]?.types ?? []) {
      counts.set(type, (counts.get(type) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'normal';
}

function duelTrainer(room, enemy, label = 'Rival') {
  return {
    round: room.round,
    name: enemy?.name ?? 'Rival',
    sprite: enemy?.sprite ?? 'blue',
    theme: dominantType(enemy),
    tagline: `${label} · HP ${enemy?.hp ?? STARTING_HP}/${STARTING_HP}`,
    team: (enemy?.bench ?? []).filter(Boolean).map((inst) => inst.speciesId),
    rule: { id: 'rival_link_online', name: 'Rival Link Online', text: `Sala ${room.code} · ronda ${room.round}/${room.maxRounds}.` },
  };
}

function rivalDamage(round, survivors) {
  return Math.min(5, 1 + Math.floor(round / 3) + Math.max(0, survivors - 1));
}

function incomeFor(player, resultKey, round, itemBonus = 0) {
  const base = 4 + Math.floor((round + 1) / 3);
  const interest = Math.min(3, Math.floor(player.gold / 5));
  const winBonus = resultKey === 'win' ? 1 : resultKey === 'draw' ? 1 : 0;
  const comebackBonus = resultKey === 'lose' ? 2 : 0;
  const streakBonus = resultKey === 'win' ? Math.min(2, Math.max(0, player.streak - 1)) : 0;
  return {
    base,
    interest,
    winBonus,
    comebackBonus,
    streakBonus,
    itemBonus,
    total: base + interest + winBonus + comebackBonus + streakBonus + itemBonus,
  };
}

function matchWinner(room) {
  const alive = alivePlayers(room);
  if (alive.length <= 1) return alive[0]?.index ?? null;
  if (room.round < room.maxRounds) return undefined;

  const ranked = [...activePlayers(room)].sort((a, b) => {
    if (b.hp !== a.hp) return b.hp - a.hp;
    const bWins = b.results.filter((r) => r === 'win').length;
    const aWins = a.results.filter((r) => r === 'win').length;
    if (bWins !== aWins) return bWins - aWins;
    return a.index - b.index;
  });
  const [first, second] = ranked;
  if (!first) return null;
  const firstWins = first.results.filter((r) => r === 'win').length;
  const secondWins = second?.results.filter((r) => r === 'win').length ?? -1;
  if (second && first.hp === second.hp && firstWins === secondWins) return null;
  return first.index;
}

function duelResultKey(winnerIndex, playerIndex) {
  if (winnerIndex == null) return 'draw';
  return winnerIndex === playerIndex ? 'win' : 'lose';
}

function emptyRoundArray(room, fill = null) {
  return Array.from({ length: room.players.length }, () => fill);
}

function playerLabel(player) {
  return `J${player.index + 1}`;
}

function battleSeenComplete(room) {
  const byeSet = new Set(room.lastDuel?.byePlayers ?? []);
  const duelPlayers = new Set((room.lastDuel?.duels ?? []).flatMap((duel) => duel.players ?? []));
  return activePlayers(room)
    .filter((player) => player.hp > 0 && duelPlayers.has(player.index) && !byeSet.has(player.index))
    .every((player) => player.battleSeen);
}

function resolveBattle(room) {
  const alive = alivePlayers(room).sort((a, b) => a.index - b.index);
  if (alive.length <= 1) {
    room.matchWinnerIndex = alive[0]?.index ?? null;
    room.status = 'finished';
    return;
  }

  const queue = rotate(alive, room.round - 1);
  const duels = [];
  const byPlayer = {};
  const byePlayers = [];
  const aggregateKeys = emptyRoundArray(room);
  const aggregateHpLost = emptyRoundArray(room, 0);
  const aggregateIncome = emptyRoundArray(room);

  activePlayers(room).forEach((player) => {
    player.battleSeen = false;
    player.nextReady = false;
  });

  for (let i = 0; i < queue.length; i += 2) {
    const a = queue[i];
    const b = queue[i + 1];

    if (!b) {
      const income = adjustRankedIncome(a, incomeFor(a, 'bye', room.round, 0), 'bye', room.round);
      a.results[room.round - 1] = 'bye';
      a.gold += income.total;
      a.ready = false;
      aggregateKeys[a.index] = 'bye';
      aggregateIncome[a.index] = income;
      byePlayers.push(a.index);
      continue;
    }

    const seed = `${room.seed}:round-${room.round}:duel-${a.index}-${b.index}`;
    const battle = simulateRealtime(battleSlots(a), battleSlots(b), duelTrainer(room, b, playerLabel(b)), {
      seed,
      badges: [],
      ranked: { player: a, enemy: b },
    });
    const winnerIndex =
      battle.winner === 'player' ? a.index :
      battle.winner === 'enemy' ? b.index :
      null;
    const keyA = duelResultKey(winnerIndex, a.index);
    const keyB = duelResultKey(winnerIndex, b.index);
    const hpLost = emptyRoundArray(room, 0);
    if (winnerIndex === a.index) hpLost[b.index] = adjustRankedDamage(b, rivalDamage(room.round, battle.survivors?.player ?? 1), keyB);
    if (winnerIndex === b.index) hpLost[a.index] = adjustRankedDamage(a, rivalDamage(room.round, battle.survivors?.enemy ?? 1), keyA);

    const income = emptyRoundArray(room);
    income[a.index] = adjustRankedIncome(a, incomeFor(a, keyA, room.round, battle.playerBonusGold ?? battle.bonusGold ?? 0), keyA, room.round);
    income[b.index] = adjustRankedIncome(b, incomeFor(b, keyB, room.round, battle.enemyBonusGold ?? 0), keyB, room.round);

    [a, b].forEach((player) => {
      const resultKey = player.index === a.index ? keyA : keyB;
      player.hp = Math.max(0, player.hp - hpLost[player.index]);
      player.results[room.round - 1] = resultKey;
      if (resultKey === 'win') player.streak += 1;
      else player.streak = 0;
      if (resultKey === 'lose') player.losses += 1;
      player.gold += income[player.index].total;
      player.ready = false;
      aggregateKeys[player.index] = resultKey;
      aggregateHpLost[player.index] = hpLost[player.index];
      aggregateIncome[player.index] = income[player.index];
    });

    const duel = {
      id: `r${room.round}-${a.index}-${b.index}`,
      round: room.round,
      seed,
      players: [a.index, b.index],
      winnerIndex,
      resultKeyByPlayer: emptyRoundArray(room),
      hpLost,
      income,
      battle,
    };
    duel.resultKeyByPlayer[a.index] = keyA;
    duel.resultKeyByPlayer[b.index] = keyB;
    duels.push(duel);
    byPlayer[a.index] = duel;
    byPlayer[b.index] = duel;
  }

  const finalWinner = matchWinner(room);
  room.matchWinnerIndex = finalWinner;
  room.lastDuel = {
    round: room.round,
    seed: `${room.seed}:round-${room.round}`,
    duels,
    byPlayer,
    byePlayers,
    winnerIndex: duels.length === 1 && !byePlayers.length ? duels[0].winnerIndex : null,
    resultKeyByPlayer: aggregateKeys,
    hpLost: aggregateHpLost,
    income: aggregateIncome,
    matchOver: finalWinner !== undefined,
    matchWinnerIndex: finalWinner,
    battle: duels[0]?.battle ?? null,
  };
  room.status = duels.length ? 'battle' : 'result';
}

function maybeAdvanceRound(room) {
  if (!alivePlayers(room).every((p) => p.nextReady)) return;
  const finalWinner = matchWinner(room);
  if (finalWinner !== undefined) {
    room.matchWinnerIndex = finalWinner;
    room.status = 'finished';
    return;
  }
  room.round += 1;
  alivePlayers(room).forEach((player) => {
    player.ready = false;
    player.battleSeen = false;
    player.nextReady = false;
    player.shop = createShop(room, player);
    player.shopLocked = false;
  });
  room.status = 'prep';
}

async function handle(req, res) {
  if (req.method === 'OPTIONS') return json(res, 200, { ok: true });
  cleanRooms();
  const url = new URL(req.url, `http://${req.headers.host}`);
  const parts = url.pathname.split('/').filter(Boolean);

  if (req.method === 'GET' && url.pathname === '/health') return json(res, 200, { ok: true, rooms: rooms.size });

  if (req.method === 'POST' && url.pathname === '/api/rooms') {
    const body = await readJson(req);
    let code = roomCode();
    while (rooms.has(code)) code = roomCode();
    const room = {
      code,
      status: 'waiting',
      round: 1,
      maxRounds: RIVAL_MAX_ROUNDS,
      seed: `online-${Date.now()}-${code}`,
      rngStep: 0,
      players: emptySlots(MAX_ONLINE_PLAYERS),
      lastDuel: null,
      matchWinnerIndex: undefined,
      updatedAt: Date.now(),
    };
    room.players[0] = createPlayer(0, body.name, body.trainerId);
    rooms.set(code, room);
    return json(res, 200, { ok: true, playerIndex: 0, token: room.players[0].token, room: publicRoom(room) });
  }

  if (parts[0] === 'api' && parts[1] === 'rooms' && parts[2]) {
    const room = requireRoom(parts[2]);
    if (req.method === 'GET' && parts[3] === 'preview') {
      return json(res, 200, {
        ok: true,
        room: {
          code: room.code,
          status: room.status,
          maxPlayers: MAX_ONLINE_PLAYERS,
          takenTrainerIds: activePlayers(room).map((player) => player.trainerId),
          players: activePlayers(room).map((player) => ({
            index: player.index,
            name: player.name,
            trainerId: player.trainerId,
            generation: player.generation,
            region: player.region,
            sprite: player.sprite,
          })),
        },
      });
    }

    if (req.method === 'GET' && parts.length === 3) {
      const player = requirePlayer(room, url.searchParams.get('token'));
      player.connected = true;
      touch(room);
      return json(res, 200, { ok: true, playerIndex: player.index, room: publicRoom(room) });
    }

    if (req.method === 'POST' && parts[3] === 'join') {
      const body = await readJson(req);
      if (room.status !== 'waiting') throw Object.assign(new Error('room-already-started'), { status: 409 });
      const slot = room.players.findIndex((player) => !player);
      if (slot === -1) throw Object.assign(new Error('room-full'), { status: 409 });
      const trainer = resolveTrainer(body.trainerId, slot);
      if (activePlayers(room).some((player) => player.trainerId === trainer.id)) {
        throw Object.assign(new Error('trainer-taken'), { status: 409 });
      }
      room.players[slot] = createPlayer(slot, body.name, trainer.id);
      touch(room);
      return json(res, 200, { ok: true, playerIndex: slot, token: room.players[slot].token, room: publicRoom(room) });
    }

    const body = await readJson(req);
    const player = requirePlayer(room, body.token);

    if (req.method === 'POST' && parts[3] === 'start') {
      if (player.index !== 0) throw Object.assign(new Error('host-only'), { status: 403 });
      if (room.status !== 'waiting') throw Object.assign(new Error('room-already-started'), { status: 409 });
      if (activePlayers(room).length < 2) throw Object.assign(new Error('need-two-players'), { status: 409 });
      room.status = 'starter';
      touch(room);
      return json(res, 200, { ok: true, room: publicRoom(room) });
    }

    if (req.method === 'POST' && parts[3] === 'starter') {
      chooseStarter(room, player, body.packId);
      touch(room);
      return json(res, 200, { ok: true, room: publicRoom(room) });
    }

    if (req.method === 'POST' && parts[3] === 'snapshot') {
      applySnapshot(player, body.snapshot);
      touch(room);
      return json(res, 200, { ok: true, room: publicRoom(room) });
    }

    if (req.method === 'POST' && parts[3] === 'ready') {
      if (room.status !== 'prep') throw Object.assign(new Error('not-prep'), { status: 409 });
      if (player.hp <= 0) throw Object.assign(new Error('player-eliminated'), { status: 409 });
      applySnapshot(player, body.snapshot);
      player.ready = true;
      if (alivePlayers(room).every((p) => p.ready) && room.status === 'prep') resolveBattle(room);
      touch(room);
      return json(res, 200, { ok: true, room: publicRoom(room) });
    }

    if (req.method === 'POST' && parts[3] === 'battle-seen') {
      player.battleSeen = true;
      if (room.status === 'battle' && battleSeenComplete(room)) room.status = 'result';
      touch(room);
      return json(res, 200, { ok: true, room: publicRoom(room) });
    }

    if (req.method === 'POST' && parts[3] === 'next') {
      player.nextReady = true;
      maybeAdvanceRound(room);
      touch(room);
      return json(res, 200, { ok: true, room: publicRoom(room) });
    }
  }

  if (await serveClient(req, res, url)) return;

  return json(res, 404, { ok: false, error: 'not-found' });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((error) => {
    const status = error.status || (error.message === 'bad-json' ? 400 : 500);
    json(res, status, { ok: false, error: error.message || 'server-error' });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Rival Link server listening on http://0.0.0.0:${PORT}`);
  if (SERVE_CLIENT) console.log(`Serving Pokechess client from ${DIST_DIR}`);
});

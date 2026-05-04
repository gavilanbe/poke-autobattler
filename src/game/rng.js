// Tiny deterministic RNG for reproducible shops and battles.
// Accepts strings so a run can derive stable per-round battle seeds.

function hashSeed(seed) {
  const str = String(seed ?? 'coliseo');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seed) {
  let state = hashSeed(seed);
  return {
    seed,
    float() {
      state += 0x6D2B79F5;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(max) {
      return Math.floor(this.float() * max);
    },
    pick(arr) {
      return arr[this.int(arr.length)];
    },
  };
}

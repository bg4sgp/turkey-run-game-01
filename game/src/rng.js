// A tiny seeded random source (mulberry32). The game uses it for every
// random choice so that a screenshot scene with a fixed seed always
// renders the same frame.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random float in [low, high). */
export function randomRange(rng, low, high) {
  return low + rng() * (high - low);
}

/** Random integer in [low, high] inclusive. */
export function randomInt(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}

/** Pick one element of a non-empty array. */
export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

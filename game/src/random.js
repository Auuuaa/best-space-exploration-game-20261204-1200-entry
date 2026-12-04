// A small seeded generator (mulberry32): one seed always builds the same star
// system, so a scene staged with ?seed=N comes out the same every time.
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** One random value in [min, max). */
export function range(random, low, high) {
  return low + random() * (high - low);
}

/** One random entry from a list. */
export function pick(random, entries) {
  return entries[Math.floor(random() * entries.length)];
}

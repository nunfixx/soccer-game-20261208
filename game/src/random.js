// random.js — a tiny seeded generator (mulberry32) so screenshot states and
// the crowd look the same every run for a given seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an integer in [min, max] from a generator.
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

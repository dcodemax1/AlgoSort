/** Mulberry32 — deterministic PRNG for reproducible demos & share links. */
export function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  return (Math.floor(Math.random() * 0xffffffff) >>> 0) || 1;
}

export function seededArray(n, seed, min = 8, max = 100) {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, () => min + Math.floor(rnd() * (max - min)));
}

export function encodeShareState(state) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}

export function decodeShareState(raw) {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(raw))));
  } catch {
    return null;
  }
}

// Drawing primitives shared by all art.
export function r(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

// Deterministic random so tiles look the same every frame.
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export const blink = (ms, of = 3) => Math.floor(performance.now() / ms) % of === 0;
// A number from 0 to 1 that is always the same for tile (a, b) and seed s, and unlike its neighbours'.
export const hash = (a, b, s) => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(s, 1274126177)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

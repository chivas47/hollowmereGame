// Numbers that look random but are the same every time, for whatever must not change from one frame or day to the next:
// art, a day's wind, a tune (audio/music.js).

// A list of numbers from 0 to 1 for a seed: each call the next.
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// A number from 0 to 1 that is always the same for tile (a, b) and seed s, and unlike its neighbours'.
export const hash = (a, b, s) => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(s, 1274126177)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// 318: how a tame animal passes the time (data/beasts.js): it walks when it is walked, and in between grazes and chews,
// looks about, calls out or lies down. Whoever moves it (coop, barn, pen, pets, stable) keeps one of these beside its
// position, steps it once a frame and draws frameOf(). Looks only: no rule reads it, nothing is saved, and it rolls its
// own dice, so the balance bot's seeded runs stay as they were.
import { BEASTS, FRAMES, LIFE } from '../data/beasts.js';

let born = 1;
export const newLife = (seed = born++) => ({ does: 'stand', left: 0, gone: 0, clock: 0, seed: (seed * 7919 + 17) % 2147483647 || 1 });
export const roll = (a) => { a.seed = (a.seed * 16807) % 2147483647; return a.seed / 2147483647; };

function choose(a, kind, wait, late) {
  const w = { ...BEASTS[kind].does };
  if (late) w.rest *= LIFE.late.rest;
  if (wait < LIFE.settle) w.rest = 0;   // no lying down for a moment
  if (a.does === 'call') w.call = 0;
  let k = roll(a) * Object.values(w).reduce((n, v) => n + v, 0);
  a.does = Object.keys(w).find((d) => (k -= w[d]) < 0) || 'stand';
  const [from, to] = LIFE[a.does];
  a.left = from + roll(a) * (to - from);
}

// dt seconds of it. moved: px it was walked since the last step; near: you stand beside it, so it looks at you; wait:
// seconds until it moves on, if that is known; time: the minute of the day.
export function live(a, kind, dt, { moved = 0, near = false, wait = Infinity, time = 0 } = {}) {
  a.clock += dt;
  if (moved > 0) { a.does = 'walk'; a.gone += moved; return; }
  if (near && a.does !== 'rest') { a.does = 'look'; a.left = 0.4; return; }
  a.left -= dt;
  if (a.does === 'walk' || a.left <= 0) choose(a, kind, wait, time >= LIFE.late.from);
}

// Its frame on the sheet.
export function frameOf(a, kind) {
  if (a.does === 'walk') return FRAMES.walk[Math.floor(a.gone / BEASTS[kind].stride) % FRAMES.walk.length];
  if (a.does === 'feed') return FRAMES.feed[Math.floor(a.clock * LIFE.chew * 2) % FRAMES.feed.length];
  return FRAMES[a.does];
}

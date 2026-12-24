// 242: how a creature walks (data/gaits.js). Movement asks for its pace, drawing for its pose; both come from one
// place in one round, so the feet, the body and the ground covered cannot drift apart. The walk frame follows the
// distance walked, not the clock: a creature that stops stops its legs, a faster one steps faster, and a shape with
// more frames simply shows more of them.
import { GAITS, STRIDE, PUSH_FADE, PUSH_REACH } from '../data/gaits.js';
import { MONSTERS } from '../data/monsters.js';
import { MONSTERS as SHEET } from '../data/sprites.js';

const STEADY = { pace: 1, turn: 0 }, SETTLE = 0.12;   // s without moving before it stands: choosing a new way is not a stop
const walks = new WeakMap();   // creature -> { at: rounds walked, still: s it has not moved }; never saved, not shared by a copy
export const gaitOf = (m) => GAITS[MONSTERS[m.kind || 'slime']?.gait] || null;
const strideOf = (m) => (SHEET.kinds[m.kind]?.stride || STRIDE) * (m.scale || 1);

// Where in the gait's round share p (0 to 1) falls: the beat, the one before it, how far into it, the distance share done.
function beatAt(g, p) {
  const time = g.beats.reduce((n, b) => n + b.t, 0), way = g.beats.reduce((n, b) => n + b.go, 0);
  let t = p * time, gone = 0;
  for (let i = 0; i < g.beats.length; i++) {
    const b = g.beats[i];
    if (t < b.t || i === g.beats.length - 1) { const k = Math.min(1, t / b.t); return { b, before: g.beats.at(i - 1), k, gone: (gone + b.go * k) / way }; }
    t -= b.t; gone += b.go;
  }
}
// Rounds' worth of distance covered after `at` rounds of time.
const covered = (g, at) => Math.floor(at) + beatAt(g, at - Math.floor(at)).gone;

// One step in time. moving: it means to go somewhere. Returns pace, what its speed is multiplied by over these dt
// seconds (exact over the step, so the average holds at any frame rate), and turn, radians off its heading.
export function walk(m, moving, dt) {
  const g = gaitOf(m);
  if (!g) return STEADY;
  let w = walks.get(m);
  if (!w) walks.set(m, w = { at: 0, still: 1 });
  if (!moving || !(m.speed > 0) || !(dt > 0)) { w.still += dt; if (w.still > SETTLE) w.at = 0; return STEADY; }
  w.still = 0;
  const step = dt * m.speed / ((g.strides || 1) * strideOf(m)), from = covered(g, w.at);
  w.at += step;
  return { pace: (covered(g, w.at) - from) / step, turn: (g.veer || 0) * Math.sin(w.at * Math.PI) };
}

// How it stands now, for drawing: cycle, how far through the art's walk cycle (0 to 1; 0, the first frame, is
// standing), and lean, px the top of its body is ahead of its feet. null: no gait, the art plays by the clock.
export function pose(m) {
  const g = gaitOf(m);
  if (!g) return null;
  const w = walks.get(m);
  if (!w || w.still > SETTLE) return { cycle: 0, lean: 0 };
  const { b, before, k, gone } = beatAt(g, w.at - Math.floor(w.at)), from = before.lean || 0;
  const shake = b.shake ? (Math.floor(w.at * 40) % 2 ? b.shake : -b.shake) : 0;
  return { cycle: (gone * (g.strides || 1)) % 1, lean: from + ((b.lean || 0) - from) * k + shake };
}

// How long a wandering creature stands when it gets where it was going, in s (0: it goes straight on).
export function rest(m, random = Math.random) {
  const idle = gaitOf(m)?.idle;
  return idle && random() < idle.chance ? idle.time[0] + random() * (idle.time[1] - idle.time[0]) : 0;
}

// A push of k px/s over dt seconds: how far it carries (px, signed) and what is left of it.
export function push(k, dt) {
  const left = k * Math.exp(-PUSH_FADE * dt);
  return { px: (k - left) / PUSH_REACH, left: Math.abs(left) < 1 ? 0 : left };
}

// 242: how a creature walks (data/gaits.js). Movement asks for its pace, drawing for its pose; both come from one
// place in one round, so the feet, the body and the ground covered cannot drift apart. The walk frame follows the
// distance walked, not the clock: a creature that stops stops its legs, a faster one steps faster, and a shape with
// more frames simply shows more of them.
import { GAITS, STRIDE, OWN, PUSH_FADE, PUSH_REACH } from '../data/gaits.js';
import { MONSTERS } from '../data/monsters.js';
import { MONSTERS as SHEET } from '../data/sprites.js';

const STEADY = { pace: 1, turn: 0, stomp: false }, SETTLE = 0.12;   // s without moving before it stands: choosing a new way is not a stop
const walks = new WeakMap();   // creature -> { at: rounds walked, still: s it has not moved, own: how long its steps are }; never saved, not shared by a copy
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
// 243: how far off its heading it goes at `at`, in radians: its veer, one side a round, and the beat's own aim.
const turnAt = (g, at) => (g.veer || 0) * Math.sin(at * Math.PI) + (beatAt(g, at - Math.floor(at)).b.aim || 0);
// 243: the share of the ground it covers that takes it where it is going: 1 in a straight line, less the more it bends.
// Worked out once for each gait over its two sides, so a gait's bends can be edited without touching anyone's speed.
const kept = new WeakMap();
function keep(g) {
  if (!kept.has(g)) {
    let sum = 0; const n = 400;
    for (let i = 0; i < n; i++) sum += (covered(g, (i + 1) * 2 / n) - covered(g, i * 2 / n)) * Math.cos(turnAt(g, (i + 0.5) * 2 / n));
    kept.set(g, sum / 2);
  }
  return kept.get(g);
}
// Feet brought down hard by `at` (beats marked stomp, at their ends).
function stomps(g, at) {
  const time = g.beats.reduce((n, b) => n + b.t, 0), p = (at - Math.floor(at)) * time;
  let t = 0, past = 0, all = 0;
  for (const b of g.beats) { t += b.t; if (b.stomp) { all++; if (t <= p) past++; } }
  return Math.floor(at) * all + past;
}

// One step in time. moving: it means to go somewhere. Returns pace, what its speed is multiplied by over these dt
// seconds (exact over the step, so the average holds at any frame rate), turn, radians off its heading, and stomp,
// whether a foot came down hard.
export function walk(m, moving, dt) {
  const g = gaitOf(m);
  if (!g) return STEADY;
  let w = walks.get(m);
  if (!w) walks.set(m, w = { at: g.air ? Math.random() * 2 : 0, still: 1, own: 1 + (Math.random() * 2 - 1) * OWN });
  if (!(m.speed > 0) || !(dt > 0)) return STEADY;
  const way = keep(g), step = dt * m.speed / ((g.strides || 1) * strideOf(m) * w.own * way), was = w.at;
  if (!moving) { w.still += dt; if (g.air) w.at += step; else if (w.still > SETTLE) w.at = 0; return STEADY; }
  w.still = 0; w.at += step;
  let on = 0, side = 0;   // 243: the ground covered in this step, in quarters, each its own way: a slow frame can span a stop and a turn
  for (let i = 0; i < 4; i++) {
    const a = was + step * i / 4, b = a + step / 4, go = covered(g, b) - covered(g, a), turn = turnAt(g, (a + b) / 2);
    on += go * Math.cos(turn); side += go * Math.sin(turn);
  }
  return { pace: Math.hypot(on, side) / step / way, turn: Math.atan2(side, on), stomp: stomps(g, w.at) > stomps(g, was) };
}

// How it stands now, for drawing: cycle, how far through the art's walk cycle (0 to 1; 0, the first frame, is
// standing; null in the air: the art plays by the clock), lean, px the top of its body is ahead of its feet, and rise,
// px it is above its usual height. null: no gait, the art plays by the clock.
export function pose(m) {
  const g = gaitOf(m);
  if (!g) return null;
  const w = walks.get(m);
  if (!w || (!g.air && w.still > SETTLE)) return { cycle: g.air ? null : 0, lean: 0, rise: 0 };
  const { b, before, k, gone } = beatAt(g, w.at - Math.floor(w.at)), ease = (part) => (before[part] || 0) + ((b[part] || 0) - (before[part] || 0)) * k;
  const shake = b.shake ? (Math.floor(w.at * 40) % 2 ? b.shake : -b.shake) : 0;
  return { cycle: g.air ? null : (gone * (g.strides || 1)) % 1, lean: ease('lean') + shake, rise: ease('rise') };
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

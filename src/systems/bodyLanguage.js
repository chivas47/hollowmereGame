// 134f: body language (data/bodyLanguage.js). Idles while standing still, turning to a farmer close by, a wave the
// first time each day, benches on a break. systems/npcs.js runs and draws it; this file holds the rules and the
// little state they need (in memory only: a reload starts every idle afresh and they wave again).
import { T } from '../core/constants.js';
import { MAPS, SOLID } from '../data/maps.js';
import { SEATS } from '../data/seats.js';
import { IDLE, IDLE_WEIGHTS, NOTICE, BENCH, BREATH, SHIFT } from '../data/bodyLanguage.js';
import { bearing } from '../data/personality.js';
import { rng } from '../render/pixel.js';

const roll = rng(0xb0d1);

// The idles a neighbour can do at this clock hour, each with its weight. ctx: what holds for them now: { cold, snow,
// hot, tired } (a kind's `when`; tired lets a yawn come at any hour), and `not`: kinds left out.
export function idlesFor(id, hour, ctx = {}) {
  const w = { ...IDLE_WEIGHTS, ...bearing(id).idle };
  return Object.entries(w).filter(([k, n]) => {
    const kind = IDLE.kinds[k];
    if (!(n > 0) || !kind || ctx.not?.includes(k) || (kind.when && !ctx[kind.when])) return false;
    return !kind.hours || (hour >= kind.hours[0] && hour < kind.hours[1]) || (k === 'yawn' && ctx.tired);
  });
}
// One of them, from a roll in [0, 1).
export function pickIdle(id, hour, r, ctx = {}) {
  const list = idlesFor(id, hour, ctx), total = list.reduce((s, [, n]) => s + n, 0);
  let at = r * total;
  for (const [k, n] of list) if ((at -= n) < 0) return k;
  return list.at(-1)?.[0] || null;
}

const idles = new Map();   // id -> { kind, t, next, still, lean, hold }
// The idle on a neighbour now: { kind, k (0 to 1 through it) } or null.
export function idleOf(id) {
  const s = idles.get(id);
  return s?.kind ? { kind: s.kind, k: s.t / IDLE.kinds[s.kind].dur } : null;
}
// Their weight now: -1 over the left foot, 1 the right, 0 square (a pixel of the top rows, render/sprites.js).
export const leanOf = (id) => idles.get(id)?.lean || 0;
const span = ([lo, hi]) => lo + roll() * (hi - lo);
// Each frame, for each neighbour: still (can idle now) or not (an idle stops, and the next waits a fresh gap).
// ctx: as idlesFor, plus `every` to space them differently (you: PLAYER_IDLE).
export function tickIdle(id, still, dt, hour, ctx = {}) {
  let s = idles.get(id);
  const every = ctx.every || IDLE.every;
  if (!s) idles.set(id, (s = { kind: null, t: 0, next: span(every) * roll(), still: 0, lean: 0, hold: 0 }));
  if (!still) { Object.assign(s, { kind: null, still: 0, lean: 0, hold: 0 }); s.next = Math.max(s.next, 1 + roll() * 2); return; }
  if ((s.still += dt) >= SHIFT.after && (s.hold -= dt) <= 0) {   // over one foot, then the other, or square again
    const ways = [-1, 0, 1].filter((w) => w !== s.lean);
    s.lean = ways[Math.floor(roll() * ways.length)]; s.hold = span(SHIFT.hold);
  }
  if (s.kind) { if ((s.t += dt) >= IDLE.kinds[s.kind].dur) { s.kind = null; s.next = span(every); } return; }
  if ((s.next -= dt) <= 0) { s.kind = pickIdle(id, hour, roll(), ctx); s.t = 0; if (!s.kind) s.next = span(every); }
}
// A breath out now (1) or in (0), for someone standing still. seed: theirs, so a crowd breathes out of step; t: seconds.
export function breathOf(seed, t) {
  const frac = (x) => x - Math.floor(x), period = BREATH.every[0] + frac(seed * 0.618) * (BREATH.every[1] - BREATH.every[0]);
  return frac(t / period + frac(seed * 0.377)) < BREATH.out ? 1 : 0;
}
export const clearIdles = () => idles.clear();

// Which way to face to look at a point from another (tile coordinates), the longer axis first.
export function faceToward(a, b) {
  const dx = b.tx - a.tx, dy = b.ty - a.ty;
  if (!dx && !dy) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}
// Whether a farmer is close enough to turn to (tiles, the larger of the two distances).
export const within = (a, b, n) => Math.max(Math.abs(a.tx - b.tx), Math.abs(a.ty - b.ty)) <= n;

// Waves: id -> the day they last waved by sight.
const waved = new Map();
export function shouldWave(id, day, met, near, talkedToday) {
  if (!met || talkedToday || !near || waved.get(id) === day) return false;
  waved.set(id, day);
  return true;
}
export const nearToWave = (a, b) => within(a, b, NOTICE.wave);
export const nearToTurn = (a, b) => within(a, b, NOTICE.near);

// Benches on a map: { tx, ty, dir, at: [x, y] the tile they sit down from, x, y: where they sit (feet, pixels) }.
const benchCache = new Map();
export function benchesOn(mapId) {
  if (benchCache.has(mapId)) return benchCache.get(mapId);
  const out = [], grid = MAPS[mapId]?.grid || [];
  grid.forEach((row, ty) => [...row].forEach((ch, tx) => {
    const dir = SEATS.tiles[ch];
    if (!dir) return;
    const front = dir === 'down' ? [tx, ty + 1] : dir === 'right' ? [tx + 1, ty] : [tx - 1, ty];   // sat down from in front,
    const at = [front, [tx - 1, ty], [tx + 1, ty], [tx, ty + 1], [tx, ty - 1]].find(([x, y]) => { const t = grid[y]?.[x]; return t !== undefined && !SOLID.has(t); });   // or the side
    if (!at) return;
    const side = dir === 'down' ? 0 : (dir === 'right' ? 1 : -1) * SEATS.side;   // as systems/seats.js sits you
    out.push({ tx, ty, dir, at, x: tx * T + T / 2 + side, y: ty * T + 12 + SEATS.drop });
  }));
  benchCache.set(mapId, out);
  return out;
}
// The nearest bench within reach of a tile that nobody holds (taken: a Set of "tx,ty").
export function benchNear(mapId, [x, y], taken) {
  let best = null, bd = Infinity;
  for (const b of benchesOn(mapId)) {
    const d = Math.abs(b.at[0] - x) + Math.abs(b.at[1] - y);
    if (d <= BENCH.reach && d < bd && !taken.has(`${b.tx},${b.ty}`)) { best = b; bd = d; }
  }
  return best;
}
// Whether this stop is a break: seeded by who, the day and the stop, so it is the same after a reload.
export const breakHere = (id, day, stop) => rng(hashOf(`${id}:${day}:${stop}`))() < bearing(id).sit;
export const sitFor = (id, day, stop) => BENCH.sit[0] + rng(hashOf(`${id}:${day}:${stop}:s`))() * (BENCH.sit[1] - BENCH.sit[0]);
function hashOf(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

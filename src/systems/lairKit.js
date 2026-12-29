// Roadmap 263: the registry of guardians' fights and what they are built with (docs/MINES.md, Lairs). Each boss's fight
// is one module in systems/lairs/ that calls defineLair(kind, impl) with its numbers and words in data/lairs.js; the
// engine (systems/lairs.js) runs it wherever that boss is spawned. impl, every part optional but attack:
//   attack(F, f)      its own attack, on data/lairs.js move's clock; f: the farmer it is after
//   update(F, dt)     every frame of the fight
//   use(F, p)         a farmer worked piece p by hand (it is ready): do what it does and return true, or say why not and
//                     return false (it is not spent)
//   step(F, p, f)     a farmer walked onto flat piece p (it is ready); true spends it
//   bump(F, at)       the boss ran into something solid (a charger)
//   slain(F, event)   another creature fell in the fight
//   opened(F), closed(F)   the boss was just thrown open; it is back on its guard
// F, the fight: { m: the boss, kind, map, stage (1 to 3), D: its data at this stage, t: seconds so far, pieces, timers, own: the module's own state }.
import { CRASH, RAGE } from '../data/lairs.js';
import { G, mapNow } from '../core/game.js';
import { MAPS, SOLID } from '../data/maps.js';
import { T } from '../core/constants.js';
import { emit, retile } from '../core/events.js';
import { TILE } from '../data/tiles.js';
import { slimes } from './monsters.js';
import { hurtPlayer, hurtPartner } from './health.js';
import { creatureDamage } from './difficulty.js';
import { apply, remove, has } from './status/index.js';

const LAIR = {};
export function defineLair(kind, impl) { LAIR[kind] = impl; }
export const lairOf = (kind) => LAIR[kind] || null;

// ---- who is there ----
export const farmersOn = (map) => [G.S, G.P2].filter((f) => f && (f.map ?? mapNow()) === map);
export const nearest = (map, x, y) => farmersOn(map).reduce((a, b) => (!a || Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a), null);
export const mid = (p) => ({ x: p.x * T + 8, y: p.y * T + 8 });   // the middle of a piece's tile, px
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const solidPx = (map, x, y) => { const t = MAPS[map].grid[Math.floor(y / T)]?.[Math.floor(x / T)]; return t === undefined || SOLID.has(t); };

// ---- shapes on the ground, px: { circle: [x, y, r] }, { line: [x0, y0, x1, y1, half] } or { rect: [x0, y0, x1, y1] } ----
export function inside(s, { x, y }) {
  if (s.circle) return Math.hypot(x - s.circle[0], y - s.circle[1]) <= s.circle[2];
  if (s.rect) return x >= s.rect[0] && x <= s.rect[2] && y >= s.rect[1] && y <= s.rect[3];
  const [x0, y0, x1, y1, half] = s.line, vx = x1 - x0, vy = y1 - y0, k = Math.max(0, Math.min(1, ((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(x - x0 - vx * k, y - y0 - vy * k) <= half;
}

// ---- marks: ground that shows where a blow will land, then lands it ----
// mark(F, o): o.shape; warn: seconds shown first; dmg: a share of the boss's own blow (0: none), type (data/damage.js);
// look: how it is drawn (render/lairArt.js LOOKS); land(k): as it lands; then it stays `stay` seconds, hurting stayDmg
// (whoever is in it, as often as they can be hurt) and giving `status`; during(k, dt): each frame it stays; keep: it
// lands though the boss was thrown open meanwhile (the room's own, not the boss's); jet: it leaves the boss's art where that says (295: render/lairArt.js drawJet);
// spares(f): whom it passes over though they stand in it; aim(k): moves its shape while it is on its way, until `lock` seconds before it lands (321).
export const marks = [];
export function mark(F, o) {
  const k = { F, t: o.warn || 0, of: o.warn || 0.001, down: false, type: 'physical', look: 'dust', dmg: 0, stay: 0, stayDmg: 0, ...o };
  marks.push(k);
  return k;
}
export function hurtIn(F, shape, share, type = 'physical', spares = null) {
  if (share <= 0) return;
  for (const f of farmersOn(F.map)) if (inside(shape, f) && !spares?.(f)) hit(F, f, share, type);
}
export function hit(F, f, share, type = 'physical', from = F.m) { (f === G.P2 ? hurtPartner : hurtPlayer)(creatureDamage(F.m.dmg * share), from.x, from.y, { type }); }
// 295: the room a guardian fights in, read off its map: rows: for each row of tiles, the px its floor reaches from and to
// ([0, 0]: none); box: round all of it; wide: the rows that run (nearly) its whole width, from and to in px. A shape's
// `room` (rows) keeps a blow across the room off its walls, whatever the room's shape (render/lairArt.js spans).
export function roomOf(map) {
  const rows = MAPS[map].grid.map((row) => { const f = [...row].map((v, x) => (SOLID.has(v) ? -1 : x)).filter((x) => x >= 0); return f.length ? [f[0] * T, (f.at(-1) + 1) * T] : [0, 0]; });
  const width = ([a, b]) => b - a, most = Math.max(...rows.map(width)), span = (test) => { const ys = rows.flatMap((r, y) => (test(r) ? [y] : [])); return [ys[0] * T, (ys.at(-1) + 1) * T]; };
  const floor = rows.filter(width), [y0, y1] = span(width);
  return { rows, box: [Math.min(...floor.map((r) => r[0])), y0, Math.max(...floor.map((r) => r[1])), y1], wide: span((r) => width(r) >= most * 0.75) };
}
export function runMarks(dt) {
  for (const k of [...marks]) {
    if (!marks.includes(k)) continue;   // a mark that landed took it away
    k.t -= dt;
    if (!k.down) {
      if (k.t > (k.lock || 0)) k.aim?.(k);
      if (k.t > 0) continue;
      k.down = true; k.t = k.stay;
      hurtIn(k.F, k.shape, k.dmg, k.type, k.spares);
      k.land?.(k);
    } else {
      k.during?.(k, dt);
      hurtIn(k.F, k.shape, k.stayDmg, k.type, k.spares);
      if (k.status) for (const f of farmersOn(k.F.map)) if (f === G.S && inside(k.shape, f)) apply('player', k.status, { source: 'lair' });
    }
    if (k.t <= 0) lift(k);
  }
}
export function lift(k) { const i = marks.indexOf(k); if (i >= 0) marks.splice(i, 1); }
export const liftAll = (F, test = () => true) => { for (const k of marks.filter((o) => o.F === F && test(o))) lift(k); };

// ---- the boss: on its guard, or thrown open ----
export const isOpen = (F) => has(F.m, 'lairopen');
// Throws the boss open for `secs`: what it was doing stops, its marks not yet landed go, and it stands there taking
// more from every blow; what was thrown at it hurts (CRASH). False when it already is (one opening never runs into the next).
export function throwOpen(F, secs) {
  const m = F.m;
  if (isOpen(F)) return false;
  remove(m, 'lairguard');
  apply(m, 'lairopen', { duration: secs, source: 'lair' });
  Object.assign(m, { still: 0, lift: 0, cs: undefined, bs: undefined, kx: 0, ky: 0 });
  F.timers.length = 0; F.was = true;
  const dmg = Math.min(m.hp - 1, m.maxHp * CRASH);
  if (dmg > 0) { m.hp -= dmg; m.hurt = 0.25; emit('monster:hit', { x: m.x, y: m.y, dmg, crit: false, kx: 0, ky: 0, kind: m.kind, color: m.color, blade: false }); }
  liftAll(F, (k) => !k.down && !k.keep);
  F.left = secs;
  F.opens = (F.opens || 0) + 1;
  lairOf(F.kind).opened?.(F);
  emit('boss:open', { kind: F.kind, x: m.x, y: m.y, secs });
  return true;
}
// The boss stands where it is for `secs` (an attack that roots it: it does not touch you meanwhile).
export const hold = (F, secs) => { F.m.still = Math.max(F.m.still || 0, secs); F.m.kx = F.m.ky = 0; };
// fn in `secs` seconds, unless it is thrown open or falls first.
export const later = (F, secs, fn) => F.timers.push({ t: secs, fn });
export function runTimers(F, dt) { for (const k of [...F.timers]) if ((k.t -= dt) <= 0 && F.timers.includes(k)) { F.timers.splice(F.timers.indexOf(k), 1); k.fn(); } }
// The attack clock (F.next, F.D.move.every): true when an attack is due, and it starts again, quicker for one in a rage.
export function due(F, dt, raging) {
  if ((F.next -= dt) > 0) return false;
  F.next = F.D.move.every * (raging ? RAGE : 1);
  return true;
}

// 264: fn(0), then fn(1) to fn(n - 1), each `gap` seconds after the last: how an attack grows with the stages.
export const volley = (F, n, gap, fn) => { fn(0); for (let i = 1; i < n; i++) later(F, i * gap, () => fn(i)); };

// ---- the room's pieces ----
export const spend = (F, p) => { for (const q of F.D.piece.shared ? F.pieces : [p]) q.rest = F.D.piece.rest; };
export const ready = (p) => p.rest <= 0;

// 355: pieces that come and go while it is fought (data/lairs.js piece.loose). setPiece stands one on a tile and minds what
// was under it; takePiece puts the floor back. Whoever still holds a piece that was taken finds it never ready again.
export const DROP = 0.35;   // seconds one takes to come down
export const tileOfPiece = (P) => (P.flat ? TILE.lairPlate : TILE.lairPiece);
export function setPiece(map, P, x, y) {
  const g = MAPS[map].grid, p = { x, y, rest: 0, drop: 0, under: g[y][x] };
  g[y][x] = tileOfPiece(P);
  return p;
}
export function takePiece(map, pieces, p) {
  const i = pieces.indexOf(p);
  if (i < 0) return;
  pieces.splice(i, 1); p.rest = Infinity;
  MAPS[map].grid[p.y][p.x] = p.under; retile(map, [[p.x, p.y]]);
}
// Lets a new piece down near (x, y) px: on open floor with a way round it, clear of the other pieces, of every farmer and
// creature, and of what must stay free. Null when there is no such place, or the boss has no room here.
export function letDown(F, x, y) {
  const P = F.D.piece, L = P.loose;
  if (!L || !F.homely) return null;
  const g = MAPS[F.map].grid, there = farmersOn(F.map), tiles = (a, b, o) => Math.hypot(a * T + 8 - o.x, b * T + 8 - o.y) / T, spots = [];
  const whole = F.pieces.filter(ready), old = whole.length < L.most ? null   // the one to go: the furthest from any farmer
    : whole.reduce((a, b) => (Math.min(...there.map((f) => dist(mid(b), f))) > Math.min(...there.map((f) => dist(mid(a), f))) ? b : a));
  for (let b = 1; b < g.length - 1; b++) for (let a = 1; a < g[b].length - 1; a++) {
    const d = tiles(a, b, { x, y });
    if (d < L.near[0] || d > L.near[1]) continue;
    if ([-1, 0, 1].some((j) => [-1, 0, 1].some((i) => SOLID.has(g[b + j][a + i])))) continue;
    if (F.pieces.some((p) => p !== old && Math.hypot(p.x - a, p.y - b) < L.apart) || L.keep.some(([i, j]) => Math.max(Math.abs(i - a), Math.abs(j - b)) < 2)) continue;
    if (there.some((f) => tiles(a, b, f) < L.off) || slimes.some((m) => tiles(a, b, m) < 1.5)) continue;
    spots.push([a, b]);
  }
  if (!spots.length) return null;
  if (old) takePiece(F.map, F.pieces, old);
  const [a, b] = spots[Math.floor(Math.random() * spots.length)], p = setPiece(F.map, P, a, b);
  p.drop = DROP; F.pieces.push(p); retile(F.map, [[a, b]]);
  return p;
}

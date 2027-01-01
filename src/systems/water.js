// Water (v102): ripples that drift, glints on sunny days, rain rings, and reflections of whatever stands at the bank.
// Drawn only, never saved. Ripples cost two small rects a water tile; reflections redraw only the entities near water.
import { light } from '../core/pace.js';
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on } from '../core/events.js';
import { addLayer, addUpdater, collectEntities } from '../core/registry.js';
import { today } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { visible, inSight } from '../render/views.js';
import { PAL } from '../data/seasons.js';
import { ICE } from '../data/fish.js';
import { underSky, seasonIn } from '../data/weather.js';
import { WATER } from '../data/atmosphere.js';
import { SPRING, MURK_RIPPLE } from '../render/banks.js';   // 215
import { wetTile, openWater, isPond, pondRipple, flowOf, rocksOf } from '../render/ponds.js';   // 227
import { seaRuns } from '../render/sea.js';   // 233
import { r } from '../render/pixel.js';
import { rng } from '../core/random.js';
import { TILE } from '../data/tiles.js';


// The water of each map: its tiles and the pixel rows it covers (the clip path is made on first draw). Rebuilt when the world changes.
let waters = {};
on('world:changed', (ids) => { if (ids == null) waters = {}; else for (const id of [].concat(ids)) delete waters[id]; });   // 307: the others keep theirs
// 312: a tile that became water, or stopped being it (a tussock sunk); any other change leaves the water as it is.
on('tiles:changed', ({ map, tiles }) => { const wd = waters[map]; if (wd && tiles.some(([x, y]) => (MAPS[map].grid[y][x] === TILE.water) !== wd.tiles.some((t) => t.x === x && t.y === y))) delete waters[map]; });
on('game:reset', () => { waters = {}; mirrors.clear(); });
// 426: the water by where it begins: each unbroken stretch going south, [x, top, end) in tiles, northmost top first. What is
// laid over water (a dock, a footbridge, a tussock) does not break it.
export function runsOf(grid) {
  const out = [];
  for (let x = 0; x < (grid[0]?.length || 0); x++) for (let y = 0; y < grid.length; y++) {
    if (grid[y][x] !== TILE.water) continue;
    const top = y; while (y < grid.length && wetTile(grid[y][x])) y++;
    out.push([x, top, y]);
  }
  return out.sort((a, b) => a[1] - b[1]);
}
// How many of them, from the first, mirror what stands with its foot at world y: the water must begin at its own bank,
// not past a path or an island's other shore.
export const mirroredIn = (runs, foot) => { let n = 0; while (n < runs.length && runs[n][1] * T <= foot + WATER.bank * T) n++; return n; };
function waterOf(mapId) {
  if (waters[mapId]) return waters[mapId];
  const grid = MAPS[mapId]?.grid || [], tiles = [], springs = [], rows = new Set(), R = rng(31 + (MAPS[mapId]?.salt || 0));
  grid.forEach((row, y) => [...row].forEach((t, x) => {
    if (t === SPRING) springs.push({ x, y, seed: R() * 100 });
    if (t !== TILE.water) return;
    tiles.push({ x, y, seed: R() * 100, glint: R() < WATER.glints / 100, flow: flowOf(mapId, x, y) });
    rows.add(y);
  }));
  const ys = [...rows];
  return (waters[mapId] = { runs: runsOf(grid), tiles, springs, path: null, banks: new Map(), rows: ys.sort((a, b) => a - b), top: Math.min(...ys) * T, bottom: (Math.max(...ys) + 1) * T });
}
const still = () => today().season === 'Winter' && mapNow() in ICE;   // v163: every water that freezes
const wet = () => G.S.weather === 'rain' || G.S.weather === 'storm';

// ---- Rain rings ----
const rings = [];
addUpdater((dt) => {
  for (let i = rings.length - 1; i >= 0; i--) if ((rings[i].t += dt) >= WATER.rings.life) rings.splice(i, 1);
  const wd = waterOf(mapNow());
  if (!wd.tiles.length || !wet() || !underSky(mapNow()) || still()) return;
  let n = WATER.rings.perSecond * dt * (G.S.weather === 'storm' ? 2 : 1);
  for (; n > 0 && rings.length < WATER.rings.max; n--) {
    if (n < 1 && Math.random() > n) break;
    const tile = wd.tiles[(Math.random() * wd.tiles.length) | 0];
    rings.push({ x: tile.x * T + 3 + ((Math.random() * 10) | 0), y: tile.y * T + 3 + ((Math.random() * 10) | 0), t: 0 });
  }
});

// ---- Reflections: entities near the water, mirrored about their feet into an offscreen canvas, copied back in
// two-pixel strips that sway, clipped to the water ----
// 307: both as large as the view, not the map, and only of the water and the entities it shows.
// 368: the mirrored picture is drawn anew every second frame, a farmer's view each its own; the strips sway in every one. It is a
// little larger than the view, so it still covers it when the camera has moved on in between.
const SPARE = 12;   // px round the view
const mirrors = new Map();   // whose view -> { cv, map, x, y (the world px at its corner), old: used once already }
// 227: what is open water to draw on: a round pond or pool by its own shape, any other water by its tiles.
const round = () => !!(MAPS[mapNow()].ponds || MAPS[mapNow()].pool || MAPS[mapNow()].sea);
function pathOf(wd) {
  if (wd.path) return wd.path;
  const id = mapNow(), path = (wd.path = new Path2D());
  if (round()) for (const [x, y, n] of openWater(id)) path.rect(x, y, n, 1);
  if (MAPS[id].sea) { for (const [x, y, n] of seaRuns(id, 1.5, Infinity, true)) path.rect(x, y, n, 1); return path; }   // 233: the sea by its own shore
  for (const { x, y } of wd.tiles) if (!MAPS[id].pool && !isPond(id, x, y)) path.rect(x * T, y * T, T, T);
  return path;
}
const bankPath = (wd, n) => {   // the water of the first n runs, kept
  let p = wd.banks.get(n);
  if (!p) { wd.banks.set(n, (p = new Path2D())); for (const [x, a, b] of wd.runs.slice(0, n)) p.rect(x * T, a * T, T, (b - a) * T); }
  return p;
};
function mirrorOf(wd, rows) {
  const v = visible(), map = mapNow(), who = G.drawing?.who || 'you', w = Math.ceil(v.w) + 2 * SPARE, h = Math.ceil(v.h) + 2 * SPARE;
  let m = mirrors.get(who);
  if (!m) mirrors.set(who, (m = { cv: document.createElement('canvas'), old: true }));
  // a strip sways a pixel past the edge
  const covers = m.map === map && m.cv.width === w && m.cv.height === h && v.x - 1 >= m.x && v.x + v.w + 1 <= m.x + w && v.y >= m.y && v.y + v.h <= m.y + h;
  if (covers && !m.old) { m.old = true; return m; }
  if (m.cv.width !== w || m.cv.height !== h) Object.assign(m.cv, { width: w, height: h });
  const top = rows[0] * T, bottom = (rows.at(-1) + 1) * T, o = m.cv.getContext('2d');
  Object.assign(m, { map, x: Math.floor(v.x) - SPARE, y: Math.floor(v.y) - SPARE, old: false });
  const near = (G.drawing?.entities || collectEntities()).filter((e) => e.y > top - WATER.bank * T && e.y < bottom).map((e) => [e, mirroredIn(wd.runs, e.y)]);   // a frame has them gathered already
  m.any = near.length > 0;
  o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, w, h); o.imageSmoothingEnabled = false; o.translate(-m.x, -m.y);
  for (const [e, n] of near) { o.save(); if (n < wd.runs.length) o.clip(bankPath(wd, n)); o.translate(0, 2 * e.y); o.scale(1, -1); e.draw(o); o.restore(); }
  return m;
}
// The strips that sway alike, one after another, are one: [y, h, dx], world px, two px or more high.
export function swayRuns(rows, from, to, t, calm) {
  const out = [];
  for (const ty of rows) for (let y = ty * T; y < (ty + 1) * T; y += 2) {
    if (y + 2 <= from || y >= to) continue;
    const dx = calm ? 0 : Math.round(Math.sin(t * 2.2 + y * 0.45) * WATER.wobble) + 0, last = out.at(-1);
    if (last && last[2] === dx && last[0] + last[1] === y) last[1] += 2; else out.push([y, 2, dx]);
  }
  return out;
}
function reflect(c, wd, t, calm) {
  const v = visible(), rows = wd.rows.filter((ty) => (ty + 1) * T > v.y - 2 && ty * T < v.y + v.h + 2);
  if (!rows.length) return;
  const m = mirrorOf(wd, rows);
  if (!m.any) return;
  c.save(); c.clip(pathOf(wd)); c.globalAlpha = calm ? WATER.reflectIce : WATER.reflect;
  for (const [y, h, dx] of swayRuns(rows, Math.max(v.y, m.y), Math.min(v.y + v.h, m.y + m.cv.height), t, calm)) c.drawImage(m.cv, 0, y - m.y, m.cv.width, h, m.x + dx, y, m.cv.width, h);
  c.restore();
}

// ---- Ripples and glints ----
function ripples(c, wd, t) {
  const ink = MAPS[mapNow()].theme === 'sewer' ? MURK_RIPPLE : pondRipple(mapNow()) || PAL[seasonIn(mapNow(), today().season)].ripple, sun = G.S.weather === 'sun' && underSky(mapNow()) && G.S.time >= WATER.glintFrom && G.S.time < WATER.glintTo;
  const n = light() ? 1 : WATER.ripples;
  for (const tile of wd.tiles) {
    const X = tile.x * T, Y = tile.y * T;
    if (!inSight(X - 4, Y, X + T + 4, Y + T)) continue;
    const flow = tile.flow;   // 336: each tile its own way, round the bends
    for (let i = 0; i < n; i++) {
      const ph = (t / WATER.period + tile.seed + i * 0.5) % 1, a = Math.sin(ph * Math.PI);   // fades in and out
      if (a < 0.15) continue;
      const k = (tile.seed * 7 + i * 5) | 0, len = 3 + (k % 3);
      if (flow) {   // 335: a streak carried along by the stream, in another line each time
        const lane = ((Math.floor(t / WATER.period + tile.seed + i * 0.5) * 7 + k) * 5) % T, go = Math.round((ph - 0.5) * WATER.period * WATER.stream), [fx, fy] = flow;
        const x = X + (fx ? 3 + fx * go : lane), y = Y + (fy ? 3 + fy * go : lane);
        if (MAPS[mapNow()].grid[Math.floor(y / T)]?.[Math.floor(x / T)] !== TILE.water) continue;   // under a bridge, or off the map
        c.globalAlpha = a * 0.75; r(c, x, y, fx ? len + 4 : 1, fy ? len + 4 : 1, ink); continue;
      }
      const x = X + 2 + ((k * 3) % (T - len - 4)) + Math.round(Math.sin(t * 0.9 + tile.seed) * WATER.drift);
      c.globalAlpha = a * 0.8; r(c, x, Y + 3 + ((k * 5 + i * 6) % 10), len, 1, ink);
    }
    if (sun && tile.glint) {
      const g = Math.sin(t * 3 + tile.seed * 5);
      if (g > 0.6) { c.globalAlpha = (g - 0.6) * 2.5; const gx = X + 4 + ((tile.seed * 3) | 0) % 8, gy = Y + 4 + ((tile.seed * 11) | 0) % 8; r(c, gx, gy, 1, 1, '#ffffff'); r(c, gx - 1, gy, 3, 1, 'rgba(255,255,255,.5)'); r(c, gx, gy - 1, 1, 3, 'rgba(255,255,255,.5)'); }
    }
  }
  c.globalAlpha = 1;
}

// 335: the wake below a rock in a stream: two lines of foam, never still.
function wakes(c, t) {
  for (const [x, y, a] of rocksOf(mapNow())) {
    if (!inSight(x - 20, y - 20, x + 20, y + 20)) continue;
    const [fx, fy] = flowOf(mapNow(), Math.floor(x / T), Math.floor(y / T));
    for (const side of [-1, 1]) for (let k = 0; k < 9; k++) {
      if ((((k - Math.floor(t * WATER.stream)) % 5) + 5) % 5 > 2) continue;
      const on = a + k, off = side * Math.round(a * 0.55 + k * 0.22);
      c.globalAlpha = 0.75 * (1 - k / 10); r(c, Math.round(x + fx * on + fy * off), Math.round(y + fy * on + fx * off + 1), 1, 1, '#e8f4f8');
    }
  }
  c.globalAlpha = 1;
}

function drawRings(c) {
  for (const g of rings) {
    const k = g.t / WATER.rings.life, d = 1 + Math.round(k * 3), col = `rgba(220,236,250,${(1 - k) * 0.8})`;
    r(c, g.x - d, g.y, 1, 1, col); r(c, g.x + d, g.y, 1, 1, col); r(c, g.x - d + 1, g.y - 1, 2 * d - 1, 1, col); r(c, g.x - d + 1, g.y + 1, 2 * d - 1, 1, col);
  }
}

// 215: a hot spring's steam: a puff off each of its tiles in turn, rising, drifting and thinning out.
addLayer(11, (c) => {
  const S = WATER.steam, t = performance.now() / 1000;
  for (const { x, y, seed } of waterOf(mapNow()).springs) {
    const k = (t / S.life + seed) % 1, s = 2 + Math.round(k * 2), X = x * T + 7 + Math.round(Math.sin(t * 0.8 + seed) * 2 + k * 4), Y = y * T + 8 - Math.round(k * S.rise);
    c.globalAlpha = S.alpha * Math.sin(k * Math.PI);
    for (const [a, b, m] of [[0, 0, s], [-s, 1, s - 1], [s - 1, -1, s - 2]]) for (let j = -m; j <= m; j++) {   // three soft lobes
      const w = Math.round(Math.sqrt(m * m + m - j * j)); r(c, X + a - w, Y + b + j, w * 2 + 1, 1, '#ffffff');
    }
  }
  c.globalAlpha = 1;
});

addLayer(6, (c) => {
  const wd = waterOf(mapNow());
  if (!wd.tiles.length) return;
  const t = performance.now() / 1000, calm = still();
  if (!light()) reflect(c, wd, t, calm);
  if (round()) { c.save(); c.clip(pathOf(wd)); }   // 227: nothing ripples over a round bank
  if (!calm) { ripples(c, wd, t); wakes(c, t); }
  drawRings(c);
  if (round()) c.restore();
});

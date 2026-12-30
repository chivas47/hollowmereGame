// Roadmap 179: shadows on the ground, the lighting engine's (docs/ARCHITECTURE.md "Lighting"). The art draws none.
// Whatever stands is a caster (data/casters.js): an entity carries one as its `shadow` (core/registry.js addEntities),
// a layer's standing things register with addCasters, and the trees, rocks and set-pieces painted into a map's
// picture are read off its grid. Each caster has a soft pool under it; each light brighter than the dark round it
// (the same lights and darks the light pass draws, systems/lighting.js litNow) throws a soft shadow away from it,
// longer the farther the light, as dark as the light it hides. No sun: by day only the pools show; at night the
// street lamps, in a cave the torches, the crystals and the light you carry. Drawn only; nothing is saved.
import { light } from '../core/pace.js';
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addLayer, addStill, collectCasters } from '../core/registry.js';
import { on } from '../core/events.js';
import { MAPS, sizeOf } from '../data/maps.js';
import { SHADOW, SHADOW_Z, strengthAt } from '../data/lighting.js';
import { CASTERS, tileCastersOf, pieceCaster } from '../data/casters.js';
import { litNow, lightsNow, darksNow } from './lighting.js';
import { memoGrid } from '../core/tilekey.js';
import { drawShadows, drawPool, bakeShadows } from '../render/lighting.js';

// A caster of kind (data/casters.js CASTERS) standing with its feet at (x, y), for an entity's `shadow`.
export function casterOf(kind, x, y, more) {
  const k = CASTERS[kind];
  return { x: x + (k.dx || 0), y: y + (k.dy || 0), w: k.w, h: k.h, a: k.a ?? 1, ...more };
}

// How much of a field (systems/lightspread.js) reaches world point (x, y): 0 to 1; no field: all of it.
export function fieldAt(f, x, y) {
  if (!f) return 1;
  const i = Math.floor((x - f.x) / f.cell), j = Math.floor((y - f.y) / f.cell);
  return i < 0 || j < 0 || i >= f.cols || j >= f.rows ? 0 : f.v[j * f.cols + i];
}
// How much light L (resolved, systems/lighting.js lightsNow) lifts the dark at (x, y): 0 to 1.
export function liftAt(L, x, y) {
  const power = L.cut || L.glow?.a || 0, r = L.r * (L.size || 1);
  if (power <= 0 || r <= 0) return 0;
  const k = strengthAt(L.shape, Math.hypot(x - L.x, y - L.y) / r);
  return k > 0 ? Math.min(1, power * (L.now ?? 1) * k * fieldAt(L.field, x, y)) : 0;
}
// How dark the place is at (x, y) before any light (darks as systems/lighting.js darksNow gives them).
export function darkAt(darks, x, y) {
  let a = 0;
  for (const d of darks) if (!d.px || (x >= d.px[0] && y >= d.px[1] && x < d.px[0] + d.px[2] && y < d.px[1] + d.px[3])) a = Math.max(a, d.alpha);
  return a;
}
// The shadows lights throw from caster s: up to SHADOW.most, strongest first: [{ ux, uy (unit, away from the light),
// len (px), a }]. A light at its feet is its own (the light round you) and throws none.
export function castsOf(s, lights, darks) {
  const dark = darkAt(darks, s.x, s.y);
  if (dark <= 0.004) return [];
  const out = [];
  for (const L of lights) {
    if (L.casts === false) continue;
    const dx = s.x - L.x, dy = s.y - L.y, d = Math.hypot(dx, dy);
    if (d < SHADOW.self || d > L.r * (L.size || 1)) continue;
    const lift = liftAt(L, s.x, s.y);
    if (lift < SHADOW.least) continue;
    const len = s.h * Math.max(SHADOW.short, Math.min(SHADOW.long, d / SHADOW.near));
    // Behind the caster the ground loses this light: it is left as dark as if the light were not there. The shadow is
    // laid before the light pass darkens the world by dark * (1 - lift), so it takes off the share that light gave.
    const blocked = (dark * lift) / (1 - dark + dark * lift);
    out.push({ ux: dx / d, uy: dy / d, len, a: SHADOW.cast * blocked });
  }
  out.sort((p, q) => q.a - p.a);
  return out.length > SHADOW.most ? out.slice(0, SHADOW.most) : out;
}

// 304: what stands in a room without ever moving, though it is drawn among everyone (systems/roomPictures.js): fn() -> its
// casters. They count as the picture's own, so their pools are painted into it and the shadows lamps throw from them are
// laid once, not worked out each frame. Say world:changed with the map's id when they change.
const standing = new Map();
export const addStanding = (mapId, fn) => standing.set(mapId, fn);

// The casters painted into map's picture on tiles (a list of [x, y]; null: the whole map): its trees, rocks and
// set-pieces (a piece stands on its bottom row's tiles), read straight off its grid.
function castersOn(mapId, tiles) {
  const map = MAPS[mapId], table = tileCastersOf(map), grid = map?.grid, out = [];
  if (!grid) return out;
  const one = (tx, ty) => { const k = table?.[grid[ty]?.[tx]]; if (k) out.push({ x: tx * T + 8, y: ty * T + k.dy, w: k.w, h: k.h, sw: k.sw, sh: k.sh, a: 1, still: true }); };
  if (tiles) for (const [tx, ty] of tiles) one(tx, ty);
  else for (let ty = 0; ty < grid.length; ty++) for (let tx = 0; tx < grid[ty].length; tx++) one(tx, ty);
  const only = tiles && new Set(tiles.map(([x, y]) => x + ',' + y));
  for (const p of map.pieces || []) if (!only || only.has(`${p.x + Math.floor(p.w / 2)},${p.y + p.h - 1}`)) out.push({ ...pieceCaster(p, T), a: 1 });
  for (const s of standing.get(mapId)?.() || []) out.push({ ...s, sw: s.w, sh: s.h, still: true });
  return out;
}
// The casters of map mapId's picture, kept until its grid changes (for the shadows lights throw from them).
export const stillCasters = (mapId) => memoGrid(mapId, 'casters', () => castersOn(mapId, null));
// Paints the pools of the casters on tiles (null: the whole map) into map mapId's picture g, under their art
// (render/renderer.js paint, and its patch of a few tiles: read from the grid as it is now).
addStill(({ g, mapId, tiles }) => { for (const s of castersOn(mapId, tiles)) drawPool(g, s); });

// What still casters throw from lights that never move is the same every frame: it is laid once on a canvas as large as
// the map and kept until the map's grid changes, the dark changes or a fixed light appears that it lacks (a brazier
// lit). A flame's flicker is left out of it. Lights that move (yours) and everything that moves are worked out each
// frame.
const bakes = (L) => L.fixed && L.casts !== false;
const keyOf = (L) => `${L.x},${L.y},${L.r},${L.cut},${L.glow?.a ?? 0}`;
const baked = new Map();   // mapId -> { casters, darkSig, keys, cv }, least recently used first
function bakeOf(mapId, lit) {
  const casters = stillCasters(mapId);
  if (!casters.length) return null;
  const darkSig = lit.darks.map((d) => `${Math.round(d.alpha * 64)}${d.px ? ':' + d.px.join(',') : ''}${d.deep ? 'd' : ''}`).join('|');
  let b = baked.get(mapId);
  if (b && b.casters === casters && b.darkSig === darkSig && lit.lights.every((L) => !bakes(L) || b.keys.has(keyOf(L)))) {
    baked.delete(mapId); baked.set(mapId, b);
    return b;
  }
  const { w, h } = sizeOf(mapId), whole = { ...lit.ctx, view: { x: 0, y: 0, w: w * T, h: h * T } };
  const all = lightsNow(whole).filter(bakes), darks = darksNow(whole), items = [];
  const steady = all.map((L) => ({ ...L, now: 1, size: 1 }));
  for (const s of casters) { const casts = castsOf(s, steady, darks); if (casts.length) items.push({ ...s, pool: 0, casts }); }
  b = { casters, darkSig, keys: new Set(all.map(keyOf)), cv: items.length ? bakeShadows(w * T, h * T, items) : null };
  baked.delete(mapId); baked.set(mapId, b);
  if (baked.size > 3) baked.delete(baked.keys().next().value);
  return b;
}
on('game:reset', () => baked.clear());

// The shadow pass, over the ground and under the tree crowns and everyone (data/lighting.js SHADOW_Z).
addLayer(SHADOW_Z, (c) => {
  const mapId = mapNow();
  if (!MAPS[mapId]) return;
  const lit = litNow(), { ctx, darks, lights } = lit, v = ctx.view, items = [], plain = light();   // 308: light graphics: pools, and what still things throw from lamps
  const seen = (s) => { const m = s.h * SHADOW.long + s.w; return s.x + m > v.x && s.x - m < v.x + v.w && s.y + m > v.y && s.y - m < v.y + v.h; };
  const add = (s) => { if (seen(s)) items.push({ ...s, pool: SHADOW.pool * (s.a ?? 1), casts: plain ? [] : castsOf(s, lights, darks) }); };
  for (const e of G.drawing?.entities || []) {
    const sh = e.shadow;
    if (Array.isArray(sh)) sh.forEach(add); else if (sh) add(sh);
  }
  for (const s of collectCasters()) add(s);
  const moving = plain ? [] : lights.filter((L) => !bakes(L) && L.casts !== false);
  if (moving.length) {
    for (const s of stillCasters(mapId)) {
      if (!seen(s)) continue;
      const casts = castsOf(s, moving, darks);
      if (casts.length) items.push({ ...s, pool: 0, casts });
    }
  }
  const b = lights.some(bakes) ? bakeOf(mapId, lit) : null;
  drawShadows(c, v, G.drawing?.who || 'you', items, b?.cv || null);
});

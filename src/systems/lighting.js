// The lighting engine (docs/ARCHITECTURE.md "Lighting"). Systems say what is dark and what gives light with
// addDark and addLight (core/registry.js); this file gathers them for each view once a frame, works out each
// light's strength, size and how far it spreads past the walls (systems/lightspread.js), and draws them in one pass
// at LIGHT_Z (render/lighting.js). Drawn only.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on } from '../core/events.js';
import { addLayer, addArrival, collectDarks, collectLights } from '../core/registry.js';
import { MAPS, sizeOf } from '../data/maps.js';
import { LIGHT } from '../data/atmosphere.js';
import { SANITY } from '../data/sanity.js';
import { LIGHT_Z, WALLS, SPREAD, SHAPES, flicker, wobble } from '../data/lighting.js';
import { openPoint, spread } from './lightspread.js';
import { visible } from '../render/views.js';
import { drain } from '../core/slices.js';
import { drawLighting, dropStamps, stampSteps } from '../render/lighting.js';

// v72: the light of the hour (data/atmosphere.js LIGHT), blended between its keyframes; roadmap 138b: on to dawn.
export function lightAt(minute) {
  const time = Math.min(minute, SANITY.dawn), k = LIGHT.findIndex((f) => f[0] > time);
  const [a, b] = k <= 0 ? [LIGHT[LIGHT.length - 1], LIGHT[LIGHT.length - 1]] : [LIGHT[k - 1], LIGHT[k]];
  const f = b[0] === a[0] ? 0 : (time - a[0]) / (b[0] - a[0]), mix = (i) => Math.round(a[i] + (b[i] - a[i]) * f);
  return { time, rgb: `${mix(1)},${mix(2)},${mix(3)}`, alpha: a[4] + (b[4] - a[4]) * f };
}

// ---- Walls, per map: rebuilt when its grid is replaced or one of its tiles changes ----
const walls = new Map();   // mapId -> { grid, ver, blocks, rim, sig, id }
const vers = new Map();
let nextId = 1;
const bump = (id) => { vers.set(id, (vers.get(id) || 0) + 1); };
on('tiles:changed', ({ map }) => bump(map));
const forgetAll = () => { walls.clear(); memos.clear(); fields.clear(); dropStamps(); };
on('world:changed', (ids) => { if (ids == null) forgetAll(); else for (const id of [].concat(ids)) bump(id); });
on('game:reset', forgetAll);
function wallsOf(mapId) {
  const map = MAPS[mapId], rule = map && WALLS[map.base];
  if (!rule || !map.grid?.length) return null;
  const ver = vers.get(mapId) || 0;
  let w = walls.get(mapId);
  if (!w || w.grid !== map.grid || w.ver !== ver) {
    const blocks = new Set(rule.block), sig = map.grid.map((row) => Array.from(row, (t) => (blocks.has(t) ? 1 : 0)).join('')).join('/');
    // A tile changed but no wall did (a rock mined, lava cooled): every light keeps how it spreads, and its stamp.
    const same = w && w.grid === map.grid && w.sig === sig;
    w = { grid: map.grid, ver, blocks, rim: rule.rim, sig, id: same ? w.id : nextId++ };
    walls.set(mapId, w);
  }
  return w;
}

// A value worked out from a map's grid (its lights, its lit braziers), kept until the grid is replaced or one of its
// tiles changes: memoGrid(mapId, name, (grid) => value).
const memos = new Map();   // mapId + name -> { grid, ver, value }
export function memoGrid(mapId, name, fn) {
  const grid = MAPS[mapId]?.grid, ver = vers.get(mapId) || 0, key = mapId + '|' + name;
  if (!grid) return fn(null);
  let m = memos.get(key);
  if (!m || m.grid !== grid || m.ver !== ver) memos.set(key, (m = { grid, ver, value: fn(grid) }));
  return m.value;
}

// ---- How far each light spreads past the walls (systems/lightspread.js), kept by place ----
// A light that never moves spreads from its own point; one that moves (yours) from the middle of the tile it is in,
// so it is worked out again only when it crosses into another tile (data/lighting.js SPREAD.step).
const fields = new Map();   // key -> field, least recently used first
const FIELDS = 400;
function fieldOf(mapId, L) {
  if (!L.walls) return null;
  const w = wallsOf(mapId);
  if (!w) return null;
  const at = openPoint(w.grid, w.blocks, L.x, L.y, T);
  if (!at) return null;   // walled in: lit as if open
  const q = SPREAD.step, ox = L.fixed ? Math.round(at.x) : Math.floor(at.x / q) * q + q / 2, oy = L.fixed ? Math.round(at.y) : Math.floor(at.y / q) * q + q / 2;
  const key = `${w.id}|${ox},${oy}|${L.reach}`;
  let f = fields.get(key);
  if (f) { fields.delete(key); fields.set(key, f); return f; }
  f = { key, ...spread(w.grid, w.blocks, ox, oy, L.reach + SPREAD.step, { T, cells: SPREAD.cells, bend: SPREAD.bend, rim: w.rim }) };
  fields.set(key, f);
  if (fields.size > FIELDS) fields.delete(fields.keys().next().value);
  return f;
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
const ctxNow = () => {
  const mapId = mapNow();
  return { mapId, map: MAPS[mapId], view: visible(), viewer: G.view || me(), t: now(), minute: G.S.time };
};

// What lights the map being drawn now, each light resolved: now (strength), size (its wobble), reach (px it can
// touch), field (how far it spreads past the walls, when walls stop it) and stampKey (its masked look is kept, when it
// never moves). Lights out of view are left out.
export const lightsNow = (ctx = ctxNow()) => drain(lightSteps(ctx));
function* lightSteps(ctx) {   // 312: a light at a time (core/slices.js)
  const v = ctx.view, out = [];
  for (const L0 of collectLights(ctx)) {
    const glowR = L0.glow ? L0.glow.r ?? L0.r : 0, wob = L0.wobble ? 1 + L0.wobble * 1.75 : 1;
    const span = Math.max(L0.r, glowR, L0.beam ? glowR * 3.4 : 0) * wob;
    const [x0, y0, x1, y1] = L0.bed?.box || [L0.x - span, L0.y - span, L0.x + span, L0.y + span];   // 308: a bed's lights come and go together
    if (x1 < v.x || x0 > v.x + v.w || y1 < v.y || y0 > v.y + v.h) continue;
    let reachPx = Math.max(L0.r, glowR) * wob;
    if (!L0.fixed) reachPx = Math.min(reachPx, Math.hypot(Math.max(L0.x - v.x, v.x + v.w - L0.x), Math.max(L0.y - v.y, v.y + v.h - L0.y)) + 8);   // a moving light's shadows only as far as the view shows
    const L = { ...L0, shape: L0.shape || SHAPES.linear, cut: L0.cut || 0, now: flicker(L0, ctx.t), size: wobble(L0, ctx.t), reach: Math.ceil(reachPx / (L0.fixed ? 4 : 32)) * (L0.fixed ? 4 : 32) };   // a moving light's in coarse steps, so walking does not change it
    const f = fieldOf(ctx.mapId, L);
    if (f) { L.field = f; if (L.fixed) L.stampKey = `${f.key}|${L.x},${L.y},${L.r},${L.cut > 0}|${L.shape.join(';')}|${L.glow ? `${L.glow.rgb},${glowR},${(L.glow.shape || L.shape).join(';')}` : ''}`; }
    out.push(L);
    yield;
  }
  return out;
}

// What darkens the map being drawn now, with px: its rect in world px (none: the whole view). One dark covers a
// map at a time; a second one would double the dark, so it is reported once and left out.
let warned = false;
export function darksNow(ctx = ctxNow()) {
  const out = [];
  let whole = false;
  for (const d of collectDarks(ctx)) {
    if (!(d.alpha > 0.004)) continue;
    if (!d.rect) {
      if (whole) { if (!warned) { warned = true; console.error('Two systems darken the same map; the second is left out.', d); } continue; }
      whole = true;
      out.push(d);
    } else {
      const [x0, y0, x1, y1] = d.rect;
      out.push({ ...d, px: [x0 * T, y0 * T, (x1 - x0 + 1) * T, (y1 - y0 + 1) * T] });
    }
  }
  return out;
}

// What darkens and lights the view being drawn, worked out once a frame and kept on it (render/renderer.js makes a
// fresh view each frame), so the shadows (systems/castshadows.js, under everyone) and the light pass (over them)
// agree. Outside a frame (a test, a check) it is worked out each call.
export function litNow() {
  const v = G.drawing;
  if (v?.lit) return v.lit;
  const ctx = ctxNow(), lit = { ctx, darks: ctx.map ? darksNow(ctx) : [], lights: ctx.map ? lightsNow(ctx) : [] };
  if (v) v.lit = lit;
  return lit;
}

// 308: the lights as they are drawn: each bed's (data/lighting.js) as one light, its parts, painted once at their middling
// strength (render/lighting.js bedSteps), rising and falling together by half as much as each did alone.
export function bedded(lights, t) {
  const beds = new Map(), out = [];
  for (const L of lights) {
    if (!L.bed || !L.stampKey) { out.push(L); continue; }
    const b = beds.get(L.bed.id);
    if (b) { b.parts.push(L); continue; }
    const bed = { x: L.x, y: L.y, parts: [L], field: L.field, cut: 1, glow: { a: 1 }, size: 1, now: flicker({ ...L, flick: (L.flick || 0) / 2 }, t), pierce: L.pierce };
    beds.set(L.bed.id, bed); out.push(bed);
  }
  for (const b of beds.values()) b.stampKey = 'bed|' + b.parts.map((L) => `${L.stampKey}|${L.cut}|${L.glow?.a}`).join('+');
  return out;
}

// 312: how far every light of a map you arrive on spreads (the still shadows ask for the whole map's:
// systems/castshadows.js), and the stamps of those in view.
addArrival(function* () {
  const ctx = ctxNow(), { w, h } = sizeOf(ctx.mapId);
  yield* lightSteps({ ...ctx, view: { x: 0, y: 0, w: w * T, h: h * T } });
  for (const L of bedded(yield* lightSteps(ctx), ctx.t)) if (L.stampKey) { yield* stampSteps(L); yield; }
});

// The one light pass.
addLayer(LIGHT_Z, (c) => {
  const { ctx, darks, lights } = litNow();
  if (!darks.length && !lights.length) return;
  drawLighting(c, ctx.view, G.drawing?.who || 'you', darks, bedded(lights, ctx.t));
});

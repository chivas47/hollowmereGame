// The lighting engine (docs/ARCHITECTURE.md "Lighting"). Systems say what is dark and what gives light with
// addDark and addLight (core/registry.js); this file gathers them for each view once a frame, works out each
// light's strength, size and shadows, and draws them in one pass at LIGHT_Z (render/lighting.js). It also casts the
// sun's shadows outdoors (castShadows, called by render/renderer.js before it draws everyone). Drawn only.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on } from '../core/events.js';
import { addLayer, collectDarks, collectLights } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { LIGHT } from '../data/atmosphere.js';
import { SANITY } from '../data/sanity.js';
import { underSky } from '../data/weather.js';
import { LIGHT_Z, SHADOWS, SHAPES, flicker, wobble, sunShadow } from '../data/lighting.js';
import { edgesOf, openPoint, reach } from './shadowcast.js';
import { visible } from '../render/views.js';
import { drawLighting, drawCasts, dropStamps } from '../render/lighting.js';

// v72: the light of the hour (data/atmosphere.js LIGHT), blended between its keyframes; roadmap 138b: on to dawn.
export function lightAt(minute) {
  const time = Math.min(minute, SANITY.dawn), k = LIGHT.findIndex((f) => f[0] > time);
  const [a, b] = k <= 0 ? [LIGHT[LIGHT.length - 1], LIGHT[LIGHT.length - 1]] : [LIGHT[k - 1], LIGHT[k]];
  const f = b[0] === a[0] ? 0 : (time - a[0]) / (b[0] - a[0]), mix = (i) => Math.round(a[i] + (b[i] - a[i]) * f);
  return { time, rgb: `${mix(1)},${mix(2)},${mix(3)}`, alpha: a[4] + (b[4] - a[4]) * f };
}

// Open air: a map without a roof, or a cave floor under the sky (the Peak). The Dunes are always clear.
export const openAir = (id) => !!MAPS[id] && (!MAPS[id].base || !!MAPS[id].sky);
const weatherAt = (id) => (underSky(id) ? G.S.weather : 'sun');

// ---- Walls, per map: rebuilt when its grid is replaced or one of its tiles changes ----
const walls = new Map();   // mapId -> { grid, ver, edges, blocks, rim, id }
const vers = new Map();
let nextId = 1;
const bump = (id) => { vers.set(id, (vers.get(id) || 0) + 1); };
on('tiles:changed', ({ map }) => bump(map));
const forgetAll = () => { walls.clear(); memos.clear(); regions.clear(); dropStamps(); };
on('world:changed', (ids) => { if (ids == null) forgetAll(); else for (const id of [].concat(ids)) bump(id); });
on('game:reset', forgetAll);
function wallsOf(mapId) {
  const map = MAPS[mapId], rule = map && SHADOWS[map.base];
  if (!rule || !map.grid?.length) return null;
  const ver = vers.get(mapId) || 0;
  let w = walls.get(mapId);
  if (!w || w.grid !== map.grid || w.ver !== ver) {
    const blocks = new Set(rule.block), edges = edgesOf(map.grid, blocks, T), sig = edges.map((e) => `${e.x1},${e.y1},${e.x2},${e.y2},${e.wx},${e.wy}`).join(';');
    // A tile changed but no wall did (a rock mined, lava cooled): every light keeps its shadows and stamps.
    const same = w && w.grid === map.grid && w.sig === sig;
    w = { grid: map.grid, ver, blocks, rim: rule.rim, edges, sig, id: same ? w.id : nextId++ };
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

// ---- Where each light reaches: a Path2D of its polygon and the wall tiles it lights, kept by place ----
const regions = new Map();   // key -> Path2D, least recently used first
const REGIONS = 600;
function regionOf(mapId, L) {
  if (!L.shadows || typeof Path2D === 'undefined') return null;
  const w = wallsOf(mapId);
  if (!w) return null;
  const at = openPoint(w.grid, w.blocks, L.x, L.y, T);
  if (!at) return null;   // walled in: lit as if open
  const ox = Math.round(at.x), oy = Math.round(at.y), key = `${w.id}|${ox},${oy}|${L.reach}`;
  let p = regions.get(key);
  if (p) { regions.delete(key); regions.set(key, p); return { path: p, key }; }
  const { poly, cells } = reach(w.edges, ox, oy, L.reach, { grid: w.grid, rim: w.rim, T });
  p = new Path2D();
  for (let i = 0; i < poly.length; i += 2) (i ? p.lineTo : p.moveTo).call(p, poly[i], poly[i + 1]);
  p.closePath();
  for (const [tx, ty] of cells) p.rect(tx * T, ty * T, T, T);
  regions.set(key, p);
  if (regions.size > REGIONS) regions.delete(regions.keys().next().value);
  return { path: p, key };
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
const ctxNow = () => {
  const mapId = mapNow();
  return { mapId, map: MAPS[mapId], view: visible(), viewer: G.view || G.S, t: now(), minute: G.S.time };
};

// What lights the map being drawn now, each light resolved: now (strength), size (its wobble), reach (px its region
// covers), region (a Path2D, when walls stop it) and stampKey (kept, when it never moves). Lights out of view are left out.
export function lightsNow(ctx = ctxNow()) {
  const v = ctx.view, out = [];
  for (const L0 of collectLights(ctx)) {
    const glowR = L0.glow ? L0.glow.r ?? L0.r : 0, wob = L0.wobble ? 1 + L0.wobble * 1.75 : 1;
    const span = Math.max(L0.r, glowR, L0.beam ? glowR * 3.4 : 0) * wob;
    if (L0.x + span < v.x || L0.x - span > v.x + v.w || L0.y + span < v.y || L0.y - span > v.y + v.h) continue;
    let reachPx = Math.max(L0.r, glowR) * wob;
    if (!L0.fixed) reachPx = Math.min(reachPx, Math.hypot(Math.max(L0.x - v.x, v.x + v.w - L0.x), Math.max(L0.y - v.y, v.y + v.h - L0.y)) + 8);   // a moving light's shadows only as far as the view shows
    const L = { ...L0, shape: L0.shape || SHAPES.linear, cut: L0.cut || 0, now: flicker(L0, ctx.t), size: wobble(L0, ctx.t), reach: Math.ceil(reachPx / 4) * 4 };
    const reg = regionOf(ctx.mapId, L);
    if (reg) { L.region = reg.path; if (L.fixed) L.stampKey = `${reg.key}|${L.x},${L.y},${L.r},${L.cut > 0}|${L.shape.join(';')}|${L.glow ? `${L.glow.rgb},${glowR},${(L.glow.shape || L.shape).join(';')}` : ''}`; }
    out.push(L);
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

// The one light pass.
addLayer(LIGHT_Z, (c) => {
  const ctx = ctxNow();
  if (!ctx.map) return;
  const darks = darksNow(ctx), lights = lightsNow(ctx);
  if (!darks.length && !lights.length) return;
  drawLighting(c, ctx.view, G.drawing?.who || 'you', darks, lights);
});

// The sun's shadows under everyone outdoors that casts one (an entity's cast: { x, w, h }, its feet at its y).
export function castShadows(c, entities) {
  const id = mapNow();
  if (!openAir(id)) return;
  const sun = sunShadow(G.S.time, weatherAt(id));
  if (!sun) return;
  const casters = [];
  for (const e of entities) if (e.cast) casters.push({ x: e.cast.x, y: e.y, w: e.cast.w, h: e.cast.h });
  drawCasts(c, visible(), casters, sun);
}

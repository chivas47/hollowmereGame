// v302: the world in motion. Things drawn once into a map's cached background (render/renderer.js) that read
// better moving get a small animated layer over it, on the map you are on only: smoke from chimneys, the fountain's
// water, the mill's sails, the clock tower's hands (the time of day), rings on the fish pond, sprinklers at work in
// the morning, surf on the sand. (Lamps flicker through the lighting engine: data/atmosphere.js NIGHT_LIGHTS.) Drawn only, never saved.
import { seaRuns } from '../render/sea.js';
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addLayer } from '../core/registry.js';
import { on } from '../core/events.js';
import { today } from '../core/time.js';
import { PIER, SEA_ROCK, BOAT_TILE } from '../data/beach.js';
import { MAPS, landKey } from '../data/maps.js';
import { NIGHT_LIGHTS } from '../data/atmosphere.js';
import { PLACEABLES, sprinklerTiles } from '../data/crafting.js';
import { r, rng } from '../render/pixel.js';
import { stamped } from '../render/stamp.js';
import { marksOf, onBuilding } from '../render/buildings.js';
import { parsePlaceKey } from './world.js';
import { lean } from './wind.js';
import { isPond } from '../render/ponds.js';
import { litBuildings, ownerOf } from './nightlights.js';
import { homeNow } from './npcs.js';
import { cold } from './villageWeather.js';
import { SMOKE } from '../data/villageWeather.js';
import { TILE } from '../data/tiles.js';
import { inPond } from '../data/ponds.js';

const now = () => performance.now() / 1000;
const winter = () => today().season === 'Winter';
const wet = () => ['rain', 'storm'].includes(G.S.weather);
// ---- Chimney smoke, from the top of the chimney marked in the building's art (art/README.md) ----
const HEARTHS = ['house', 'cottage', 'lodge', 'boathouse'];
// The smithy's forge burns while it works; homes light the fire in the morning and evening, all day when it is cold.
function smoking(kind) {
  const t = G.S.time;
  if (kind === 'smithy') return t >= 6 * 60 && t < 18 * 60;
  if (kind === 'tavern') return t >= 9 * 60;   // 348: Hob cooks from the morning until the last guest is out
  return ['Autumn', 'Winter'].includes(today().season) || wet() || t < 9 * 60 || t >= 17 * 60;
}
addLayer(62, (c) => {
  const t = now();
  for (const o of MAPS[mapNow()]?.objects || []) {
    const kind = ['smithy', 'tavern'].includes(o.kind) ? o.kind : HEARTHS.includes(o.art) ? o.art : null, at = kind && marksOf(o).smoke;
    if (!at || !smoking(kind)) continue;
    const owner = ownerOf(mapNow(), o);
    if (owner && !homeNow(owner)) continue;   // 134j: no fire in a cottage whose owner is out
    const chill = kind !== 'smithy' && cold(today().season, G.S.weather, G.S.time);   // 134j: banked up on a cold day
    const X = o.x * T + at[0], Y = o.y * T + at[1], drift = lean(X), seed = (o.x * 7 + o.y * 13) % 10 / 10, n = kind === 'smithy' ? 6 : chill ? SMOKE.puffs : 4;
    for (let i = 0; i < n; i++) {
      const k = (t * (kind === 'smithy' ? 0.45 : 0.3) + seed + i / n) % 1;   // 0 at the chimney, 1 where it is gone
      const x = X + Math.round(Math.sin(t * 1.3 + i * 2) * 1.5 + k * (4 + drift * 10)), y = Y - Math.round(k * 24), s = 2 + Math.round(k * 4);
      c.fillStyle = `rgba(${kind === 'smithy' ? '120,116,112' : chill ? SMOKE.cold : '214,212,208'},${(0.55 * (1 - k) * (k < 0.08 ? k / 0.08 : 1)).toFixed(2)})`;
      c.fillRect(x - (s >> 1), y - (s >> 1), s, s);
    }
  }
});

// ---- The fountain: water running down its streams and rings spreading in the basin (frozen in winter) ----
onBuilding((o) => marksOf(o).falls && !winter(), (c, o, X, Y) => {
  const t = now(), { falls, pool } = marksOf(o);
  for (const [sx, y0, y1] of falls) for (let i = 0; i < 2; i++) {   // drops sliding down the streams
    const k = (t * 1.8 + sx * 0.37 + i / 2) % 1;
    r(c, X + sx, Y + y0 + Math.round(k * (y1 - y0 - 1)), 1, 2, '#f2fbff');
  }
  falls.forEach(([sx, , y1], i) => {   // rings where the water lands, growing and fading
    const k = (t * 0.6 + i * 0.27) % 1, rad = 1 + Math.round(k * 2.4);
    c.fillStyle = `rgba(214,238,250,${(0.75 * (1 - k)).toFixed(2)})`;
    c.fillRect(X + sx - rad, Y + y1 + 1, 1, 1); c.fillRect(X + sx + rad, Y + y1 + 1, 1, 1); c.fillRect(X + sx - rad + 1, Y + y1 + 2, rad * 2 - 1, 1);
  });
  if (pool) for (let i = 0; i < 3; i++) {   // glints drifting across the water, dimming at either side
    const k = (t * 0.12 + i / 3) % 1, x = pool[0] + 3 + Math.round(k * (pool[2] - 8));
    c.fillStyle = `rgba(255,255,255,${(0.6 * Math.sin(k * Math.PI)).toFixed(2)})`; c.fillRect(X + x, Y + pool[1] + [-1, 3, 5][i] - (i === 2 ? 1 : 0), 2, 1);
  }
});

// ---- The mill's sails turn with the wind (still in a calm) ----
// Four round the hub: a dark spar each with one panel of cloth beside it, ribbed every third pixel.
function sails(c, x0, y0, turn) {
  for (let k = 0; k < 4; k++) {
    const ang = turn + k * Math.PI / 2, cos = Math.cos(ang), sin = Math.sin(ang), at = (i) => [x0 + Math.round(cos * i), y0 + Math.round(sin * i)];
    for (let i = 4; i < 13; i++) { const [x, y] = at(i); for (let d = 1; d <= 3; d++) r(c, x + Math.round(-sin * d), y + Math.round(cos * d), 1, 1, i % 3 === 0 || d === 3 ? '#c9b48a' : '#f4ead2'); }
    for (let i = 2; i < 13; i++) r(c, ...at(i), 1, 1, '#6e4626');
  }
  r(c, x0 - 1, y0 - 1, 3, 3, '#5c371e'); r(c, x0 - 1, y0 - 1, 1, 1, '#8a5a32');
}
let sailAngle = 0, lastT = 0;
const QUARTER = Math.PI / 2, STEPS = 40;   // 308: turned in steps of half a pixel at the tip, each drawn once (some 150 rects)
onBuilding((o) => marksOf(o).hub, (c, o, X, Y) => {
  const t = now(), dt = Math.max(0, Math.min(0.1, t - lastT || 0)), [hx, hy] = marksOf(o).hub; lastT = t;   // a second mill in the same frame adds nothing
  sailAngle += dt * (0.35 + Math.min(1.2, Math.abs(lean(X)) * 2));
  const step = Math.round(((0.4 + sailAngle) % QUARTER) / QUARTER * STEPS) % STEPS;   // four alike: a quarter turn looks like none
  stamped(c, `sails|${step}`, X + hx - 16, Y + hy - 16, 33, 33, (g, x, y) => sails(g, x + 16, y + 16, step / STEPS * QUARTER));
});

// ---- Clocks tell the time of day: the farm's tower, and the one in Wilmot's gable ----
function hand(c, x0, y0, turn, len, col) {
  for (let i = 0; i <= len; i++) r(c, x0 + Math.round(Math.sin(turn * Math.PI * 2) * i), y0 - Math.round(Math.cos(turn * Math.PI * 2) * i), 1, 1, col);
}
function hands(c, o, X, Y) {
  const mins = G.S.time % (24 * 60), [x, y, len] = marksOf(o).clock;
  hand(c, X + x, Y + y, (mins % 60) / 60, len, '#7a5a4a'); hand(c, X + x, Y + y, (mins % 720) / 720, len - 1, '#2b211a');
}
onBuilding((o) => marksOf(o).clock, hands);
addLayer(1002, (c) => {   // 347: over the farm tower's dial while it is lit (systems/nightlights.js, 1001)
  if (MAPS[mapNow()]?.base || G.S.time < NIGHT_LIGHTS.from) return;
  for (const o of litBuildings()) if (o.art === 'clocktower') hands(c, o, o.x * T, o.y * T);
});

// ---- Rings on the farm's fish pond (not when it is iced over) ----
onBuilding((o) => o.art === 'pond' && !winter(), (c, o, X, Y) => {
  const t = now();
  for (let i = 0; i < 2; i++) {
    const cycle = Math.floor(t / 3 + i * 0.5), k = (t / 3 + i * 0.5) % 1, R = rng(cycle * 31 + i * 7 + o.x);
    const [x, y] = inPond(R() * Math.PI * 2, Math.sqrt(R()) * 0.65), cx = X + x, cy = Y + y, rad = 1 + Math.round(k * 5);
    c.fillStyle = `rgba(200,228,240,${(0.6 * (1 - k)).toFixed(2)})`;
    c.fillRect(cx - rad, cy - 1, rad * 2 + 1, 1); c.fillRect(cx - rad, cy + 1, rad * 2 + 1, 1); c.fillRect(cx - rad - 1, cy, 1, 1); c.fillRect(cx + rad + 1, cy, 1, 1);
  }
});

// ---- Sprinklers at work: for the first 40 minutes of a dry morning, drops arc from each onto what it waters ----
const SPRAY_UNTIL = 6 * 60 + 40;
addLayer(21, (c) => {
  if (G.S.time >= SPRAY_UNTIL || wet() || winter()) return;
  const t = now();
  for (const [k, p] of Object.entries(G.S.placed || {})) {
    const def = PLACEABLES[p.kind];
    if (def?.kind !== 'sprinkler') continue;
    const { map, x, y } = parsePlaceKey(k);
    if (map !== mapNow()) continue;
    const cx = x * T + 8, cy = y * T + 6;
    sprinklerTiles(def, x, y).forEach(([tx, ty], i) => {
      const f = (t * 1.4 + i * 0.29) % 1, ex = tx * T + 8, ey = ty * T + 10;
      const px = Math.round(cx + (ex - cx) * f), py = Math.round(cy + (ey - cy) * f - Math.sin(f * Math.PI) * 7);
      r(c, px, py, 1, 1, '#d6eefa'); if (f > 0.85) r(c, ex - 1, ey, 3, 1, 'rgba(214,238,250,.6)');
    });
    r(c, cx - 1, cy - 2 - (Math.floor(t * 8) % 2), 2, 1, '#e6f6ff');   // the head spitting
  }
});

// ---- Surf: foam lapping in and out along water that meets sand ----
const shores = {}, AFLOAT = new Set([PIER, SEA_ROCK, BOAT_TILE]);   // 210: no surf round what stands in the sea
// v320: worked out again when a map changes (a farm of another layout or size: water and sand move).
on('world:changed', (ids) => { for (const id of ids ? [].concat(ids) : Object.keys(shores)) delete shores[id]; });
on('tiles:changed', ({ map }) => { delete shores[map]; });   // v381
function shoreOf(id) {
  if (shores[id]) return shores[id];
  const m = MAPS[id], g = m.grid, out = [];
  const sand = (t) => t !== undefined && t !== TILE.water && !AFLOAT.has(t) && (t === TILE.sand || (m.ground === TILE.sand && t !== TILE.tree));
  if (m.sea) return (shores[id] = out);   // 233: it has a shore of its own, below
  if (m.pool) return (shores[id] = out);   // 220: a pool's bank is round, and still
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
    if (g[y][x] !== TILE.water || isPond(id, x, y)) continue;   // 351: a pond's bank is round too
    for (const [dx, dy, side] of [[0, -1, 'n'], [0, 1, 's'], [-1, 0, 'w'], [1, 0, 'e']]) if (sand(g[y + dy]?.[x + dx])) out.push([x, y, side]);
  }
  return (shores[id] = out);
}
addLayer(7, (c) => {
  const list = shoreOf(mapNow());
  if (!list.length || winter()) return;
  const t = now();
  for (const [x, y, side] of list) {
    const k = (Math.sin(t * 1.1 + x * 0.6 + y * 0.4) + 1) / 2, reach = Math.round(k * 3), a = (0.35 + 0.4 * k).toFixed(2), X = x * T, Y = y * T;
    c.fillStyle = `rgba(240,248,252,${a})`;
    if (side === 'n') { c.fillRect(X, Y, T, 1 + reach); c.fillStyle = `rgba(240,248,252,${(a / 2).toFixed(2)})`; c.fillRect(X + ((x * 5) % 6), Y + 2 + reach, 5, 1); }
    else if (side === 's') { c.fillRect(X, Y + T - 1 - reach, T, 1 + reach); }
    else if (side === 'w') { c.fillRect(X, Y, 1 + reach, T); }
    else c.fillRect(X + T - 1 - reach, Y, 1 + reach, T);
  }
});

// ---- 233: the sea's surf: foam running up to a bending shore and back, a stretch of it at a time ----
const REACH = 4, STRETCH = 24, surfs = new Map();   // px it reaches out; px of shore that move together
function surfOf(id) {
  const key = landKey(id);
  if (!surfs.has(key)) {
    const at = new Map();   // stretch -> the foam at each reach, a path
    for (let k = 0; k < REACH; k++) for (const [x, y, n] of seaRuns(id, k + 0.5, k + 1.5, true)) for (let a = x; a < x + n;) {
      const s = Math.floor(a / STRETCH), end = Math.min(x + n, (s + 1) * STRETCH);
      if (!at.has(s)) at.set(s, Array.from({ length: REACH }, () => new Path2D()));
      at.get(s)[k].rect(a, y, end - a, 1); a = end;
    }
    surfs.set(key, at);
  }
  return surfs.get(key);
}
addLayer(7, (c) => {
  const id = mapNow();
  if (!MAPS[id].sea || winter()) return;
  const t = now();
  for (const [s, reach] of surfOf(id)) {
    const k = (Math.sin(t * 1.1 + s * 0.7) + 1) / 2;
    reach.forEach((path, i) => { const a = Math.min(1, k * REACH + 0.6 - i) * (0.75 - i * 0.13); if (a > 0.05) { c.fillStyle = `rgba(240,248,252,${a.toFixed(2)})`; c.fill(path); } });
  }
});

// Outdoor night lights (v105): windows light up after dusk and go dark at bedtime (v151: a cottage only while its
// owner is in), lamp posts stand along the
// village and town paths, and placed lanterns light the ground around them (data/atmosphere.js NIGHT_LIGHTS).
// They light the dark through the lighting engine (core/registry.js addLight); this file also draws the lit glass
// and the lamp posts.
// Drawn only, never saved.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addLayer, addEntities, addLight } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { PLACEABLES } from '../data/crafting.js';
import { NIGHT_LIGHTS as N } from '../data/atmosphere.js';
import { r } from '../render/pixel.js';
import { parsePlaceKey } from './world.js';
import { floatLights } from './traditions.js';
import { homeNow } from './npcs.js';
import { HOMES } from '../data/homes.js';
import { windowsOf } from '../data/houses.js';
import { lightAt } from './lighting.js';

const outdoors = () => !!MAPS[mapNow()] && !MAPS[mapNow()].base;
const night = () => G.S.time >= N.from;
// 0 to 1 from a whole number, well spread for neighbouring numbers (the bedtime roll per building and day).
const hash = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// v151: whose cottage this map object is (data/homes.js), or null (shops, the farmhouse, an empty cottage).
export const ownerOf = (mapId, o) => (o.art === 'cottage' ? Object.keys(HOMES).find((id) => HOMES[id].map === mapId && HOMES[id].cottage?.[0] === o.x && HOMES[id].cottage?.[1] === o.y) || null : null);

// The lit windows on this map now: { x, y, w, h, panes } in pixels (data/houses.js windowsOf).
function litWindows() {
  const out = [];
  MAPS[mapNow()].objects.forEach((o, i) => {
    const win = N.windows[o.art];
    if (!win) return;
    const until = win.kinds?.[o.kind] ?? win.until, off = until - hash(G.S.day * 997 + i * 31 + (MAPS[mapNow()].salt || 0)) * N.early;
    if (G.S.time >= off) return;
    const owner = ownerOf(mapNow(), o);
    if (owner && !homeNow(owner)) return;   // v151: a neighbour's cottage is dark while they are out
    const X = o.x * T, Y = o.y * T;
    for (const g of windowsOf(o)) out.push({ x: X + g.x, y: Y + g.y, w: g.w, h: g.h, panes: g.panes.map((q) => ({ x: X + q.x, y: Y + q.y, w: q.w, h: q.h })) });
  });
  return out;
}
const lampsHere = () => N.lamps[mapNow()] || [];

// Every light outside right now: { x, y, r (px), rgb, flick, rate }. Empty by day and indoors.
export function outdoorLights() {
  if (!outdoors() || !night()) return [];
  const one = (x, y, kind) => ({ x, y, r: kind.r * T, rgb: kind.rgb, flick: kind.flick, rate: kind.rate });
  const out = litWindows().map((g) => one(g.x + g.w / 2, g.y + g.h + 4, N.window));
  for (const [x, y] of lampsHere()) out.push(one(x * T + 8, y * T - 4, N.lamp));
  for (const [k, p] of Object.entries(G.S.placed)) {
    if (!PLACEABLES[p.kind]?.glow) continue;   // 137c: the paper lantern too
    const at = parsePlaceKey(k);
    if (at.map === mapNow()) out.push(one(at.x * T + 8, at.y * T + 6, N.lantern));
  }
  for (const l of floatLights()) out.push(one(l.x, l.y, N.float));   // v110: the Lantern Float on the beach
  return out;
}
// Each lifts the dark round it (N.cut) and glows warm over it, as strongly as the night is dark.
addLight(({ minute }) => {
  const list = outdoorLights();
  if (!list.length) return null;
  const { alpha } = lightAt(minute);
  return list.map((l) => ({ x: l.x, y: l.y, r: l.r, cut: N.cut, flick: l.flick, rate: l.rate, ph: (l.x * 0.7 + l.y * 0.3) % 6.283,
    glow: { rgb: l.rgb, a: N.glow * alpha, r: l.r * N.glowR } }));
});

// Lit glass, drawn over the dark so it shines (the dark itself is systems/skylight.js).
addLayer(1001, (c) => {
  if (!outdoors() || !night()) return;
  for (const g of litWindows()) { for (const q of g.panes) r(c, q.x, q.y, q.w, q.h, '#ffd98a'); const q = g.panes.at(-1); r(c, q.x, q.y + q.h - 1, q.w, 1, '#f0b050'); }
  for (const [x, y] of lampsHere()) { r(c, x * T + 6, y * T - 10, 4, 4, '#fff0c0'); }
});

// Lamp posts: an iron post with a glass lantern on top, unlit by day. v212: redrawn like the props sheet's lantern:
// a dark outline, a lit left edge on the post, a stepped foot, a cap with a finial and a framed pane (the night glow
// above is laid over the same 4x4 pane).
addEntities(() => lampsHere().map(([x, y]) => ({
  y: y * T + 14,
  draw: (c) => {
    const X = x * T + 8, Y = y * T, lit = night();
    r(c, X - 4, Y + 14, 9, 1, 'rgba(0,0,0,.25)');
    r(c, X - 2, Y - 6, 4, 20, '#1e1e24'); r(c, X - 1, Y - 6, 2, 20, '#4a4a52'); r(c, X - 1, Y - 6, 1, 20, '#6a6a74');   // post
    r(c, X - 3, Y + 11, 6, 3, '#1e1e24'); r(c, X - 2, Y + 11, 4, 2, '#3a3a40'); r(c, X - 2, Y + 11, 4, 1, '#5a5a62');   // foot
    r(c, X - 4, Y - 12, 8, 7, '#1e1e24');                                                                             // lantern outline
    r(c, X - 3, Y - 12, 6, 1, '#3a3a40'); r(c, X - 1, Y - 14, 2, 2, '#1e1e24'); r(c, X - 1, Y - 13, 1, 1, '#6a6a74');   // cap and finial
    r(c, X - 2, Y - 10, 4, 4, lit ? '#fff0c0' : '#c8d8e0'); r(c, X - 2, Y - 10, 1, 1, lit ? '#ffffff' : '#eef4f8');   // pane
    r(c, X - 3, Y - 6, 6, 1, '#3a3a40');
  },
})));

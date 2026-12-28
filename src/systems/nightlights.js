// Outdoor night lights (v105): windows light up after dusk and go dark at bedtime (v151: a cottage only while its
// owner is in), lamp posts stand along the
// village and town paths, and placed lanterns light the ground around them (data/atmosphere.js NIGHT_LIGHTS).
// They light the dark through the lighting engine (core/registry.js addLight); this file also draws the lit glass
// and the lamp posts.
// Drawn only, never saved.
import { stamped } from '../render/stamp.js';
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addLayer, addEntities, addLight } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { NIGHT_LIGHTS as N } from '../data/atmosphere.js';
import { r } from '../render/pixel.js';
import { placedLights } from './placeables.js';
import { floatLights } from './traditions.js';
import { festivalLights } from './festivalSet.js';
import { homeNow } from './npcs.js';
import { HOMES } from '../data/homes.js';
import { drawLit, marksOf } from '../render/buildings.js';
import { lightAt } from './lighting.js';

const outdoors = () => !!MAPS[mapNow()] && !MAPS[mapNow()].base;
const night = () => G.S.time >= N.from;
// 0 to 1 from a whole number, well spread for neighbouring numbers (the bedtime roll per building and day).
const hash = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// v151: whose cottage this map object is (data/homes.js), or null (shops, the farmhouse, an empty cottage).
// 349: or whose home is over it (HOMES over).
export const ownerOf = (mapId, o) => Object.keys(HOMES).find((id) => HOMES[id].over === o.art && HOMES[id].map === mapId) || (o.art === 'cottage' ? Object.keys(HOMES).find((id) => HOMES[id].map === mapId && HOMES[id].cottage?.[0] === o.x && HOMES[id].cottage?.[1] === o.y) || null : null);

// The buildings on this map with a light in the window now.
export function litBuildings() {
  return MAPS[mapNow()].objects.filter((o, i) => {
    const win = N.windows[o.art];
    if (!win || !marksOf(o).glass) return false;
    const until = win.kinds?.[o.kind] ?? win.until, off = win.late === true || win.late?.includes(o.kind) ? until : until - hash(G.S.day * 997 + i * 31 + (MAPS[mapNow()].salt || 0)) * N.early;
    if (G.S.time >= off) return false;
    const owner = ownerOf(mapNow(), o);
    return !owner || homeNow(owner);   // v151: a neighbour's cottage is dark while they are out
  });
}
const lampsHere = () => N.lamps[mapNow()] || [];

// 347: what a building's windows shine: a lamp's light, or its own (data/atmosphere.js rgb, rgbs).
const lampOf = (o) => { const { rgb, rgbs } = N.windows[o.art], own = rgbs?.[o.site] || rgb; return own ? { ...N.window, rgb: own } : N.window; };

// Every light outside right now: { x, y, r (px), rgb, flick, rate }. Empty by day and in a room.
export function outdoorLights() {
  const glass = MAPS[mapNow()]?.base === 'greenhouse';   // 298: dark through its glass, lit by what you placed in it
  if (!(outdoors() || glass) || !night()) return [];
  const one = (x, y, kind) => ({ x, y, r: kind.r * T, rgb: kind.rgb, flick: kind.flick, rate: kind.rate });
  const out = glass ? [] : litBuildings().flatMap((o) => marksOf(o).glass.map(([x, y, w, h]) => one(o.x * T + x + w / 2, o.y * T + y + h + 4, lampOf(o))));
  for (const [x, y] of lampsHere()) out.push(one(x * T + 8, y * T - 4, N.lamp));
  for (const l of placedLights()) out.push(one(l.x, l.y, l.fire ? N.fire : N.lantern));   // 137c: either lantern; 298: a machine's fire
  if (!glass) for (const l of festivalLights()) out.push(one(l.x, l.y, l.kind));   // 340
  if (!glass) for (const l of floatLights()) out.push(one(l.x, l.y, N.float));   // v110: the Lantern Float on the beach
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
  for (const o of litBuildings()) drawLit(c, o);
  for (const [x, y] of lampsHere()) { r(c, x * T + 6, y * T - 10, 4, 4, '#fff0c0'); }
});

// Lamp posts: an iron post with a glass lantern on top, unlit by day. v212: redrawn like the props sheet's lantern:
// a dark outline, a lit left edge on the post, a stepped foot, a cap with a finial and a framed pane (the night glow
// above is laid over the same 4x4 pane).
function lampPost(c, X, Y, lit) {
  r(c, X - 4, Y + 14, 9, 1, 'rgba(0,0,0,.25)');
  r(c, X - 2, Y - 6, 4, 20, '#1e1e24'); r(c, X - 1, Y - 6, 2, 20, '#4a4a52'); r(c, X - 1, Y - 6, 1, 20, '#6a6a74');   // post
  r(c, X - 3, Y + 11, 6, 3, '#1e1e24'); r(c, X - 2, Y + 11, 4, 2, '#3a3a40'); r(c, X - 2, Y + 11, 4, 1, '#5a5a62');   // foot
  r(c, X - 4, Y - 12, 8, 7, '#1e1e24');                                                                             // lantern outline
  r(c, X - 3, Y - 12, 6, 1, '#3a3a40'); r(c, X - 1, Y - 14, 2, 2, '#1e1e24'); r(c, X - 1, Y - 13, 1, 1, '#6a6a74');   // cap and finial
  r(c, X - 2, Y - 10, 4, 4, lit ? '#fff0c0' : '#c8d8e0'); r(c, X - 2, Y - 10, 1, 1, lit ? '#ffffff' : '#eef4f8');   // pane
  r(c, X - 3, Y - 6, 6, 1, '#3a3a40');
}
addEntities(() => lampsHere().map(([x, y]) => ({
  y: y * T + 14,
  draw: (c) => {
    const lit = night();
    stamped(c, `lamppost|${lit}`, x * T + 3, y * T - 14, 11, 29, (g, sx, sy) => lampPost(g, sx + 5, sy + 14, lit));
  },
})));

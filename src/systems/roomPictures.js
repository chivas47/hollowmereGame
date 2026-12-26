// Roadmap 304b: what stands in the farm's painted rooms (data/roomPictures.js), sorted with everyone, and their light: the
// day coming in, a cave's dark, the shrine's fires and the pedestals you have mastered. Drawn only, nothing here is saved.
import { light } from '../core/pace.js';
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addDark, addEntities, addLayer, addLight } from '../core/registry.js';
import { ROOM_PICTURES, ROOM_LIGHTS, CAVE_BATS, daylightAt } from '../data/roomPictures.js';
import { CAVE } from '../data/helpers.js';
import { SHRINE } from '../data/books.js';
import { pictured, drawStand, drawSun } from '../render/roomPictures.js';
import { over } from '../render/seeThrough.js';
import { addStanding, casterOf } from './castshadows.js';
import { mastered } from './books.js';

const CASTS = { pillar: 'pillar', brazier: 'brazier', log: 'caveLog', crate: 'fruitCrate', lemon: 'potted', orange: 'potted', fern: 'potted' };
const FIRE = 220;   // ms a frame of the fire
// [cell, foot x, foot y (world px), caster] of everything standing in mapId now; t: ms.
export function standsOf(mapId, t = 0) {
  const at = (kind, x, y, cast = CASTS[kind]) => [kind, x * T + 8, (y + 1) * T - 2, cast];
  const out = ROOM_PICTURES[mapId].stands.map(([k, x, y]) => { const s = at(k, x, y); if (k === 'brazier' && Math.floor(t / FIRE + x) % 2) s[0] = 'brazier2'; return s; });
  if (mapId === 'shrine') for (const [k, x] of Object.entries(SHRINE.pedestals)) out.push(at(mastered(k) ? `${k}Lit` : k, x, SHRINE.row, 'pedestal'));
  if (mapId === 'cave') {
    const { choice, items } = G.S.cave, n = Object.values(items || {}).reduce((a, b) => a + b, 0);
    out.push(at(!n ? 'crate' : choice === 'logs' ? 'crateCaps' : 'crateFull', CAVE.crate.x, CAVE.crate.y, 'fruitCrate'));
    if (choice === 'logs') CAVE.logs.at.forEach(([x, y], i) => out.push(at(i < n ? 'logFull' : 'log', x + 0.5, y, 'caveLog')));
    if (choice === 'bats') CAVE_BATS.forEach(([x, y], i) => out.push([Math.sin(t / 700 + i * 2.1) > 0.92 ? 'bat2' : 'bat', x, y + 30, null]));
  }
  return out;
}
for (const id of Object.keys(ROOM_PICTURES)) addStanding(id, () => standsOf(id).filter(([, , , cast]) => cast).map(([, x, y, cast]) => casterOf(cast, x, y)));
const HANGS = new Set(['bat', 'bat2']);
addEntities(() => {
  const id = mapNow();
  if (!ROOM_PICTURES[id] || !pictured(id)) return [];
  return standsOf(id, performance.now()).map(([k, x, y]) => (HANGS.has(k) ? { y: 0, draw: (c) => drawStand(c, k, x, y) }   // on the back wall, behind everyone
    : { y, draw: (c) => over(c, x - 11, x + 11, y, 46, () => drawStand(c, k, x, y)) }));
});

// The day in a room: on its floor, and on whatever lies there, under everyone.
const daylight = () => daylightAt(G.S.time, G.S.weather);
addLayer(48, (c) => { const id = mapNow(); if (!light() && ROOM_PICTURES[id] && pictured(id)) drawSun(c, id, daylight()); });

addDark(({ mapId }) => { const D = ROOM_PICTURES[mapId]?.dark; return D ? [D] : null; });
addLight(({ mapId, viewer }) => {
  const R = ROOM_PICTURES[mapId];
  if (!R?.dark) return null;
  const day = daylight(), out = [{ x: viewer.x, y: viewer.y - 6, ...ROOM_LIGHTS.you, casts: false }];
  for (const [x, y, k] of R.lights) {
    const { day: sun, ...L } = ROOM_LIGHTS[k], a = sun ? day : 1;   // daylight comes from everywhere and throws no shadow
    if (a > 0.02) out.push({ x, y, ...L, cut: L.cut * a, glow: { ...L.glow, a: L.glow.a * a }, ph: x, casts: !sun, walls: true, fixed: true });   // walls, fixed: painted once and copied (render/lighting.js stampOf)
  }
  if (mapId === 'shrine') for (const [k, x] of Object.entries(SHRINE.pedestals)) if (mastered(k)) {
    const L = ROOM_LIGHTS.mastered, hex = parseInt(SHRINE.colors[k].slice(1), 16);
    out.push({ x: x * T + 8, y: SHRINE.row * T - 24, ...L, ph: x, glow: { ...L.glow, rgb: `${hex >> 16},${(hex >> 8) & 255},${hex & 255}` }, casts: false, walls: true, fixed: true });
  }
  return out;
});

// v100: indoors. Rooms dim with the hour and on wet days, and their lights (hearths, stoves, lamps, lanterns,
// candles, the television) cut warm pools out of the dark. The farmhouse gets windows on its north wall, and
// every window shows rain on the glass while it rains outside. The dark and the lights go through the lighting
// engine (core/registry.js addDark, addLight); room walls hold the light back. Drawn only, never saved.
// Sets G.indoorRain (render/interiors.js window art, audio/ambience.js) and G.fires (ambience's crackle).
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { addLayer, addUpdater, addDark, addLight } from '../core/registry.js';
import { TILE } from '../data/tiles.js';
import { MAPS } from '../data/maps.js';
import { dateParts } from '../core/time.js';
import { dressedFor } from '../data/festivals.js';
import { underSky } from '../data/weather.js';
import { PIECES, piecesOf, topRows } from '../data/interiors.js';
import { houseFittings } from '../data/houseRooms.js';
import { FURNITURE } from '../data/furniture.js';
import { LIGHTS, INDOOR, INDOOR_DARK, INDOOR_MIN, INDOOR_WET, NIGHT_FROM, houseWindowsFor } from '../data/atmosphere.js';
import { ROOM_PICTURES } from '../data/roomPictures.js';
import { drawPiece } from '../render/interiors.js';
import { pictured } from '../render/roomPictures.js';
import { lightAt } from './lighting.js';
import { placedLights } from './placeables.js';
import { parsePlaceKey } from './world.js';

const indoors = () => MAPS[mapNow()]?.base === 'house';
// Where its door leads: a cottage's lane, a shop's street, the farm. The Oasis and the casino open onto the dunes.
const outside = (id) => ROOM_PICTURES[id]?.outside || Object.values(MAPS[id]?.exits || {})[0]?.to;
const shapeOf = (k) => PIECES[k]?.furn || PIECES[k]?.shape || k;

const houseWindows = () => houseWindowsFor(me());   // the farmhouse's windows for its current rooms

// Every light in the room: { x, y } in pixels at its glow's centre, and its LIGHTS entry.
function lightsHere() {
  const map = MAPS[mapNow()], out = [];
  const add = (shape, x, y) => { if (LIGHTS[shape]) out.push({ x, y, ...LIGHTS[shape] }); };
  const built = map.plan ? piecesOf(map.plan) : mapNow() === 'house' ? houseFittings(map.grid) : [];   // 313: the farmhouse's stove and candles light it too
  for (const p of built) {
    add(shapeOf(p.k), (p.x + p.w / 2) * T, (p.y + p.h / 2) * T + (p.wall ? T / 2 : 0));
    topRows(p).forEach((row, j) => row.forEach((k, i) => add(k, (p.x + ((i + 0.5) * p.w) / row.length) * T, p.y * T + 4 + j * 11)));
  }
  for (const [k, p] of Object.entries(G.S.placed)) {
    const at = parsePlaceKey(k);
    if (at.map === mapNow() && FURNITURE[p.kind]) add(FURNITURE[p.kind].shape, at.x * T + T / 2, at.y * T + T / 2);
  }
  for (const l of placedLights()) add(l.fire ? 'ember' : 'lantern', l.x, l.y);   // 298: a lantern or a machine's fire
  return out;
}

addUpdater(() => {
  const S = me(), inside = indoors();
  G.indoorRain = inside && (S.weather === 'rain' || S.weather === 'storm') && underSky(outside(S.map));
  G.fires = inside ? lightsHere().filter((l) => l.fire) : [];
});

// 231: what a room shows of the year (render/decor/seasons.js). Your own house you dress yourself; the desert has no
// seasons, and nobody there keeps the village's festivals.
export function outlookOf(map, { day, weather }) {
  if (MAPS[map]?.base !== 'house') return null;
  const date = dateParts(day), out = outside(map), dry = out === 'desert', own = map === 'house' || !!ROOM_PICTURES[map];
  return { season: date.season, dry, snowing: weather === 'snow' && underSky(out), festival: own || dry ? null : dressedFor(date)?.key || null, own };
}
addLayer(8, () => { G.outlook = outlookOf(mapNow(), G.S); });   // for each view, before anything indoors is drawn: two farmers can be in two rooms

// The farmhouse windows hang on its wall like a cottage's.
addLayer(9, (c) => {
  const id = mapNow(), list = id === 'house' ? houseWindows() : ROOM_PICTURES[id]?.windows && pictured(id) ? ROOM_PICTURES[id].windows : [];   // 304: the attic's and the shed's
  for (const [x, y] of list) {
    const tall = id === 'house' && MAPS.house.grid[y - 1]?.[x] === TILE.wall ? 1 : 0;   // 313: as tall as its wall (the nook's is a row lower)
    drawPiece(c, { k: 'window', x, y: y - tall, w: 1, h: 1 + tall, wall: true, c: ROOM_PICTURES[id]?.curtains });
  }
});

// How dark the room is now (0 to 1).
function darkness() {
  const { time, alpha } = lightAt(G.S.time);
  let d = alpha * INDOOR_DARK;
  if (time >= NIGHT_FROM) d = Math.max(d, INDOOR_MIN);
  d = Math.min(d, INDOOR.max);   // never pitch black
  if (G.indoorRain && time < NIGHT_FROM) d = Math.max(d, INDOOR_WET);
  return d;
}

// The room's dark, and each light lifting it and glowing warm over it (walls hold it back), with a little light
// round your own feet.
const roomOf = (map) => map?.base === 'house';
addDark(({ map }) => {
  if (!roomOf(map)) return null;
  return [{ rgb: INDOOR.rgb, alpha: darkness() }];
});
addLight(({ map, viewer }) => {
  if (!roomOf(map)) return null;
  const d = darkness();
  if (d <= 0.01) return null;
  const out = lightsHere().map((l) => ({ x: l.x, y: l.y, r: l.r * T, cut: 1, wobble: l.flicker ? INDOOR.wobble : 0,
    glow: { rgb: l.rgb, a: INDOOR.glow.a * d, r: l.r * T * INDOOR.glow.r }, walls: true, fixed: true }));
  out.push({ x: viewer.x, y: viewer.y - 6, r: INDOOR.feet.r * T, cut: INDOOR.feet.cut, casts: false });   // you can always see your own feet (no lamp: it throws no shadows)
  return out;
});

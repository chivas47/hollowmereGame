import { on } from './events.js';
import { MAPS } from '../data/maps.js';

// 307: the tile a key names. Soil, clutter, forage and what is placed are kept in the save by "x,y", and drawing them
// asked for x and y out of every key every frame: a big farm split and parsed thousands of strings a second. A key
// always names the same tile, so each is worked out once. The answers are shared: read them, never change them.
export function kept(fn, most = 20000) {
  const known = new Map();
  return (k) => {
    let v = known.get(k);
    if (v === undefined) { if (known.size >= most) known.clear(); known.set(k, (v = Object.freeze(fn(k)))); }
    return v;
  };
}
export const tileOfKey = kept((k) => k.split(',').map(Number));   // "x,y" -> [x, y]
// What is placed is kept by the farm's plain "x,y", or "map:x,y" on any other map.
export const placeKey = (mapId, x, y) => (mapId === 'farm' ? `${x},${y}` : `${mapId}:${x},${y}`);
export const parsePlaceKey = kept((k) => {   // 307: worked out once a key
  const i = k.indexOf(':'), [x, y] = k.slice(i + 1).split(',').map(Number);
  return { map: i < 0 ? 'farm' : k.slice(0, i), x, y };
});

// ---- What is worked out from a map's grid ----
const vers = new Map();   // mapId -> how many times its tiles have changed
const bump = (id) => { vers.set(id, (vers.get(id) || 0) + 1); };
export const gridVer = (mapId) => vers.get(mapId) || 0;
// A value worked out from a map's grid (its lights, its lit braziers), kept until the grid is replaced or one of its
// tiles changes: memoGrid(mapId, name, (grid) => value).
const memos = new Map();   // mapId + name -> { grid, ver, value }
export function memoGrid(mapId, name, fn) {
  const grid = MAPS[mapId]?.grid, ver = gridVer(mapId), key = mapId + '|' + name;
  if (!grid) return fn(null);
  let m = memos.get(key);
  if (!m || m.grid !== grid || m.ver !== ver) memos.set(key, (m = { grid, ver, value: fn(grid) }));
  return m.value;
}
on('tiles:changed', ({ map }) => bump(map));
on('world:changed', (ids) => { if (ids == null) memos.clear(); else for (const id of [].concat(ids)) bump(id); });
on('game:reset', () => memos.clear());

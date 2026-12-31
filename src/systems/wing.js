// The town reacts to the old wing (v108, data/wing.js): boards and rubble until the workroom, then a planter (larder),
// flower boxes (workroom), the village fountain running (fish tank), smoke from the hall chimney (boiler room),
// bunting (vault) and a plaque when all five are restored. On the rival route: Ashgrove's grey paint, board and crates.
// The cart line opens with the boiler room. Drawn only; nothing saved beyond G.S.restore (systems/restoration.js).
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, notify, changed } from '../core/events.js';
import { addInteraction, addLayer, addEntities, addUpdater } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { WING_SPOTS as SPOT, PLAQUE, WING, CART, CART_ROOM, CART_STOPS } from '../data/wing.js';
import { DEFAULT_PROFILE } from '../data/profile.js';
import { r } from '../render/pixel.js';
import { drawWayside, waysideCaster } from '../render/wayside.js';   // 419
import { marksOf, onBuilding } from '../render/buildings.js';
import { placePlayer } from './world.js';
import { TILE } from '../data/tiles.js';

const R = () => G.S.restore || {};
const room = (k) => !!R().rooms?.[k];
const rival = () => !!R().rival;
const restoredAll = () => !!R().done && !rival();
const here = (s) => s.map === mapNow();
const snow = () => today().season === 'Winter';

// ---- Solid tiles that come and go: the rubble, the planter or crates, the plaque, the carts ----
const SOLIDS = WING;
function wanted() {
  const out = [];
  if (!room('crafts')) out.push([SPOT.rubble, SOLIDS]);
  if (room('larder')) out.push([SPOT.planter, SOLIDS]);
  if (restoredAll()) out.push([SPOT.plaque, SOLIDS]);
  if (room(CART_ROOM)) for (const s of Object.values(CART_STOPS)) out.push([s, CART]);
  return out;
}
let applied = [], key = null;
function apply() {
  const maps = new Set(applied.map(([s]) => s.map));
  for (const [s, t, was] of applied) if (MAPS[s.map].grid[s.y][s.x] === t) MAPS[s.map].grid[s.y][s.x] = was;
  applied = [];
  for (const [s, t] of wanted()) {
    maps.add(s.map);
    const row = MAPS[s.map].grid[s.y], was = row[s.x];
    if (was === TILE.grass || was === TILE.stoneFloor || was === TILE.sand) { row[s.x] = t; applied.push([s, t, was]); }
  }
  const hall = MAPS.town.objects.find((o) => o.kind === 'hall'), look = rival() ? 'ashgrove' : undefined;   // 303: a picture of its own (art/buildings/)
  if (hall && hall.look !== look) { hall.look = look; maps.add('town'); }
  if (maps.size) emit('world:changed', [...maps]);   // 307: only the maps it stands on
}
// Re-placed whenever the restoration changes (a room done mid-game), and on every load.
addUpdater(() => {
  const k = JSON.stringify([R().rooms, R().rival, R().done]);
  if (k !== key) { key = k; apply(); }
});
on('game:loaded', () => { key = null; });

// ---- Facing things: the plaque reads, the rubble and crates describe themselves, a cart offers a ride ----
const at = (s, mapId, x, y) => s.map === mapId && s.x === x && s.y === y;
addInteraction(USE.fixture, ({ tx, ty, tile, mapId }) => {
  if (tile === CART) {
    const from = Object.entries(CART_STOPS).find(([, s]) => at(s, mapId, tx, ty));
    if (!from) return false;
    emit('ui:carts', { from: from[0] });
    return true;
  }
  if (tile !== SOLIDS) return false;
  if (at(SPOT.plaque, mapId, tx, ty)) { notify(PLAQUE.replace('{name}', G.S.profile?.name || DEFAULT_PROFILE.name).replace('{farm}', G.S.profile?.farm || DEFAULT_PROFILE.farm)); return true; }
  if (at(SPOT.rubble, mapId, tx, ty)) { notify('Rubble from the old wing. It will go when someone restores the workroom.'); return true; }
  if (at(SPOT.planter, mapId, tx, ty)) { notify(rival() ? 'Ashgrove Trading Co. crates, stamped and nailed shut.' : 'A planter from the larder\'s restoration, full of the valley\'s vegetables.'); return true; }
  return false;
});

// The cart line: a free ride to another stop (Stardew's minecarts cost nothing either).
export const cartStops = (from) => Object.entries(CART_STOPS).filter(([k]) => k !== from).map(([k, s]) => ({ key: k, name: s.name }));
export function rideCart(to) {
  const s = CART_STOPS[to];
  if (!s || !room(CART_ROOM)) return false;
  const [x, y, dir] = s.arrive;
  placePlayer(s.map, x, y, dir);
  G.keys = {}; G.swing = null; G.riding = false;
  emit('map:changed', s.map); emit('sfx', 'door');
  notify(`The cart rattles down the line to ${s.name.replace(/^The /, 'the ')}.`);
  changed();
  return true;
}

// ---- Drawing on the hall: boards, flower boxes, bunting, smoke; measured from its picture (marksOf) ----
onBuilding((o) => o.kind === 'hall', (c, o, HX, HY) => {
  for (const [gx, gy, gw, gh] of marksOf(o).glass || []) {
    const wx = gx - 1, wy = gy - 1, w = gw + 4, sill = gh + 2;   // the window's frame
    if (!room('crafts')) {   // boarded up: two planks across each window
      const high = HY + gy + Math.round(gh * 0.1), low = HY + gy + Math.round(gh * 0.6);
      r(c, wx + HX - 1, high, w, 2, '#8a6a42'); r(c, wx + HX - 1, low, w, 2, '#7a5a32');
      r(c, wx + HX + 1, high, 1, 1, '#3a2a1a'); r(c, wx + HX + gw, low, 1, 1, '#3a2a1a');
    } else if (!rival()) {   // flower boxes under the windows
      r(c, wx + HX - 1, HY + wy + sill, w, 2, '#7a5a32');
      for (let i = 0; i * 2 < w - 2; i++) r(c, wx + HX + i * 2, HY + wy + sill - 1, 1, 1, ['#e2707a', '#f2d14a', '#f4ead2'][i % 3]);
    }
  }
  const [ex, ey, ew] = marksOf(o).eave || [0, 0, 0], flags = Math.floor(ew / 4);
  if (room('vault') && !rival()) for (let i = 0; i < flags; i++) {   // bunting along the eave
    const x = HX + ex + i * 4, y = HY + ey + Math.round(Math.sin((i / (flags - 1)) * Math.PI) * 2);
    r(c, x, y, 4, 1, '#6b5a48'); r(c, x + 1, y + 1, 2, 2, ['#c0443a', '#e9b44c', '#3f7fb0', '#7fbf5a'][i % 4]);
  }
});
// Chimney smoke once the boiler runs: puffs rising and fading from the hall's roof.
addLayer(62, (c) => {
  if (!room('boiler')) return;
  const o = MAPS[mapNow()]?.objects?.find((q) => q.kind === 'hall'), at = o && marksOf(o).smoke;
  if (!at) return;
  const t = performance.now() / 1000;
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.35 + i / 4) % 1, x = o.x * T + at[0] + Math.round(Math.sin(t + i) * 2 + k * 6), y = o.y * T + at[1] - Math.round(k * 22);
    c.fillStyle = `rgba(200,200,205,${(0.55 * (1 - k)).toFixed(2)})`; c.fillRect(x, y, 3 + Math.round(k * 3), 3 + Math.round(k * 2));
  }
});
// The village fountain runs once the fish tank is restored (or bought): jets arcing into the basin.
onBuilding((o) => marksOf(o).pool && room('tank') && !snow(), (c, o, X, Y) => {
  const [px, py, pw] = marksOf(o).pool, mid = px + pw / 2, t = performance.now() / 1000;
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
    const k = ((t * 1.6 + i / 8) % 1), x = X + mid + side * Math.round(k * 9), y = Y - 4 - Math.round(Math.sin(k * Math.PI) * 4) + Math.round(k * (py + 4));
    r(c, x, y, 1, 1, i % 2 ? '#cfe6f6' : '#8fc0e2');
  }
  r(c, X + mid - 1, Y - 7, 1, 3, '#cfe6f6');   // 235: from the finial
});

// ---- Props on the ground: rubble, the planter or Ashgrove's crates, the plaque, the carts ----
function drawRubble(c, X, Y) {
  r(c, X + 1, Y + 8, 7, 6, '#8d8a85'); r(c, X + 7, Y + 6, 7, 8, '#a5a29c'); r(c, X + 4, Y + 4, 5, 5, '#b4b0aa');
  r(c, X + 2, Y + 3, 10, 1, '#6b4a2b'); r(c, X + 11, Y + 2, 1, 5, '#6b4a2b');   // a broken beam
  if (snow()) r(c, X + 4, Y + 3, 9, 1, '#f2f6f8');
}
function drawPlanter(c, X, Y) {
  r(c, X + 1, Y + 8, 14, 7, '#8a5a32'); r(c, X + 1, Y + 8, 14, 1, '#a07a4a'); r(c, X + 2, Y + 9, 12, 2, '#4e3a26');
  if (!snow()) { r(c, X + 3, Y + 4, 2, 5, '#5f9a3a'); r(c, X + 7, Y + 3, 2, 6, '#4f8a3a'); r(c, X + 11, Y + 5, 2, 4, '#5f9a3a'); r(c, X + 7, Y + 2, 2, 2, '#d8484a'); r(c, X + 11, Y + 4, 2, 2, '#e8862a'); }
}
function drawCrates(c, X, Y) {
  for (const [x, y, w, h] of [[1, 7, 8, 8], [8, 9, 7, 6], [3, 1, 7, 6]]) {
    r(c, X + x, Y + y, w, h, '#a08a6a'); r(c, X + x, Y + y, w, 1, '#c0a888'); r(c, X + x, Y + y + h - 1, w, 1, '#6e5a3e');
    r(c, X + x + 2, Y + y + 2, 2, 2, '#2f4f78');   // Ashgrove's stamp
  }
}
function drawPlaque(c, X, Y) {
  r(c, X + 7, Y + 8, 2, 8, '#5a5a62');
  r(c, X + 2, Y + 1, 12, 8, '#8a6a2a'); r(c, X + 3, Y + 2, 10, 6, '#d8b048'); r(c, X + 3, Y + 2, 10, 1, '#f0d070');
  r(c, X + 5, Y + 4, 6, 1, '#8a6a2a'); r(c, X + 5, Y + 6, 4, 1, '#8a6a2a');
}
function drawCart(c, X, Y) {
  r(c, X, Y + 13, 16, 1, '#5a5a62'); r(c, X, Y + 15, 16, 1, '#5a5a62');   // the rails
  for (let i = 1; i < 16; i += 4) r(c, X + i, Y + 12, 2, 4, '#6b4a2b');    // sleepers
  r(c, X + 2, Y + 5, 12, 7, '#7a5a3a'); r(c, X + 2, Y + 5, 12, 1, '#9a7a52'); r(c, X + 1, Y + 4, 14, 2, '#4a4a52');
  r(c, X + 3, Y + 11, 3, 3, '#2a2a30'); r(c, X + 10, Y + 11, 3, 3, '#2a2a30');
  if (snow()) r(c, X + 2, Y + 3, 12, 1, '#f2f6f8');
}
// 419: painted on wayside.png; the drawings above stand in until it has loaded.
addEntities(() => {
  const out = [], put = (s, name, fn, t = SOLIDS) => { if (here(s) && MAPS[s.map].grid[s.y][s.x] === t) out.push({ y: s.y * T + 14, shadow: waysideCaster(name, s.x * T, s.y * T), draw: (c) => drawWayside(c, name, s.x * T, s.y * T, snow()) || fn(c, s.x * T, s.y * T) }); };
  if (!room('crafts')) put(SPOT.rubble, 'rubble', drawRubble);
  if (room('larder')) put(SPOT.planter, ...(rival() ? ['crates', drawCrates] : ['herbs', drawPlanter]));
  if (restoredAll()) put(SPOT.plaque, 'plaque', drawPlaque);
  if (room(CART_ROOM)) for (const s of Object.values(CART_STOPS)) put(s, 'minecart', drawCart, CART);
  return out;
});

// The quarry (v44), east of the mountain: rocks come back every morning (G.S.quarryRocks 'x,y' -> { t, hp }),
// written onto the quarry floor as the Hollow's rock tiles. Stardew's quarry by role: stone and ores up to gold,
// with geodes now and then. v238: gold ore left the quarry (it comes from the Hollow's deep floors), and the quarry
// waits behind a broken bridge on the mountain path until the old wing's workroom is restored (data/bridge.js).
import { G, me } from '../core/game.js';
import { on, emit, changed, notify, retile } from '../core/events.js';
import { addInteraction } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { ITEMS } from '../data/items.js';
import { ROCKS, COAL_FROM_STONE } from '../data/minerals.js';
import { tier } from '../data/upgrades.js';
import { useEnergy, rewrite } from './world.js';
import { swingAt } from './effects.js';
import { has } from './professions.js';
import { roomDone } from './restoration.js';
import { playCutscene } from './cutscene.js';
import { BRIDGE_TILE, MENDED_TILE, QUARRY_BRIDGE as B } from '../data/bridge.js';
import { addItem } from './quality.js';
import { TILE } from '../data/tiles.js';
import { an } from '../core/format.js';
import { counted } from '../data/names.js';   // 420

// v238: stone, copper and iron only (was 8% gold); the old shares kept their ratio.
export const QUARRY = { rocks: 16, mix: [[TILE.stoneRock, 0.54], [TILE.copperRock, 0.27], [TILE.ironRock, 0.19]], geode: 0.04, energy: 2 };
const MAP = 'quarry';

function writeRocks() { rewrite(MAP, layRocks); }
function layRocks() {
  const g = MAPS[MAP].grid;
  for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++) if (ROCKS[g[y][x]]) g[y][x] = TILE.stoneFloor;
  for (const [k, r] of Object.entries(G.S.quarryRocks || {})) { const [x, y] = k.split(',').map(Number); g[y][x] = r.t; }
}
export function refillQuarry() {
  const S = me(), g = MAPS[MAP].grid, out = {};
  for (let guard = 0; Object.keys(out).length < QUARRY.rocks && guard < 600; guard++) {
    const x = 2 + Math.floor(Math.random() * (g[0].length - 4)), y = 2 + Math.floor(Math.random() * (g.length - 4));
    if (y === 7 || out[`${x},${y}`]) continue;   // keep the way in clear
    let v = Math.random(), t = TILE.stoneRock;
    for (const [k, c] of QUARRY.mix) { if (v < c) { t = k; break; } v -= c; }
    out[`${x},${y}`] = { t, hp: ROCKS[t].hp };
  }
  S.quarryRocks = out;
  writeRocks();
}
on('day:start', refillQuarry);
on('game:loaded', () => { if (!G.S.quarryRocks || !Object.keys(G.S.quarryRocks).length) refillQuarry(); else writeRocks(); });

// v238: the bridge. Open once mended (old saves start mended, core/migrations.js v5).
export const bridgeOpen = (S = me()) => !!S.quarryBridge;
function applyBridge() {
  const open = bridgeOpen();
  MAPS[B.map].grid[B.y][B.x] = open ? MENDED_TILE : BRIDGE_TILE;   // drawn by render/tiles.js
  if (open) MAPS[B.map].exits[B.exit.at] = { to: B.exit.to, x: B.exit.x, y: B.exit.y, dir: B.exit.dir };
  else delete MAPS[B.map].exits[B.exit.at];
  emit('world:changed', B.map);
}
// The crew comes the night after the workroom is restored, by bundles or by Ashgrove.
export function mendBridge(S = me()) {
  if (S.quarryBridge || !S.restore?.rooms?.[B.room]) return false;
  S.quarryBridge = true;
  return true;
}
on('game:loaded', applyBridge);
on('game:reset', applyBridge);
// v240: the morning it is mended, a cutscene shows the crew finishing (data/cutscenes.js); the notice follows it.
on('day:start', () => { if (mendBridge()) { applyBridge(); changed(); if (!playCutscene('bridge', { then: () => notify(B.done) })) notify(B.done); } });
// Facing the broken bridge, with anything: what would mend it. USE.debris, beside the shortcut trunks.
addInteraction(USE.debris, ({ tx, ty, mapId }) => {
  if (mapId !== B.map || tx !== B.x || ty !== B.y || bridgeOpen()) return false;
  notify(roomDone(B.room) ? 'A crew has started on the bridge. It should be mended by morning.' : B.hint);
  return true;
});

export function hitQuarryRock(x, y) {
  const S = me(), k = `${x},${y}`, r = S.quarryRocks[k];
  if (!r) return false;
  if (!useEnergy(QUARRY.energy)) return true;
  swingAt(x, y, 'pick', () => breakQuarryRock(x, y, r));   // v425: as the pick lands
  return true;
}
// One pickaxe blow landing on quarry rock r at (x, y), if it still stands there.
function breakQuarryRock(x, y, r) {
  const S = me(), k = `${x},${y}`;
  if (S.quarryRocks[k] !== r) return;
  r.hp -= tier(S, 'pick').power + (S.toolEnch.pick === 'powerful' ? 1 : 0);
  if (r.hp > 0) { changed(); return; }
  const rock = ROCKS[r.t];
  const n = rock.amount[0] + Math.floor(Math.random() * (rock.amount[1] - rock.amount[0] + 1)) + (rock.item !== 'stone' && has('miner') ? 1 : 0) + (rock.item !== 'stone' && S.mastery.claimed.includes('mining') ? 1 : 0);
  addItem(rock.item, n);
  const coal = rock.item === 'stone' && Math.random() < COAL_FROM_STONE;
  if (coal) addItem('coal');
  let geode = null;
  if (Math.random() < QUARRY.geode * (has('excavator') ? 2 : 1)) { geode = Math.random() < 0.7 ? 'geode' : 'frostgeode'; addItem(geode); }
  delete S.quarryRocks[k];
  MAPS[MAP].grid[y][x] = TILE.stoneFloor;
  retile(MAP, [[x, y]]);   // v381
  emit('gather', { skill: 'mining', item: rock.item, xp: rock.xp });
  if (rock.item !== 'stone' || coal || geode) notify(`+${counted(rock.item, n)}${coal ? ', +1 Coal' : ''}${geode ? `, ${an(ITEMS[geode].name.toLowerCase())}` : ''}`);
  changed();
}

addInteraction(USE.mineRock, ({ tx, ty, mapId, item }) => {
  if (mapId !== MAP || item !== 'pick') return false;
  if (!hitQuarryRock(tx, ty)) notify('Nothing to break there.');
  return true;
});

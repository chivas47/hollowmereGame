// Bombs, Hollow treasure chests and geodes (v37).
// Bombs: thrown from the kit onto the floor you face in the Hollow; after FUSE seconds every rock within the
// radius breaks (as if mined, without energy), monsters inside take damage and so do you, at half.
// Chests: a floor in FLOOR_FINDS holds a chest with its find until opened; from floor 10 other floors sometimes hold
// one with materials, geodes, bombs or a gem. Geodes come from rocks (systems/mine.js) and Bram cracks them for 25g.
import { HP_SCALE } from '../data/monsters.js';
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify, retile } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction, addEntities, addLayer } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS, SOLID } from '../data/maps.js';
import { ITEMS, counted } from '../data/items.js';
import { PLACEABLES } from '../data/crafting.js';
import { WEAPONS } from '../data/weapons.js';
import { GATES } from '../data/hidden.js';
import { BOMBS, FUSE, BLAST_RING, CHEST_SPOT, chestLoot, GEODE_LOOT, CRACK_COST } from '../data/guild.js';
import { drawBomb, drawBlast } from '../render/sprites.js';
import { casterOf } from './castshadows.js';
import { MINE, breakRock, breakCrack, floorBand, addFloorClock, onFloorGone } from './mine.js';
import { asFarmer, everyoneOn } from './partner.js';
import { mover } from './world.js';
import { zoneOf } from '../data/zones.js';
import { creaturesOn, hitMonster } from './monsters.js';
import { hurtPlayer } from './health.js';
import { giveFind, wearing, owns, describePiece, LOST } from './gear.js';
import { dropGear } from './gearRolls.js';
import { GEAR_DROPS } from '../data/affixes.js';
import { giveKey } from './hidden.js';
import { addItem } from './quality.js';
import { TILE } from '../data/tiles.js';

const roll = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// ---- Bombs ----
export const bombs = [];   // lit bombs on this floor: { kind, x, y (tile), t (seconds left), who (threw it) }
const blasts = [];         // drawn bursts: { x, y (px), radius (px), t }

// Throws the selected bomb onto a tile. Returns true when it was lit.
export function throwBomb(tx, ty) {
  const S = me(), kind = S.kitSel;
  if (PLACEABLES[kind]?.kind !== 'bomb' || !(S.kit[kind] > 0)) return false;
  if (S.map !== 'mine') { notify('Bombs are for the Hollow.'); return false; }
  const t = MAPS.mine.grid[ty]?.[tx];
  if (!t || SOLID.has(t) || bombs.some((b) => b.x === tx && b.y === ty)) { notify('Throw it onto open floor.'); return false; }
  S.kit[kind]--;
  bombs.push({ kind, x: tx, y: ty, t: FUSE, who: mover() });
  emit('sfx', 'place');
  changed();
  return true;
}

// A burst at a point (px): breaks rocks and hurts monsters within radius tiles, and every farmer there unless safe.
export function explode(px, py, radius, damage, safe = false) {
  if (mapNow() !== 'mine') return;
  const reach = radius * T, cx = Math.floor(px / T), cy = Math.floor(py / T), R = Math.ceil(radius);
  let broke = 0;
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    if (Math.hypot(x - cx, y - cy) <= radius && MINE.rocks[`${x},${y}`] && breakRock(x, y, true)) broke++;
    else if (Math.hypot(x - cx, y - cy) <= radius && MINE.cracks?.[`${x},${y}`]) breakCrack(x, y);   // v366: cracked walls
  }
  for (const m of creaturesOn('mine')) {
    const d = Math.hypot(m.x - px, m.y - py);
    if (d <= reach + 6) hitMonster(m, damage * HP_SCALE, ((m.x - px) / (d || 1)) * 200, ((m.y - py) / (d || 1)) * 200);   // v404: on creatures' health scale; you still take the plain half below
  }
  if (!safe) everyoneOn('mine', () => { if (Math.hypot(me().x - px, me().y - py) <= reach + 6) hurtPlayer(damage / 2 * (G.S.read.includes('pw_blaster') ? 0.25 : 1), px, py, { type: 'fire' }); });   // v40: Blaster's Handbook
  blasts.push({ x: px, y: py, radius: reach + 8, t: 0.4 });
  emit('sfx', 'boom');
  if (broke > 1) notify(`The blast broke ${broke} rocks.`);
}

addFloorClock((dt) => {   // a lit fuse waits out a cutscene
  for (const b of [...bombs]) {
    b.t -= dt;
    if (b.t > 0) continue;
    bombs.splice(bombs.indexOf(b), 1);
    const def = BOMBS[b.kind];
    const burst = () => explode(b.x * T + 8, b.y * T + 8, def.radius, def.damage);
    if ((b.who === 'p2' ? G.P2 : G.S)?.map === 'mine') asFarmer(b.who, burst); else burst();   // 449: what it breaks is whoever's threw it
  }
  for (const k of [...blasts]) { k.t -= dt; if (k.t <= 0) blasts.splice(blasts.indexOf(k), 1); }
});
onFloorGone(() => { bombs.length = 0; blasts.length = 0; });

// v37: the blast ring (the lodge's reward for serpents): a defeated monster bursts. It never hurts you.
on('monster:slain', ({ x, y, map }) => {
  if (map === 'mine' && mapNow() === 'mine' && wearing('blastring')) explode(x, y - 4, BLAST_RING.radius, BLAST_RING.damage, true);
});

// USE.thrown, with the home charm: the kit throws a bomb at the tile you face.
addInteraction(USE.thrown, ({ tx, ty, item }) => {
  if (item !== 'kit' || PLACEABLES[me().kitSel]?.kind !== 'bomb' || !(G.S.kit[me().kitSel] > 0)) return false;
  throwBomb(tx, ty);
  return true;
});

addEntities(() => (mapNow() !== 'mine' ? [] : bombs.map((b) => ({ y: b.y * T + 14, shadow: casterOf('bomb', b.x * T + 8, b.y * T + 14), draw: (c) => drawBomb(c, b.x * T + 8, b.y * T + 14, b.kind, b.t) }))));
addLayer(60, (c) => { if (mapNow() === 'mine') blasts.forEach((k) => drawBlast(c, k.x, k.y, k.radius, 1 - k.t / 0.4)); });

// ---- Treasure chests ----
// v380 (roadmap 121d): every chest on a floor, by its tile: MINE.chests { "x,y": { x, y, find } } (find: a FLOOR_FINDS
// key, or null for a chest of loot by depth). Cleared when a floor is built (systems/mine.js genFloor), so a chest a floor
// type places while laying out its floor (systems/floors.js) is kept; any number of chests can stand on one floor.
export function placeChest(x, y, find = null) {
  MINE.chests[`${x},${y}`] = { x, y, find };
  MAPS.mine.grid[y][x] = TILE.chest;
}
on('mine:floor', ({ floor, rng: R, zone, eff, special }) => {
  const Z = zoneOf(zone), g = MAPS.mine.grid, find = Z.finds?.[floor];   // v38: the cavern has loot chests only, more often; v67: so does the peak (v380: data/zones.js finds, chest; v394: only the Hollow has finds)
  if (find && !G.S.finds.includes(floor)) placeChest(CHEST_SPOT.x, CHEST_SPOT.y, find);
  else if (!special && eff >= 10 && R() < Z.chest) {   // v367: no random chest in a camp or lair
    for (let guard = 0; guard < 200; guard++) {
      const x = 1 + Math.floor(R() * (g[0].length - 2)), y = 1 + Math.floor(R() * (g.length - 2));   // v366: the floor's own size
      if (g[y][x] === TILE.caveFloor && !(x <= 4 && y <= 4)) { placeChest(x, y); break; }
    }
  }
});

// Opens the chest at a tile (v380; with no tile, the first on the floor); returns what was in it as text.
export function openChest(tx, ty) {
  const S = me(), key = tx === undefined ? Object.keys(MINE.chests)[0] : `${tx},${ty}`, c = MINE.chests[key];
  if (!c) return null;
  MAPS.mine.grid[c.y][c.x] = TILE.caveFloor;
  delete MINE.chests[key];
  emit('sfx', 'pickup');
  retile('mine', [[c.x, c.y]]);
  let got;
  if (c.find) {
    S.finds.push(MINE.floor);
    giveFind(c.find, 'In the chest you found');
    got = ITEMS[c.find]?.name || c.find;
    if (MINE.floor === GATES.keyFloor) giveKey();   // v45: the sewer key lies with floor 40's find
  } else if (Math.random() < GEAR_DROPS.chest) {   // v401 (roadmap 128b): a piece of gear, rolled at the floor's depth
    const uid = dropGear({ level: MINE.eff, band: floorBand() }, 'In the chest:');
    got = uid && uid !== LOST ? describePiece(uid).name : 'gear for the lost and found';
  } else {
    const loot = chestLoot(MINE.eff).filter(([k]) => !(WEAPONS[k] && owns(k)));   // v38: a weapon only once
    const [k, a, b] = loot[Math.floor(Math.random() * loot.length)], n = roll(a, b);
    if (WEAPONS[k]) { giveFind(k, 'In the chest you found'); changed(); return WEAPONS[k].name; }
    if (PLACEABLES[k]) S.kit[k] += n; else addItem(k, n);
    got = counted(k, n, true);
    notify(`In the chest: ${got}!`);
  }
  changed();
  return got;
}

addInteraction(USE.fixture, ({ tx, ty, tile, mapId }) => {
  if (mapId !== 'mine' || tile !== TILE.chest) return false;
  openChest(tx, ty);
  return true;
});

// ---- Geodes ----
export const GEODES = Object.keys(GEODE_LOOT);

// Cracks one geode of a kind at Bram's workbench. Returns { item, n } or null.
export function crackGeode(kind, free = false) {   // v372: free at the Geode Cathedral's anvil (systems/crystals.js)
  const S = me(), table = GEODE_LOOT[kind];
  if (!table || !(S.bag[kind] > 0) || (!free && S.gold < CRACK_COST)) return null;
  if (!free) pay(CRACK_COST);
  S.bag[kind]--;
  let r = Math.random(), pick = table[table.length - 1];
  for (const row of table) { if (r < row[1]) { pick = row; break; } r -= row[1]; }
  const [item, , min = 1, max = 1] = pick, n = roll(min, max);
  addItem(item, n);
  emit('geode:cracked', { kind });   // v68: the museum's artifact chance
  emit('gather', { skill: 'mining', xp: 3 });   // no item: the mining bonus does not copy what is inside
  emit('sfx', 'pickup');
  changed();
  return { item, n };
}

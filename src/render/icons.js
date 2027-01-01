// 16x16 hotbar icons. The seed slot draws the packet of the selected crop, the kit slot the selected object.
import { CROPS } from '../data/crops.js';
import { PLACEABLES } from '../data/crafting.js';
import { r } from './pixel.js';
import { drawFurnitureIcon, drawTap, drawDebris } from './sprites.js';
import { FURNITURE } from '../data/furniture.js';
import { drawPlaced, drawFruitTree, drawFence, drawGate, drawFloor, drawAlder } from './sprites.js';
import { PLACED_SIZES } from '../data/placedSizes.js';
import { PLACED_SHEET, TOOLS_SHEET, PACKET_SHEET, WEAPONS_SHEET, GEAR_SHEET, ITEMS_SHEET } from '../data/sprites.js';
import { ready, sheet, tinted, frame } from './sheets.js';
import { drawStatueIcon, statuesReady, STATUE_ICON } from './statues.js';

function rodPole(g) {
  for (let i = 0; i < 11; i++) r(g, 2 + i, 14 - i, 1, 1, '#8a5a32');
  r(g, 2, 13, 2, 2, '#5c371e'); r(g, 4, 11, 2, 2, '#a9b4bd');
}

const TOOL_ICONS = {
  hoe: (g) => { for (let i = 0; i < 9; i++) r(g, 3 + i, 13 - i, 2, 2, '#8a5a32'); r(g, 10, 2, 5, 3, '#a9b4bd'); r(g, 10, 4, 2, 2, '#7f8a93'); },
  rod: (g) => {
    rodPole(g);
    r(g, 13, 3, 1, 8, '#e8e0d0'); r(g, 12, 11, 3, 2, '#d8484a'); r(g, 12, 11, 3, 1, '#f4ead2');
  },
  rodPole,
  pick: (g) => {
    for (let i = 0; i < 10; i++) r(g, 3 + i, 13 - i, 2, 2, '#8a5a32');
    r(g, 6, 2, 3, 2, '#9aa3ab'); r(g, 9, 3, 3, 2, '#9aa3ab'); r(g, 12, 5, 2, 3, '#9aa3ab'); r(g, 4, 3, 2, 2, '#7f8a93'); r(g, 13, 8, 1, 2, '#7f8a93');
  },
  sword: (g) => {
    for (let i = 0; i < 9; i++) r(g, 5 + i, 10 - i, 2, 2, '#d7dce2');
    r(g, 13, 1, 1, 1, '#ffffff'); r(g, 3, 9, 5, 2, '#8a5a32'); r(g, 4, 11, 2, 2, '#6e4626'); r(g, 2, 13, 2, 2, '#e9b44c');
  },
  axe: (g) => {
    for (let i = 0; i < 10; i++) r(g, 4 + i, 14 - i, 2, 2, '#8a5a32');
    r(g, 9, 1, 5, 6, '#9aa3ab'); r(g, 8, 2, 1, 4, '#9aa3ab'); r(g, 13, 2, 2, 4, '#c9ccd6'); r(g, 10, 3, 2, 2, '#7f8a93');
  },
  pan: (g) => {   // v42
    r(g, 2, 7, 12, 5, '#8a5a32'); r(g, 3, 6, 10, 1, '#a5753f'); r(g, 4, 8, 8, 3, '#b08a5a'); r(g, 6, 9, 2, 1, '#e9c46a'); r(g, 9, 9, 1, 1, '#e9c46a');
    r(g, 13, 8, 3, 2, '#6e4626');
  },
  can: (g) => {
    r(g, 3, 6, 8, 7, '#7d9bb3'); r(g, 3, 6, 8, 1, '#a3bfd3'); r(g, 11, 7, 3, 2, '#7d9bb3'); r(g, 13, 5, 2, 2, '#7d9bb3');
    r(g, 5, 3, 4, 1, '#5d7a90'); r(g, 4, 4, 1, 2, '#5d7a90'); r(g, 9, 4, 1, 2, '#5d7a90'); r(g, 4, 12, 6, 1, '#5d7a90');
  },
};

// sel: the crop for the 'seeds' slot, the placeable for the 'kit' slot, the weapon (data/weapons.js) for the weapon slot, or a tool's tier.
// px across the canvas an icon wants: 32 for the pictures that are that big (187: weapons; 297: statues; 300: as big as a placed object stands, up to 32), once they have loaded.
export function iconSize(kind, sel) {
  if (kind === 'sword' && ready(WEAPONS_SHEET.sheet)) return WEAPONS_SHEET.size;
  if (kind !== 'kit') return 16;
  if (PLACEABLES[sel]?.boss) return statuesReady() ? STATUE_ICON : 16;
  return PLACED_SIZES[sel] && ready(PLACED_SHEET.sheet) ? Math.min(32, Math.max(16, PLACED_SIZES[sel][1] + (PLACED_SIZES[sel][1] & 1))) : 16;   // 300: what is placed fills its icon
}
// 430: where items.png holds a kit thing that has no picture on placed.png, or -1.
export const kitPicture = (key) => ITEMS_SHEET.order.indexOf(`kit_${key}`);
// 371: a seed packet with its crop on it is drawn from the crop's own icon (render/itemIcons.js, which imports this file).
let drawPacket = () => null;
export const packetsFrom = (fn) => { drawPacket = fn; };
export function drawIcon(g, kind, sel) {
  g.clearRect(0, 0, g.canvas?.width || 16, g.canvas?.height || 16, 2);
  const [wk, wt] = String(sel).split(':'), wi = WEAPONS_SHEET.order.indexOf(wk);   // each weapon its own picture, at its tier (weaponArt)
  if (wi >= 0 && ready(WEAPONS_SHEET.sheet)) {   // 187: 32 px pictures, whole on a 32 px canvas
    const z = WEAPONS_SHEET.size, w = g.canvas?.width || 16;
    g.imageSmoothingEnabled = false;
    return g.drawImage(sheet(WEAPONS_SHEET.sheet).img, wi * z, Math.min(WEAPONS_SHEET.tiers - 1, +wt || 0) * z, z, z, 0, 0, w, w);
  }
  const ti = TOOLS_SHEET.order.indexOf(kind);   // v90: tools from the tool sheet once it has loaded
  if (ti >= 0 && ready(TOOLS_SHEET.sheet)) return g.drawImage(sheet(TOOLS_SHEET.sheet).img, ti * 16, Math.min(TOOLS_SHEET.tiers - 1, +sel || 0) * 16, 16, 16, 0, 0, 16, 16);   // v411: sel is a tool's tier (toolTier)
  if (TOOL_ICONS[kind]) return TOOL_ICONS[kind](g);
  if (kind === 'kit') {
    const d = PLACEABLES[sel], own = kitPicture(sel);
    if (own >= 0 && ready(ITEMS_SHEET.sheet)) { frame(g, sheet(ITEMS_SHEET.sheet).img, own % ITEMS_SHEET.per, ITEMS_SHEET.size, 0, 0, Math.floor(own / ITEMS_SHEET.per)); return; }
    if (d?.kind === 'tree') return drawFruitTree(g, 0, 2, sel, 1, 0, 'Summer');
    if (d?.kind === 'fence') return drawFence(g, 0, 0, d.color, [false, true, false, true]);
    if (d?.kind === 'gate') return drawGate(g, 0, 0, false, true);
    if (d?.kind === 'floor') return drawFloor(g, 0, 0, sel, d.color);
    if (d?.kind === 'sprout') return drawAlder(g, 0, -2, 0, 'Summer');
    if (d?.kind === 'grass') return drawDebris(g, 0, 0, 'grass');
    if (d?.kind === 'tap') return drawTap(g, -4, 4, false);
    if (d?.kind === 'furniture') return drawFurnitureIcon(g, FURNITURE[sel], g.canvas?.width || 16, g.canvas?.height || 16, 2);
    if (d?.boss) return drawStatueIcon(g, d.boss, g.canvas?.width || 16);   // 143: a statue
    if (d) {   // 300: the whole of it, in the middle, a pixel for a pixel unless it is taller than the icon; 298: a lantern or a furnace alight
      const z = g.canvas?.width || 16, tall = PLACED_SIZES[sel]?.[1] || 14, k = Math.min(1, z / tall);
      g.save(); g.translate(z / 2 - 8 * k, Math.floor((z - tall * k) / 2)); g.scale(k, k); drawPlaced(g, 0, tall - 15, sel, null, true); g.restore(); return;
    }
    r(g, 2, 6, 12, 8, '#8a5a32'); r(g, 2, 6, 12, 1, '#a5753f'); r(g, 2, 9, 12, 1, '#6e4626'); r(g, 7, 6, 2, 8, '#6e4626');   // empty crate
    return;
  }
  const crop = sel;
  const c = CROPS[kind === 'seeds' ? crop : kind];
  if (!c) return;
  const own = drawPacket(g, kind === 'seeds' ? crop : kind);   // 302c
  if (own) return true;
  if (ready(PACKET_SHEET.sheet)) { g.drawImage(tinted(PACKET_SHEET.sheet, PACKET_SHEET.layers, [['main', c.color], ['second', c.top || c.color], ['ink', null]], 16), 0, 0); return own === false || null; }   // v90
  r(g, 3, 2, 10, 12, '#e8d9b5'); r(g, 3, 2, 10, 2, '#c9b083'); r(g, 6, 7, 4, 4, c.color);
  if (c.top) r(g, 6, 7, 4, 1, c.top);
  r(g, 7, 5, 2, 2, '#6fb552'); r(g, 3, 13, 10, 1, '#c9b083');
  return null;   // drawn again once its sheets have loaded
}

// 254: a piece of gear's own picture (gear.png), whole on the canvas: true when drawn, null until the sheet has loaded,
// false for a key it does not hold.
export const hasGearArt = (key) => GEAR_SHEET.order.includes(key);
export function drawGear(g, key) {
  const i = GEAR_SHEET.order.indexOf(key), z = GEAR_SHEET.size, w = g.canvas?.width || 16;
  if (i < 0) return false;
  if (!ready(GEAR_SHEET.sheet)) return null;
  g.imageSmoothingEnabled = false;
  g.drawImage(sheet(GEAR_SHEET.sheet).img, i % GEAR_SHEET.per * z, Math.floor(i / GEAR_SHEET.per) * z, z, z, 0, 0, w, w);
  return true;
}
export function gearIconURL(key) {
  const cv = document.createElement('canvas'); cv.width = cv.height = GEAR_SHEET.size;
  return drawGear(cv.getContext('2d'), key) ? cv.toDataURL() : null;
}

// A weapon's picture at a tier as a data URL (the Lodge's tempering rows), or null until weapons.png has loaded.
export function weaponIconURL(key, tier = 0) {
  if (!ready(WEAPONS_SHEET.sheet)) return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = WEAPONS_SHEET.size;
  drawIcon(cv.getContext('2d'), 'sword', `${key}:${tier}`);
  return cv.toDataURL();
}

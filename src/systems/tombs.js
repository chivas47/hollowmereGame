// v386 (roadmap 122f): the Buried Streets' sealed tombs (data/sunken.js TOMB; systems/hollowGen.js streets lays them out
// in MINE.features.tombs). Each tomb holds a chest and an umbrite seam behind its slab; its lever is set in a wall
// elsewhere in the town. Pulling it rolls the slab aside, and says which way the tomb lies. It follows the floor's
// tombs, not the band, so any floor built with tombs works this way.
import { G, mapNow, me } from '../core/game.js';
import { on, emit, notify, retile, changed } from '../core/events.js';
import { addInteraction, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { TOMB } from '../data/sunken.js';
import { MINE } from './mine.js';
import { placeChest } from './treasure.js';
import { TILE } from '../data/tiles.js';

const tombs = () => (mapNow() === 'mine' && MINE.features?.tombs) || [];
export const tombAt = (x, y) => tombs().find((t) => t.lever && t.lever.x === x && t.lever.y === y) || null;
// Which way (x, y) lies from where you stand: 'to the north-east', or 'close by'.
function way(x, y) {
  const dx = x - Math.floor(me().x / 16), dy = y - Math.floor((me().y - 2) / 16);
  if (Math.abs(dx) + Math.abs(dy) < 5) return 'close by';
  const ns = dy < -2 ? 'north' : dy > 2 ? 'south' : '', ew = dx < -2 ? 'west' : dx > 2 ? 'east' : '';
  return `to the ${ns}${ns && ew ? '-' : ''}${ew}`;
}

// Each tomb's chest, once the floor's creatures are placed (a floor's chests are cleared as it is built).
on('mine:floor', () => {
  const g = MAPS.mine.grid;
  for (const t of MINE.features?.tombs || []) if (g[t.chest.y]?.[t.chest.x] === TILE.caveFloor) placeChest(t.chest.x, t.chest.y);
});

// Pulls a tomb's lever: the slab rolls aside. Returns the tomb, or null.
export function pullLever(x, y) {
  const t = tombAt(x, y), g = MAPS.mine.grid;
  if (!t || g[y][x] !== TOMB.lever) return null;
  g[y][x] = TOMB.pulled;
  const cells = [[x, y]];
  if (g[t.seal.y][t.seal.x] === TOMB.seal) { g[t.seal.y][t.seal.x] = TOMB.open; cells.push([t.seal.x, t.seal.y]); }
  retile('mine', cells);
  emit('sfx', 'door');
  notify(`The lever grinds down. Somewhere ${way(t.seal.x, t.seal.y)}, a stone slab rolls aside.`);
  emit('tomb:opened', { x: t.seal.x, y: t.seal.y });
  changed();
  return t;
}
addPrompt(USE.ownUse, ({ tile, mapId }) => (mapId !== 'mine' ? null : tile === TOMB.lever ? 'Pull the lever' : tile === TOMB.seal ? 'A sealed tomb' : null));
addInteraction(USE.ownUse, ({ tx, ty, tile, mapId }) => {
  if (mapId !== 'mine') return false;
  if (tile === TOMB.lever) { pullLever(tx, ty); return true; }
  if (tile === TOMB.pulled) { notify('The lever is down. Its tomb stands open.'); return true; }
  if (tile === TOMB.seal) { notify('A stone slab seals this tomb. A lever somewhere in these streets would move it.'); return true; }
  return false;
});

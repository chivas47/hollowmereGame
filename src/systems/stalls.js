// v165 (roadmap 75f): the Saturday stalls (data/stalls.js). Funded at the quest board, they stand on the town green
// for good: their tiles are written whenever the game loads or the project is funded. Saturdays 9:00 to 14:00 the
// week's neighbour sells there (ui/stalls.js); otherwise facing the stall gives a note.
import { G, me } from '../core/game.js';
import { on, notify, emit, changed } from '../core/events.js';
import { addInteraction, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { ITEMS } from '../data/items.js';
import { STALLS } from '../data/stalls.js';
import { addItem } from './quality.js';
import { TILE } from '../data/tiles.js';

export const STALL = TILE.marketStall;   // the stall's tile (drawn by render/tiles.js stall)

export const stallsBuilt = (S = me()) => !!S.projects?.stalls;
export const stallsOpen = (S = me()) => stallsBuilt(S) && (S.day - 1) % 7 === STALLS.wd && S.time >= STALLS.open && S.time < STALLS.close;
export const sellerOf = (day) => STALLS.sellers[Math.floor((day - 1) / 7) % STALLS.sellers.length];
export const stallPrice = (item) => ITEMS[item].sell * STALLS.markup;

function raise() {
  if (!me() || !stallsBuilt()) return;
  const g = MAPS[STALLS.map].grid;
  for (const [x, y] of STALLS.tiles) if (g[y][x] !== STALL) { g[y][x] = STALL; emit('world:changed', STALLS.map); }
}
on('game:loaded', raise); on('state:changed', raise);

// Buys one of the week's goods: false when it is not for sale today or costs more than you have.
export function buyStall(item) {
  const S = me();
  if (!stallsOpen() || !sellerOf(S.day).items.includes(item) || S.gold < stallPrice(item)) return false;
  const price = stallPrice(item);
  S.gold -= price; addItem(item);
  emit('sfx', 'coin'); changed();
  return true;
}

const atStall = (tile, mapId) => mapId === STALLS.map && tile === STALL;
addInteraction(USE.furnishing, ({ tile, mapId }) => {
  if (!atStall(tile, mapId)) return false;
  if (stallsOpen()) emit('ui:stalls'); else notify(STALLS.shut);
  return true;
});
addPrompt(USE.furnishing, ({ tile, mapId }) => (atStall(tile, mapId) ? (stallsOpen() ? `Browse ${sellerOf(G.S.day).name}` : 'Look at the stall') : null));

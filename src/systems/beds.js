// 463: the beds the farmhouse makes up besides yours: farmer two's (v142), your spouse's or roommate's, and one for each
// child out of the crib. They are not saved: who needs one is read from the save and each goes on the first pair of
// floor tiles (head, foot) in its list with nothing on it (data/partner.js beds, data/homes.js HOUSE_BEDS), so no
// furniture is ever moved, and it stays there while it is needed. With no room, a person simply has no bed. syncBeds after anything that
// changes who lives here; it says world:changed only when a tile did. MAPS.house.double: the head tile of a spouse's bed that stands
// against yours, which render/tiles.js draws with it as one; theirs: wherever it is (systems/world.js bedOf: a farmer lies in their own).
import { G, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit } from '../core/events.js';
import { placeKey } from '../core/tilekey.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { PARTNER } from '../data/partner.js';
import { HOUSE_BEDS } from '../data/homes.js';
import { stageAt } from '../data/family.js';

let busy = false, beds = {};   // who: 'p2', 'spouse', 'child0'... -> { pair: [[x, y], [x, y]], tile }
export const bedFor = (who) => (beds[who] ? { x: beds[who].pair[0][0], y: beds[who].pair[0][1] } : null);

function wanted(S) {
  const out = [];
  if (G.S.partner?.played) out.push(['p2', PARTNER.beds, TILE.bed]);
  if (S.spouse) out.push(['spouse', S.roommate ? HOUSE_BEDS.roommate : HOUSE_BEDS.spouse, TILE.bed]);
  (S.children || []).forEach((c, i) => { if (stageAt(S.day - c.born) !== 'baby') out.push([`child${i}`, HOUSE_BEDS.child, TILE.childbed]); });
  return out;
}

function clear() {
  const g = MAPS.house.grid;
  for (const b of Object.values(beds)) for (const [x, y] of b.pair) if (g[y]?.[x] === b.tile) g[y][x] = TILE.boards;
  beds = {};
}

export function syncBeds() {
  const S = G.S && me(), g = MAPS.house.grid, was = beds, at = ([x, y]) => g[y]?.[x], look = () => JSON.stringify(g);
  if (!S) return;
  const before = look();
  clear();
  const stood = [G.S, G.P2].filter((f) => f?.map === 'house').map((f) => `${Math.floor(f.x / T)},${Math.floor((f.y - 2) / T)}`);   // nobody is walled in
  const free = (p) => p.every(([x, y]) => at([x, y]) === TILE.boards && !G.S.placed[placeKey('house', x, y)] && !stood.includes(`${x},${y}`));
  for (const [who, spots, tile] of wanted(S)) {
    const pair = was[who] && spots.includes(was[who].pair) && free(was[who].pair) ? was[who].pair : spots.find(free);
    if (!pair) continue;
    beds[who] = { pair, tile };
    for (const [x, y] of pair) g[y][x] = tile;
  }
  const b = S.spouse && !S.roommate && bedFor('spouse'), two = b && Math.abs(b.x - HOUSE_BEDS.yours[0]) === 1 && b.y === HOUSE_BEDS.yours[1] ? b : null;
  const redrawn = look() !== before || (MAPS.house.double?.x !== two?.x);
  MAPS.house.double = two; MAPS.house.theirs = S.spouse ? bedFor('spouse') : null;
  if (redrawn) { busy = true; try { emit('world:changed', 'house'); } finally { busy = false; } }
}
on('game:loaded', () => { clear(); syncBeds(); });
on('game:reset', () => { clear(); MAPS.house.double = MAPS.house.theirs = null; });
on('day:start', syncBeds);
// the house was rebuilt round them, or grew the room they wait for (saying so ourselves changes nothing more)
on('world:changed', (ids) => { if (!busy && (ids == null || [].concat(ids).includes('house'))) syncBeds(); });

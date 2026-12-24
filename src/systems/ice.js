// v369 (roadmap 120d): ice in the Frost Halls (data/hollow.js ICE). v375: how ice moves you is its traction
// (data/surfaces.js, systems/traction.js: momentum, little friction); here the ice cleats that grip (found by the
// Frozen Lake, Hollow floor 50) and the peg they hang on. Chargers skid past the end of a rush (systems/monsters.js).
import { G } from '../core/game.js';
import { changed, notify, retile } from '../core/events.js';
import { addInteraction, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { CLOTHES } from '../data/clothing.js';
import { ICE } from '../data/hollow.js';
import { giveFind } from './gear.js';
import { tileOf } from './world.js';

// Whether the tile under a point on a map is ice.
export const iceAt = (map, px, py) => { const { tx, ty } = tileOf(px, py); return MAPS[map]?.grid[ty]?.[tx] === ICE.tile; };   // v380: the tile under the feet, as everywhere else (world.js tileOf)
// Whether your shoes grip (the ice cleats).
export { grips } from './gear.js';   // v398: the boots worn as gear (systems/gear.js)

// The cleats' peg by the Frozen Lake: take them once; after that it hangs empty.
addInteraction(USE.ownUse, ({ tile, mapId }) => {
  if (mapId !== 'mine' || (tile !== ICE.peg && tile !== ICE.pegEmpty)) return false;
  if (tile === ICE.pegEmpty || G.S.wardrobe[ICE.cleats]) { notify('The peg is empty. The cleats are yours now.'); return true; }
  giveFind(ICE.cleats, 'On the old miners\' peg you found');
  const pegs = [];
  MAPS.mine.grid.forEach((row, y) => row.forEach((t, x) => { if (t === ICE.peg) { row[x] = ICE.pegEmpty; pegs.push([x, y]); } }));
  retile('mine', pegs);
  notify('Spiked soles: in these you keep your footing on ice. They guard your feet less than good boots.');
  changed();
  return true;
});
addPrompt(USE.ownUse, ({ tile, mapId }) => (mapId === 'mine' && tile === ICE.peg && !G.S.wardrobe[ICE.cleats] ? 'Take the cleats' : null));

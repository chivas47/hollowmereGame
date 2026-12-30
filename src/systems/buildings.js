// Things you interact with by facing a tile: stall, bin, well and pond. The door and bed are in systems/house.js.
import { G } from '../core/game.js';
import { WATER } from '../data/hollow.js';
import { emit, changed, notify } from '../core/events.js';
import { addInteraction, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { PLACEABLES } from '../data/crafting.js';
import { placeKey } from '../core/tilekey.js';
import { pickUp } from './placeables.js';
import { TILE } from '../data/tiles.js';

addInteraction(USE.building, ({ tile }) => {
  if (tile === TILE.shippingBin) { emit('ui:bin'); return true; }   // v236: the picker (ui/shipbin.js)
  return false;
});

// v30: a mini shipping bin ships like the big one (v236: opens the same picker). USE.ownUse: above opening other placed objects (fixture).
// The axe or pickaxe takes it back up.
addInteraction(USE.ownUse, ({ tx, ty, mapId, item }) => {
  const p = G.S.placed[placeKey(mapId, tx, ty)];
  if (PLACEABLES[p?.kind]?.kind !== 'bin') return false;
  if (item === 'axe' || item === 'pick') pickUp(tx, ty); else emit('ui:bin');
  return true;
});

addInteraction(USE.refill, ({ tile, item }) => {
  if (tile !== TILE.well && tile !== TILE.water && tile !== WATER) return false;   // v391: and the mines' still water (the Bellows Rest's pool)
  if (item === 'sword') return false;   // 259: a weapon swings, beside water as anywhere: a creature may be on you
  if (item !== 'can') { notify('Select the watering can to refill it here.'); return true; }
  G.S.water = G.S.maxw; notify('Watering can refilled.'); changed();
  return true;
});

// v112: the HUD's prompts for the bin, mini bins and water.
addPrompt(USE.ownUse, ({ tx, ty, mapId }) => (PLACEABLES[G.S.placed[placeKey(mapId, tx, ty)]?.kind]?.kind === 'bin' ? 'Open the shipping bin' : null));
addPrompt(USE.building, ({ tile }) => (tile === TILE.shippingBin ? 'Open the shipping bin' : null));
addPrompt(USE.refill, ({ tile, item }) => ((tile === TILE.well || tile === TILE.water || tile === WATER) && item === 'can' && G.S.water < G.S.maxw ? 'Refill the can' : null));

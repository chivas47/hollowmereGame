// v390 (roadmap 123a): quenching lava in the Ember Vent's Slag Galleries (data/climbs.js quench, QUENCH, COOLED).
// The watering can on a lava tile cools it to slag you can walk on, for the visit (floors are rebuilt every visit):
// one charge of water and a watering's energy a tile. Only where the band allows it, so the Hollow's Magma Rifts and
// their crumbling bridges stay as they are. A bigger can makes a longer bridge; an empty one makes none.
import { G, mapNow, me } from '../core/game.js';
import { emit, notify, retile, changed } from '../core/events.js';
import { addInteraction, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { LAVA } from '../data/hollow.js';
import { COOLED, QUENCH } from '../data/climbs.js';
import { zoneOf } from '../data/zones.js';
import { MINE } from './mine.js';
import { useEnergy } from './world.js';
import { swingAt } from './effects.js';

export const canQuench = () => mapNow() === 'mine' && !!zoneOf(MINE.zone).bands?.list.find((b) => b.id === (MINE.borrowed || MINE.band))?.quench;
// Pours the can on the lava at (x, y), which cools as the water reaches it (v425); returns whether it poured.
export function quench(x, y) {
  const S = me(), g = MAPS.mine.grid;
  if (!canQuench() || g[y]?.[x] !== LAVA.tile) return false;
  if (S.water < QUENCH.water) { notify('The can is empty. There is nothing to cool the lava with.'); return false; }
  if (!useEnergy(QUENCH.energy)) return false;
  swingAt(x, y, 'can', () => {   // v425: it hisses and sets as the water reaches it, on the floor it was poured on
    if (MAPS.mine.grid !== g || g[y]?.[x] !== LAVA.tile || S.water < QUENCH.water) return;
    if (S.toolEnch?.can !== 'bottomless') S.water -= QUENCH.water;
    g[y][x] = COOLED;
    retile('mine', [[x, y]]);
    emit('sfx', 'shellCrack');
    changed();
  });
  return true;
}
addPrompt(USE.quench, ({ tx, ty, tile, mapId, item }) => (mapId === 'mine' && item === 'can' && tile === LAVA.tile && canQuench() ? 'Cool the lava' : null));
addInteraction(USE.quench, ({ tx, ty, tile, mapId, item }) => {   // above the farm's watering (soil)
  if (mapId !== 'mine' || item !== 'can' || tile !== LAVA.tile || !canQuench()) return false;
  quench(tx, ty);
  return true;
});

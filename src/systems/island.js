// v65: Rook's boat to the island (data/isle.js). G.S.boatFixed once repaired; the island farm's soil is
// G.S.islandSoil (systems/world.js soilOf), where crops ignore seasons.
import { G, me } from '../core/game.js';
import { emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { placePlayer } from './world.js';
import { BOAT } from '../data/isle.js';
import { LOG } from '../data/isle.js';
import { fmtTime } from '../core/time.js';
import { playCutscene } from './cutscene.js';
import { TILE } from '../data/tiles.js';

export const canRepair = () => !G.S.boatFixed && Object.entries(BOAT.repair).every(([k, n]) => (G.S.bag[k] || 0) >= n);
export function repairBoat() {
  const S = me();
  if (!canRepair()) return false;
  for (const [k, n] of Object.entries(BOAT.repair)) S.bag[k] -= n;
  S.boatFixed = true;
  const told = () => notify('Rook helps you caulk the hull and wire up the old engine. The boat floats, and it even runs.');
  if (!playCutscene('boatMended', { then: told })) told();   // 209
  changed();
  return true;
}
export const boatRunning = () => G.S.time >= BOAT.from && G.S.time < BOAT.to;
// 274: Rook's father never charged the ones he liked; with his whole log found, neither does Rook.
export const fare = () => (G.S.isle.log.length >= LOG.length ? 0 : BOAT.fare);
export function sail() {
  const S = me();
  if (!S.boatFixed || !boatRunning() || S.gold < fare()) return false;
  pay(fare());
  placePlayer('island', 11, 13, 'up'); emit('map:changed', 'island');
  notify('Spray, gulls and a long green coast. Rook ties up at the island dock. "I\'ll be here when you want to go back."');
  changed();
  return true;
}
export function sailHome() {
  placePlayer('beach', 6, 11, 'up'); emit('map:changed', 'beach');
  notify('Rook brings you back across the bay.');
  changed();
  return true;
}
addInteraction(USE.fixture, ({ tile, mapId }) => {
  if (tile !== TILE.boat) return false;
  if (mapId === 'island') { sailHome(); return true; }
  if (mapId !== 'beach') return false;
  if (G.S.boatFixed && !boatRunning()) { notify(`Rook takes the boat out ${fmtTime(BOAT.from)} to ${fmtTime(BOAT.to)}.`); return true; }
  if (!G.S.boatFixed && playCutscene('boat', { then: () => emit('ui:boat') })) return true;   // 209: first what it is for, then the list
  emit('ui:boat');
  return true;
});

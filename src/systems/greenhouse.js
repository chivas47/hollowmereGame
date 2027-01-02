// Greenhouse: ordered at Bram's workbench, built overnight north of the path.
// Facing it on the farm walks you inside, to its own map where beds grow any crop in any season.
import { G, mapNow, me } from '../core/game.js';
import { playCutscene } from './cutscene.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { GREENHOUSE } from '../data/upgrades.js';
import { affordable } from './upgrades.js';
import { placePlayer } from './world.js';
import { placeBuilding } from './sites.js';
import { TILE } from '../data/tiles.js';

export const greenhouseBuilt = () => G.S.built.greenhouse === true;
const placeGreenhouse = () => placeBuilding('greenhouse');   // systems/sites.js writes the tiles

on('game:loaded', () => {
  if (mapNow() === 'greenhouse' && !greenhouseBuilt()) placePlayer('farm', 10, 3, 'down');
});

on('day:start', (report) => {
  if (G.S.built.greenhouse === 'pending') {
    G.S.built.greenhouse = true;
    report.built = report.built ? `${report.built} and greenhouse` : 'greenhouse';
    placeGreenhouse();
    playCutscene('greenhouse');   // v244 (84e): Bram hands it over by the door
  }
});

export function orderGreenhouse() {
  const S = me();
  if (S.built.greenhouse || !affordable(GREENHOUSE.cost, GREENHOUSE.needs)) return false;
  pay(GREENHOUSE.cost);
  Object.entries(GREENHOUSE.needs).forEach(([k, n]) => { S.bag[k] -= n; });
  S.built.greenhouse = 'pending';
  emit('building:ordered', 'greenhouse');   // 348: its scaffold (systems/sites.js)
  notify('Bram will build the greenhouse tonight.');
  changed();
  return true;
}

export function enterGreenhouse() {
  const i = GREENHOUSE.inside;
  placePlayer('greenhouse', i.x, i.y, i.dir);
  G.swing = null;
  emit('map:changed', 'greenhouse');
  notify('Greenhouse');
  changed();
}

addInteraction(USE.fixture, ({ tile, mapId }) => {
  if (mapId !== 'farm' || tile !== TILE.greenhouse) return false;
  enterGreenhouse();
  return true;
});

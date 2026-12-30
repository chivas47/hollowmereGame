// Fruit trees. Saplings are bought at the stall, go into the kit (slot 7) and are placed like any
// crafted object (systems/placeables.js keeps them in G.S.placed and blocks the tile). This module grows
// them, adds fruit each morning, picks it when you face the tree, and draws them y-sorted with people.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addEntities } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today } from '../core/time.js';
import { TREES, FRUIT, TREE_DAYS, TREE_HOLD, TREE_YEAR } from '../data/trees.js';
import { QUALITY } from '../data/quality.js';
import { drawFruitTree } from '../render/sprites.js';
import { inSight } from '../render/views.js';
import { soilOf, placedHere } from './world.js';
import { placeKey, parsePlaceKey } from '../core/tilekey.js';
import { addItem } from './quality.js';
import { lean } from './wind.js';
import { shiftOf } from '../render/sway.js';
import { over } from '../render/seeThrough.js';
import { casterOf } from './castshadows.js';   // roadmap 179
import { CASTERS } from '../data/casters.js';
import { TILE } from '../data/tiles.js';
import { An, an } from '../core/format.js';

const trees = () => Object.entries(G.S.placed).filter(([, p]) => TREES[p.kind]);
const indoors = (k) => parsePlaceKey(k).map === 'greenhouse';
const stage = (p) => Math.min(4, Math.floor((p.age || 0) / (TREE_DAYS / 4)));
// One quality tier per year after maturing, up to heirloom.
export const treeQuality = (p) => Math.min(3, Math.floor(Math.max(0, (p.age || 0) - TREE_DAYS) / TREE_YEAR));

// Morning: trees age every night in any season; mature trees fruit in their season (always indoors).
on('day:start', (report) => {
  const season = today().season;
  let fruit = 0;
  for (const [k, p] of trees()) {
    p.age = (p.age || 0) + 1;
    if (p.age < TREE_DAYS || (p.fruit || 0) >= TREE_HOLD) continue;
    if (indoors(k) || TREES[p.kind].season === season) { p.fruit = (p.fruit || 0) + 1; fruit++; }
  }
  report.fruit = fruit;
});

// Fruit left on outdoor trees drops when their season ends.
on('season:changed', ({ to }) => {
  for (const [k, p] of trees()) if (!indoors(k) && TREES[p.kind].season !== to) p.fruit = 0;
});

// USE.ownUse: just above opening placed objects (fixture), so facing a tree picks it instead.
addInteraction(USE.ownUse, ({ tx, ty, tile, mapId }) => {
  if (!soilOf(mapId) || tile !== TILE.placed) return false;
  const p = G.S.placed[placeKey(mapId, tx, ty)], t = TREES[p?.kind];
  if (!t) return false;
  const f = FRUIT[t.fruit];
  if (p.fruit > 0) {
    const n = p.fruit, q = treeQuality(p);
    addItem(t.fruit, n, q);
    p.fruit = 0;
    emit('sfx', 'pickup');
    const what = `${q ? `${QUALITY[q].name.toLowerCase()} ` : ''}${f.name}`;
    notify(`Picked ${n > 1 ? `${what} x${n}` : an(what)}.`);
    changed();
  } else if ((p.age || 0) < TREE_DAYS) {
    const left = TREE_DAYS - (p.age || 0);
    notify(`This ${f.name.toLowerCase()} tree fruits in ${left} ${left > 1 ? 'days' : 'day'}.`);
  } else {
    notify(mapId === 'greenhouse' ? `${An(f.name.toLowerCase())} grows here every morning, up to ${TREE_HOLD}.`
      : t.season === today().season ? `${An(f.name.toLowerCase())} grows each morning this season, up to ${TREE_HOLD}.` : `This tree fruits in ${t.season}.`);
  }
  return true;
});

addEntities(() => placedHere().filter((e) => TREES[e.p.kind] && inSight((e.x - 4) * T, (e.y - 4) * T, (e.x + 5) * T, (e.y + 3) * T)).map(({ p, x, y, map }) => ({
  y: (y + 1) * T - 1,
  shadow: casterOf('fruitTree', x * T, y * T, { h: Math.round(CASTERS.fruitTree.h * (0.3 + 0.175 * stage(p))), w: stage(p) < 2 ? 6 : CASTERS.fruitTree.w }),   // roadmap 179: a sapling's shadow is small
  // v103: crowns lean in the wind; 304: see-through over somebody behind one, always summer under glass
  draw: (c) => { const st = stage(p), X = x * T, h = 8 + st * 9, draw = () => drawFruitTree(c, X, y * T, p.kind, st, p.fruit || 0, map === 'greenhouse' ? 'Summer' : today().season, map === 'greenhouse' ? 0 : shiftOf(lean(X), st > 2 ? 2 : 1)); if (st < 2) draw(); else over(c, X - 4 - st, X + 20 + st, (y + 1) * T - 2, h, draw); },
})));

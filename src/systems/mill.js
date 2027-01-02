// The mill and the shed door (v30). Both buildings are placed by the player (systems/sites.js).
// Mill: put wheat or beets in; overnight they become flour and sugar, collected from the mill.
// Shed: facing it walks you inside, to its own map where machines and furniture can go.
import { G, mapNow, me } from '../core/game.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MILL, SHED } from '../data/upgrades.js';
import { placePlayer } from './world.js';
import { built } from './sites.js';
import { addItem } from './quality.js';
import { TILE } from '../data/tiles.js';
import { counted } from '../data/items.js';   // 420

export function millIn(k, n) {
  const S = me();
  if (!MILL.grinds[k] || !(n > 0) || (S.bag[k] || 0) < n) return false;
  S.bag[k] -= n; S.mill.in[k] = (S.mill.in[k] || 0) + n;
  emit('sfx', 'place'); changed();
  return true;
}

export function millCollect() {
  const S = me(), got = [];
  for (const [k, n] of Object.entries(S.mill.out)) {
    if (!n) continue;
    addItem(k, n); got.push(counted(k, n));
    S.mill.out[k] = 0;
  }
  if (got.length) emit('sfx', 'pickup');
  changed();
  return got;
}

on('day:end', (report) => {
  if (!built('mill')) return;
  let n = 0;
  for (const [k, c] of Object.entries(G.S.mill.in)) {
    if (!c) continue;
    const out = MILL.grinds[k];
    G.S.mill.out[out] = (G.S.mill.out[out] || 0) + c; G.S.mill.in[k] = 0; n += c;
  }
  if (n) report.milled = n;
});

export function enterShed() {
  const i = SHED.inside;
  placePlayer('shed', i.x, i.y, i.dir);
  G.swing = null;
  emit('map:changed', 'shed');
  notify('Shed');
  changed();
}

on('game:loaded', () => { if (mapNow() === 'shed' && !built('shed')) placePlayer('farm', 3, 5, 'down'); });

// USE.fixture, the band for things you open.
addInteraction(USE.fixture, ({ tile, mapId }) => {
  if (mapId !== 'farm') return false;
  if (tile === TILE.mill) { if (built('mill')) emit('ui:mill'); else notify('Bram is still building the mill.'); return true; }
  if (tile === TILE.shed) { if (built('shed')) enterShed(); else notify('Bram is still building the shed.'); return true; }
  if (tile === TILE.clockTower) { notify(built('clocktower') ? 'The clock tower keeps perfect time. Nothing creeps onto the farm any more.' : 'Bram is still building the clock tower.'); return true; }
  return false;
});

// v382 (roadmap 122a): the Drifts' sinking sand (data/sunken.js). Walking on it is slow (data/surfaces.js sand); stand
// on one tile of it SINK.still seconds (mining a rock, fighting, waiting) and it starts to give, then opens SINK.warn
// seconds later into a sinkhole. Still on it, you fall through: SINK.drop floors down at SINK.hurt of your health, as a
// shaft (systems/mine.js fallDown). Stepped off in time, the hole stays for the visit: drop through it on purpose.
// It follows the tiles, not the band, so any floor with sinking sand works this way.
import { mapNow } from '../core/game.js';
import { emit, notify, retile, changed } from '../core/events.js';
import { addInteraction, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { SAND, SINKING, SINKHOLE, SINK } from '../data/sunken.js';
import { playerTile, mover } from './world.js';
import { fallDown, addFloorClock, onFloorGone } from './mine.js';
import { everyoneOn } from './partner.js';

const stand = { you: null, p2: null };   // { key, t }: the sand tile each farmer stands on, and for how long
const giving = [];     // [{ x, y, t }]: tiles giving way, seconds before each opens
onFloorGone(() => { stand.you = stand.p2 = null; giving.length = 0; });

export const sinking = () => giving.map((s) => ({ ...s }));
function drop(caught) {
  notify(caught ? 'The sand swallows you!' : 'You let go and slide down through the sand.');
  emit('sfx', 'boom');
  fallDown(SINK.drop, SINK.hurt);
}
export function sandTurn(dt) {
  if (mapNow() !== 'mine') return;
  const g = MAPS.mine.grid;
  for (let i = giving.length - 1; i >= 0; i--) {
    const s = giving[i];
    if ((s.t -= dt) > 0) continue;
    giving.splice(i, 1);
    g[s.y][s.x] = SINKHOLE;
    retile('mine', [[s.x, s.y]]);
    let caught = false;
    everyoneOn('mine', () => { const { tx, ty } = playerTile(); if (!caught && s.x === tx && s.y === ty) { caught = true; drop(true); } });
    if (caught) return;   // a new floor: nothing else here matters
    changed();
  }
  everyoneOn('mine', () => {   // 449: under whichever farmer stands still
    const { tx, ty } = playerTile(), who = mover(), key = `${tx},${ty}`;
    if (g[ty]?.[tx] !== SAND) { stand[who] = null; return; }
    if (stand[who]?.key !== key) { stand[who] = { key, t: 0 }; return; }
    if ((stand[who].t += dt) < SINK.still) return;
    stand[who] = null;
    g[ty][tx] = SINKING;
    giving.push({ x: tx, y: ty, t: SINK.warn });
    retile('mine', [[tx, ty]]);
    emit('sfx', 'shellCrack');
    notify('The sand starts to give under your feet. Move!');
  });
}
addFloorClock(sandTurn);

addPrompt(USE.fixture, ({ tile, mapId }) => (mapId === 'mine' && tile === SINKHOLE ? `Drop through the sinkhole (${SINK.drop[0]} to ${SINK.drop[1]} floors)` : null));
addInteraction(USE.fixture, ({ tile, mapId }) => {
  if (mapId !== 'mine' || tile !== SINKHOLE) return false;
  drop(false);
  return true;
});

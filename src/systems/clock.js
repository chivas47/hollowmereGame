// Advances game time. Roadmap 138a: 2 am no longer ends the day. Sanity drains from then (systems/sanity.js) and
// at zero you collapse; still up at 6 am, the new day starts around you.
import { G } from '../core/game.js';
import { TICK } from '../core/constants.js';
import { changed } from '../core/events.js';
import { addUpdater } from '../core/registry.js';
import { sleep } from './days.js';
import { drainTick } from './sanity.js';
import { SANITY } from '../data/sanity.js';

addUpdater((dt) => {
  if (G.cut || G.cheat) return;   // v240: time stands still in a cutscene; v363: and in cheat mode (systems/cheats.js)
  G.clockAcc += dt;
  if (G.clockAcc < TICK) return;
  G.clockAcc -= TICK;
  G.S.time += 10;
  changed();
  drainTick(10);
  if (G.S.time >= SANITY.dawn && !G.cut) sleep(false, { awake: true });
});

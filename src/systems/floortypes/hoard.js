// v383 (roadmap 122b): a hoard floor in the Sunken Cavern: rich in gold and umbrite (data/floors.js hoard), no
// ladder rock; its toughest creature keeps the hoard (a crown over it) and the way down opens where it falls. Greed
// costs time: every ore rock is a reason to stay, and the keeper has to be beaten either way.
import { mapNow } from '../../core/game.js';
import { emit, changed, notify } from '../../core/events.js';
import { addLayer } from '../../core/registry.js';
import { drawBig } from '../../render/mineArt.js';
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { CAVERN } from '../../data/cavern.js';
import { ROCKS } from '../../data/minerals.js';
import { MONSTERS } from '../../data/monsters.js';
import { MINE } from '../mine.js';
import { creaturesOn } from '../monsters.js';
import { defineFloor } from '../floorTypes.js';
import { state, grid, nearOpen, openExits, rewardChest } from '../floorKit.js';
import { TILE } from '../../data/tiles.js';

const crown = (c, x, y) => { r(c, x - 3, y - 1, 7, 3, '#e9c46a'); r(c, x - 3, y - 3, 1, 2, '#e9c46a'); r(c, x, y - 3, 1, 2, '#e9c46a'); r(c, x + 3, y - 3, 1, 2, '#e9c46a'); r(c, x - 1, y, 1, 1, '#c8352f'); };
const GOLD = TILE.goldRock, UMBRITE = TILE.umbriteRock;

defineFloor('hoard', {
  // v385: the hoard leans to umbrite: each rock not already umbrite turns to it at the chance that brings umbrite to
  // umbrite times its usual share, then each rock left turns to gold toward gold times its share (a player who takes the
  // best rocks in reach finds them worth more here, not only more of them: tools/delve.mjs)
  layout({ g, roll }) {
    const H = FLOORS.hoard, gold = CAVERN.gold, um = CAVERN.umbrite(MINE.floor);
    const wantU = Math.min(H.most, um * H.umbrite), wantG = Math.min(H.most - wantU, gold * H.gold);
    const toU = Math.max(0, (wantU - um) / Math.max(0.01, 1 - um)), toG = Math.max(0, (wantG - gold) / Math.max(0.01, 1 - wantU - gold));
    let n = 0;
    for (const [k, rock] of Object.entries(MINE.rocks)) {
      const [x, y] = k.split(',').map(Number), t = g[y][x];
      if (!ROCKS[t] || t === UMBRITE) continue;
      const to = roll() < toU ? UMBRITE : t !== GOLD && roll() < toG ? GOLD : null;
      if (!to) continue;
      g[y][x] = to; rock.hp = ROCKS[to].hp; n++;
    }
    state().rich = n;
  },
  onFloor() {   // the keeper: the toughest creature that is not a pack, asleep as a rock or under the floor
    const fit = creaturesOn('mine').filter((m) => !m.hidden && !m.bs && !MONSTERS[m.kind]?.pack), m = fit.sort((a, b) => b.hp - a.hp)[0];
    if (!m) return;   // nobody to keep it: the engine opens a plain way down (the way-down rule)
    m.keeper = true; m.hp = Math.round(m.hp * FLOORS.hoard.tough);
    state().keeper = true;
  },
  onSlain({ keeper, x, y }) {
    if (!keeper) return;
    state().keeper = false;
    const spot = nearOpen(Math.floor(x / 16), Math.floor((y - 2) / 16), 0, 5) || nearOpen(2, 1, 1, 99);
    if (spot) { openExits(spot[0], spot[1]); rewardChest(spot[0], spot[1]); }   // v385: and the hoard's chest
    emit('sfx', 'levelup'); notify('The hoard\'s keeper falls. Its chest is yours, and a way down opens where it stood.');
    changed();
  },
  ready: () => !!state().keeper && creaturesOn('mine').some((m) => m.keeper),
  goal: () => (state().keeper ? FLOORS.hoard.goal : 'The way down is open.'),
  icon: crown,
});
// The crown over the keeper, bright even in the dark (over the darkness, 95).
addLayer(96, (c) => {
  if (mapNow() !== 'mine') return;
  for (const m of creaturesOn('mine')) if (m.keeper) drawBig(c, Math.round(m.x), Math.round(m.y - 20 - Math.sin(performance.now() / 300) * 2), crown);
});

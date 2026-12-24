// v380 (roadmap 121d; v379): a sunken ladder (the Flooded Galleries). No ladder rock; the rope ladder lies under a
// bubbling pool beside land you can stand on; one catch from that pool (systems/fishing.js fish:landed) brings it up.
import { r } from '../../render/pixel.js';
import { POOL } from '../../data/floors.js';
import { WATER } from '../../data/hollow.js';
import { distances } from '../hollowGen.js';
import { defineFloor } from '../floorTypes.js';
import { state, grid, openExits, rewardChest } from '../floorKit.js';
import { emit, changed, notify } from '../../core/events.js';
import { TILE } from '../../data/tiles.js';

defineFloor('sunken', {
  layout({ g, roll }) {
    const d = distances(g, 2, 1), pools = [];
    g.forEach((row, y) => row.forEach((t, x) => {
      if (t !== WATER) return;
      const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => g[b]?.[a] === TILE.caveFloor && d[b][a] > 8);
      if (shore) pools.push([x, y, shore, d[shore[1]][shore[0]]]);
    }));
    if (!pools.length) return;
    pools.sort((p, q) => q[3] - p[3]);
    const [x, y, shore] = pools[Math.floor(roll() * Math.min(5, pools.length))];
    g[y][x] = POOL; state().pool = { x, y, shore };
  },
  onFish({ tx, ty }) {
    const st = state(), p = st.pool;
    if (!p || tx !== p.x || ty !== p.y) return;
    grid()[p.y][p.x] = WATER; st.pool = null;
    openExits(p.shore[0], p.shore[1]);
    rewardChest(p.shore[0], p.shore[1]);
    emit('sfx', 'levelup');
    notify('Something heavy comes up with the fish: the old rope ladder, and a sodden chest tangled in it!');
    changed();
  },
  ready: () => !!state().pool,
  icon: (c, x, y) => { r(c, x - 3, y + 1, 7, 2, '#3a7a88'); r(c, x - 1, y - 3, 1, 4, '#8a6a42'); r(c, x + 1, y - 2, 1, 1, '#d8f0f2'); },   // water and a rope end
});

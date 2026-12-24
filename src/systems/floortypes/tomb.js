// v386 (roadmap 122f): a tomb floor in the Buried Streets. No ladder rock: the ladders stand in one of the floor's
// sealed tombs (systems/tombs.js), the one farthest from the landing; which slab its lever moves, you find out by
// pulling. Every tomb keeps its chest, so the search pays either way.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { TOMB } from '../../data/sunken.js';
import { MINE } from '../mine.js';
import { defineFloor } from '../floorTypes.js';
import { state, grid, placeExits } from '../floorKit.js';
import { TILE } from '../../data/tiles.js';

defineFloor('tomb', {
  layout({ g, roll }) {
    const tombs = (MINE.features?.tombs || []).filter((t) => t.lever && g[t.seal.y][t.seal.x] === TOMB.seal);
    if (!tombs.length) return;
    const far = tombs.sort((a, b) => (b.seal.x + b.seal.y) - (a.seal.x + a.seal.y))[0];
    const spots = far.cells.filter(([x, y]) => (x !== far.chest.x || y !== far.chest.y) && Math.hypot(x - far.seal.x, y - far.seal.y) > 1.5)
      .sort((A, B) => Math.hypot(A[0] - far.seal.x, A[1] - far.seal.y) - Math.hypot(B[0] - far.seal.x, B[1] - far.seal.y));
    for (const [x, y] of spots.slice(0, 2)) { delete MINE.rocks[`${x},${y}`]; g[y][x] = TILE.caveFloor; }   // room for the ladders
    placeExits(spots.slice(0, 2), roll);
    state().tomb = far;
  },
  ready: () => !!state().tomb,
  goal: () => (state().tomb && grid()[state().tomb.seal.y][state().tomb.seal.x] === TOMB.open ? 'The ladders\' tomb is open.' : FLOORS.tomb.goal),
  openGoal: true,
  icon: (c, x, y) => { r(c, x - 3, y - 3, 6, 6, '#8a7650'); r(c, x - 1, y - 2, 2, 4, '#4e4028'); r(c, x - 2, y - 1, 4, 1, '#4e4028'); },   // a sealed slab
});

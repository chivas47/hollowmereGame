// The Wilds' weeds are solid, like the farm's: you bump into one until it is cut. They never grow where they would be
// in the way: beside a path, an exit, a door or a building (the Hollow's mouth), on a neighbour's spot, or where they
// would cut any open ground off from the exits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emit } from '../src/core/events.js';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { PROP_TILES } from '../src/data/scenery.js';
import { NPCS } from '../src/data/npcs.js';
import { scheduleFor } from '../src/data/schedules.js';
import { spawnForage, cutWildWeed } from '../src/systems/forage.js';
import { blocked } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

const grid = () => MAPS.wilds.grid;
const centre = (x, y) => [x * T + 8, y * T + 10];
const BESIDE_OK = new Set(['g', 'T', 'R', 'O', 'Y', ...Object.values(PROP_TILES)]);

// Open tiles reachable from the exits, weeds and all.
function reachable() {
  const g = grid(), seen = new Set(), q = [];
  g.forEach((row, y) => row.forEach((t, x) => { if (t === 'E') { seen.add(`${x},${y}`); q.push([x, y]); } }));
  for (let i = 0; i < q.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = q[i][0] + a, y = q[i][1] + b, t = g[y]?.[x];
    if (t === undefined || SOLID.has(t) || seen.has(`${x},${y}`)) continue;
    seen.add(`${x},${y}`); q.push([x, y]);
  }
  return seen;
}

test('a weed in the Wilds blocks you until it is cut', () => {
  freshFarm({ map: 'wilds' });
  spawnForage();
  assert.ok(G_weeds().length > 0, 'weeds grew');
  const { x, y } = G_weeds()[0];
  assert.equal(grid()[y][x], 'Y');
  assert.ok(blocked(...centre(x, y), undefined, 'wilds'), 'solid while it stands');
  assert.ok(cutWildWeed(x, y));
  assert.equal(grid()[y][x], 'g');
  assert.ok(!blocked(...centre(x, y), undefined, 'wilds'), 'open once cut');
});

test('weeds never grow in the way, and no open ground is ever cut off', () => {
  const spots = new Set();
  for (const def of NPCS) for (let day = 1; day <= 112; day++) for (const b of scheduleFor(def, day)) if (b.map === 'wilds') for (const [x, y] of b.path) spots.add(`${x},${y}`);
  freshFarm({ map: 'wilds' });
  const before = reachable();   // no weeds yet (a closed pocket by the lodge is out of reach on its own)
  for (let day = 0; day < 200; day++) {
    spawnForage();
    const weeds = new Set(G_weeds().map((w) => `${w.x},${w.y}`));
    // every open tile is still reachable: none walled in by weeds
    const open = reachable(), g = grid();
    for (const k of before) assert.ok(open.has(k) || weeds.has(k), `day ${day}: ${k} is cut off by weeds`);
    for (const k of weeds) {
      const [x, y] = k.split(',').map(Number);
      assert.ok(!spots.has(k), `day ${day}: a weed on a neighbour's spot at ${k}`);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        assert.ok(BESIDE_OK.has(g[y + b][x + a]), `day ${day}: a weed at ${k} beside '${g[y + b][x + a]}'`);
      }
    }
  }
  // the Hollow's mouth path in particular
  for (const k of ['11,2', '13,2', '11,3', '13,3']) assert.ok(!G_weeds().some((w) => `${w.x},${w.y}` === k));
});

test('weeds saved where a weed may no longer grow go on load; the rest stand solid', () => {
  const S = freshFarm({ map: 'wilds' });
  spawnForage();
  const ok = G_weeds()[0];
  S.wildWeeds = [{ x: 11, y: 2 }, { ...ok }];   // beside the Hollow's mouth path (a save from before the fix)
  emit('game:loaded');
  assert.deepEqual(S.wildWeeds, [ok]);
  assert.equal(grid()[2][11], 'g', 'the mouth path stays open');
  assert.equal(grid()[ok.y][ok.x], 'Y');
});

function G_weeds() { return G.S.wildWeeds; }

// 259: a weapon swings beside water. The refill hint used to take the press, so a creature on you there went unhit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { HOTBAR } from '../src/data/hotbar.js';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { WATER } from '../src/data/hollow.js';
import { act } from '../src/systems/interact.js';
import { enterMine } from '../src/systems/mine.js';
import { slimes, spawnAt } from '../src/systems/monsters.js';
import { placePlayer } from '../src/systems/world.js';
import '../src/systems/buildings.js';
import { freshFarm } from './setup.mjs';

const said = [];
on('toast', (t) => said.push(t));
// Facing `tile` with a tool in hand and a creature on you: one press.
function press(tile, tool) {
  freshFarm(); G.paused = false; G.cut = null; G.swing = null; G.P2 = null;
  enterMine(5, 'hollow'); G.cut = null; slimes.length = 0;
  for (let y = 6; y < 11; y++) for (let x = 8; x < 14; x++) MAPS.mine.grid[y][x] = TILE.caveFloor;
  placePlayer('mine', 10, 8, 'right');
  for (let i = 0; i < 120; i++) runUpdaters(1 / 60);   // whatever the test before left swinging
  MAPS.mine.grid[8][11] = tile; G.S.slot = HOTBAR.indexOf(tool); G.S.water = 0; said.length = 0;
  const [m] = spawnAt('mine', [{ kind: 'golem', x: 11, y: 8 }]);
  Object.assign(m, { x: G.S.x + 15, y: G.S.y, hp: 1000 });
  act();
  for (let i = 0; i < 20; i++) runUpdaters(1 / 60);
  return { hit: m.hp < 1000, hint: said.some((t) => t.startsWith('Select the watering can')) };
}

test('a weapon swings at a creature beside water or a well, as it does on open floor', () => {
  for (const [name, tile] of [['floor', TILE.caveFloor], ['a pond', TILE.water], ['a well', TILE.well], ['cave water', WATER]]) {
    assert.deepEqual(press(tile, 'sword'), { hit: true, hint: false }, name);
  }
});
test('the can still fills there, and another tool still gets the hint', () => {
  press(WATER, 'can'); assert.equal(G.S.water, G.S.maxw);
  assert.equal(press(WATER, 'hoe').hint, true);
});

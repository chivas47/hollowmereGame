// Roadmap 122d: Stardew's ladder rule (data/minerals.js LADDER_CHANCE). Any rock the ladder could hide under may show
// it (2%, more on a lucky day, more once the floor's creatures are down), besides the one it hides under, so a big
// floor's ladder turns up long before half its rocks are broken.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { LADDER_CHANCE } from '../src/data/minerals.js';
import { ICE } from '../src/data/hollow.js';
import { MINE, enterMine, breakRock } from '../src/systems/mine.js';
import { slimes } from '../src/systems/monsters.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const go = (day) => { freshFarm(); G.S.day = day; G.S.cutscenes.hollow = G.S.cutscenes.cavern = 1; G.S.luck = 0; };
// breaks the floor's rocks in a fixed order (top left first) until a way down shows; how many it took, of how many
function search() {
  const keys = Object.keys(MINE.rocks).sort((a, b) => { const [ax, ay] = a.split(',').map(Number), [bx, by] = b.split(',').map(Number); return ay - by || ax - bx; });
  let n = 0;
  for (const k of keys) {
    if (MINE.exits.length || MAPS.mine.grid.flat().includes('!')) break;
    const [x, y] = k.split(',').map(Number);
    for (let i = 0; i < 20 && MINE.rocks[k]; i++) breakRock(x, y, true);
    n++;
  }
  return [n, keys.length];
}

test('the ladder shows sooner than under its hidden rock alone, always, and the same way each time', () => {
  const run = () => { let took = 0; for (let day = 1; day <= 40; day++) { go(day); enterMine(4, 'cavern', 'plain'); const [n] = search(); assert.ok(MINE.exits.length >= 1 || MAPS.mine.grid.flat().includes('!'), `day ${day}: a way down`); took += n; } return took; };
  const withChance = run();
  assert.equal(run(), withChance, 'the same floors give the same searches (a seed per floor)');
  const base = LADDER_CHANCE.base, luck = LADDER_CHANCE.luck, cleared = LADDER_CHANCE.cleared;
  Object.assign(LADDER_CHANCE, { base: 0, luck: 0, cleared: 0 });   // the hidden rock alone, as before v384
  let alone;
  try { alone = run(); } finally { Object.assign(LADDER_CHANCE, { base, luck, cleared }); }
  assert.ok(withChance < alone * 0.75, `a Drifts floor: ${withChance} rocks against ${alone} with the hidden rock alone`);
});

test('rocks the ladder may not hide under never show it (on ice in the Frost Halls)', () => {
  for (let day = 1; day <= 15; day++) {
    go(day); enterMine(44, 'hollow', 'plain');
    for (const k of Object.keys(MINE.rocks)) {
      const [x, y] = k.split(',').map(Number);
      if (MINE.rocks[k].under === ICE.tile) assert.ok(!MINE.ladderable.has(k));
    }
  }
});

test('a floor whose creatures are down shows its ladder sooner (Stardew: +4%)', () => {
  assert.equal(LADDER_CHANCE.base, 0.02); assert.equal(LADDER_CHANCE.cleared, 0.04);
  let withThem = 0, without = 0;
  for (let day = 1; day <= 40; day++) {
    go(day); enterMine(7, 'hollow', 'plain'); withThem += search()[0];
    go(day); enterMine(7, 'hollow', 'plain'); slimes.length = 0; without += search()[0];
  }
  assert.ok(without < withThem, `cleared ${without} rocks against ${withThem}`);
});

// Found by tools/delve.mjs (122d): a lost miner hemmed in by rocks opened no way down, and the floor had none.
import { runInteractions } from '../src/core/registry.js';
import { MINER } from '../src/data/floors.js';
test('a lost miner hemmed in by rocks still opens a way down', () => {
  for (let day = 1; day <= 6; day++) {
    go(day); enterMine(15, 'cavern', 'miner');
    const g = MAPS.mine.grid;
    let at; g.forEach((row, y) => row.forEach((t, x) => { if (t === MINER) at = [x, y]; }));
    assert.ok(at, 'a miner');
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = at[0] + a, y = at[1] + b; if (g[y]?.[x] === 'f') { g[y][x] = 'r'; MINE.rocks[`${x},${y}`] = { hp: 1 }; } }   // rocks all round
    runInteractions({ tx: at[0], ty: at[1], tile: MINER, mapId: 'mine', item: 'hoe' });
    assert.ok(MINE.exits.length >= 1, `day ${day}: a way down`);
  }
});

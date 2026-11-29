// Roadmap 120i: rare floor modifiers in the Hollow, beside busy and treasure floors: dark floors (from floor 21) and
// rich seams (half the rocks one ore, by depth). Never on a landmark or a lair.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { MODIFIERS, modifierOf, richOre, specialOf } from '../src/data/hollow.js';
import { rng } from '../src/render/pixel.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { freshFarm } from './setup.mjs';

test('the odds: about one floor in twenty dark, one in sixteen rich; never on a special floor; not dark where it already is', () => {
  let dark = 0, rich = 0;
  for (let i = 0; i < 20000; i++) { const m = modifierOf(50, rng(i * 13 + 1)); if (m === 'dark') dark++; if (m === 'rich') rich++; }
  assert.ok(Math.abs(dark / 20000 - MODIFIERS.dark.chance) < 0.01, `dark ${dark}`);
  assert.ok(Math.abs(rich / 20000 - MODIFIERS.rich.chance) < 0.01, `rich ${rich}`);
  for (let i = 0; i < 2000; i++) {
    assert.equal(modifierOf(10, rng(i), { special: 'landmark' }), null);
    assert.notEqual(modifierOf(5, rng(i)), 'dark', 'no dark floors in the Rootways');
    assert.notEqual(modifierOf(65, rng(i), { dark: true }), 'dark', 'the crypts are dark already');
  }
  assert.deepEqual([richOre(5), richOre(40), richOre(41), richOre(80), richOre(81), richOre(200)], ['c', 'c', 'i', 'i', '%', '%']);
});

test('in the game: dark floors are dark, rich floors are half one ore, landmarks and lairs never have one', () => {
  freshFarm();
  const seen = { dark: 0, rich: 0 };
  for (let day = 1; day <= 12; day++) for (let f = 2; f <= 119; f++) {
    G.S.day = day; enterMine(f);
    if (specialOf(f, G.S.hollow.beaten)) { assert.equal(MINE.modifier, null, `floor ${f}`); continue; }
    if (!MINE.modifier) continue;
    seen[MINE.modifier]++;
    if (MINE.modifier === 'dark') assert.ok(MINE.dark, `floor ${f}: dark`);
    if (MINE.modifier === 'rich') {
      const rocks = Object.keys(MINE.rocks).map((k) => { const [x, y] = k.split(',').map(Number); return MAPS.mine.grid[y][x]; });
      const share = rocks.filter((t) => t === richOre(f)).length / rocks.length;
      assert.ok(share > 0.3, `floor ${f}: ${(share * 100).toFixed(0)}% ${richOre(f)} (a plain floor has about 10%)`);
    }
  }
  assert.ok(seen.dark > 20 && seen.rich > 30, JSON.stringify(seen));
});

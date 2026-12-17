// 134d: dressed for the weather. Out in rain everyone with gear has it on (an umbrella, a raincoat with its hood up, or
// a hood), indoors nobody does; snow winds a scarf on; breath shows on winter days outside; hats are held in a gale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NPCS } from '../src/data/npcs.js';
import { RAINWEAR, WIND_HATS, WEATHERWEAR } from '../src/data/wardrobe.js';
import { lookOf, personLayers } from '../src/data/people.js';
import { PERSON } from '../src/data/person.js';   // 183f: the sheet the game draws
import { dressFor, breathes, holdsHat } from '../src/systems/wardrobe.js';

const SPRING = 3, WINTER = 3 * 28 + 3, out = (weather, busy = false) => ({ weather, outside: true, busy });
const def = (id) => NPCS.find((n) => n.id === id);

test('every neighbour has a choice for rain, and every rain look is on the sprite sheet', () => {
  for (const d of NPCS) {
    assert.ok(RAINWEAR[d.id], d.id);
    for (const busy of [false, true]) {
      const p = dressFor(d, SPRING, out('rain', busy));
      for (const [band] of personLayers(p)) assert.ok(PERSON.layers.includes(band), `${d.id}: ${band}`);
    }
  }
});

test('in rain outside: an umbrella, a raincoat and hood, or a hood; some never bother', () => {
  assert.equal(dressFor(def('hester'), SPRING, out('rain')).umbrella, RAINWEAR.hester.umbrella);
  const tavi = dressFor(def('tavi'), SPRING, out('storm'));
  assert.deepEqual([tavi.outfit, tavi.shirt, tavi.hatStyle, lookOf(tavi).hat], ['coat', RAINWEAR.tavi.raincoat, 'hood', 'hood']);
  assert.equal(lookOf(dressFor(def('lio'), SPRING, out('rain'))).hat, 'hood');
  const odile = dressFor(def('odile'), SPRING, out('rain'));
  assert.deepEqual(odile, dressFor(def('odile'), SPRING));
  assert.ok(Object.values(RAINWEAR).filter((r) => r.umbrella).length >= 5, 'enough umbrellas to see');
});

test('indoors, or on a dry day, nobody wears rain gear', () => {
  for (const d of NPCS) {
    assert.deepEqual(dressFor(d, SPRING, { weather: 'rain', outside: false }), dressFor(d, SPRING), d.id);
    assert.deepEqual(dressFor(d, SPRING, out('sun')), dressFor(d, SPRING), d.id);
    assert.ok(!dressFor(d, SPRING, out('sun')).umbrella, d.id);
  }
});

test('hands busy with a doing: a hood instead of the umbrella', () => {
  const h = dressFor(def('hester'), SPRING, out('rain', true));
  assert.ok(!h.umbrella);
  assert.equal(lookOf(h).hat, 'hood');
});

test('a child keeps a child\'s body in rain gear', () => {
  const pip = dressFor(def('pip'), SPRING, out('rain'));
  assert.deepEqual([lookOf(pip).body, lookOf(pip).hat, lookOf(pip).outfit], ['child', 'hood', null]);
});

test('in snow everyone outside has a scarf on, and the ones who had one keep theirs', () => {
  for (const d of NPCS) {
    const p = dressFor(d, WINTER, out('snow')), own = dressFor(d, WINTER);
    assert.ok(p.scarf, d.id);
    if (own.scarf) assert.equal(p.scarf, own.scarf, d.id);
  }
});

test('breath shows outside in winter only', () => {
  assert.ok(breathes(WINTER, true));
  assert.ok(!breathes(WINTER, false));
  assert.ok(!breathes(SPRING, true));
});

test('a hat the wind could take is held on in a gale, a knit hat or a hood is not', () => {
  const strong = WEATHERWEAR.holdHat + 0.1;
  assert.ok(holdsHat({ hat: '#fff', hatStyle: 'straw' }, strong));
  assert.ok(holdsHat({ hat: '#fff' }, -strong), 'a hat without a shape is the straw one, either way the wind blows');
  assert.ok(!holdsHat({ hat: '#fff', hatStyle: 'straw' }, WEATHERWEAR.holdHat - 0.1));
  assert.ok(!holdsHat({ hat: '#fff', hatStyle: 'beanie' }, strong));
  assert.ok(!holdsHat({ hat: '#fff', hatStyle: 'hood' }, strong));
  assert.ok(!holdsHat({ hat: '#fff', hatStyle: 'top' }, strong, true), 'not with their hands busy');
  assert.ok(!holdsHat({ hatStyle: 'straw' }, strong), 'no hat');
  for (const k of WIND_HATS) assert.ok(PERSON.styles.hat.includes(k), k);
});

// 361: the quest board asks only for what can be in hand before the note comes down (systems/quests.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestable } from '../src/systems/quests.js';
import { QUEST } from '../src/data/quests.js';
import { CROPS } from '../src/data/crops.js';
import { FISH } from '../src/data/fish.js';
import { FORAGE } from '../src/data/forage.js';
import { dateParts } from '../src/core/time.js';
import { freshFarm } from './setup.mjs';

const SUMMER = 30, asks = (k, fields = {}) => { freshFarm({ day: SUMMER, ...fields }); return requestable().includes(k); };

test('a new farm is asked for nothing from a place still shut, in any season', () => {
  const SHUT = ['grove', 'railway', 'sewer', 'desert', 'island', 'cave', 'shrine'];
  for (let day = 1; day <= 112; day++) {
    freshFarm({ day });
    const list = requestable();
    assert.ok(list.length >= 3, `day ${day}: enough to fill the board`);
    for (const k of list) {
      const place = [FISH[k]?.water, FISH[k]?.map, FORAGE[k]?.area].find((p) => SHUT.includes(p));
      assert.equal(place, undefined, `day ${day}: ${k} lives in the ${place}`);
      assert.notEqual(FISH[k]?.spot, 'pot', `day ${day}: ${k} needs a crab pot`);
      if (CROPS[k]) assert.ok(CROPS[k].days < QUEST.lasts && !CROPS[k].shop, `day ${day}: ${k} takes ${CROPS[k].days} days`);
      const last = dateParts(day + 1).season;
      if (FISH[k]) assert.ok(FISH[k].seasons.includes(last), `day ${day}: ${k} is gone tomorrow`);
    }
  }
});

test('a place opened adds what lives there', () => {
  assert.equal(asks('cinderberry'), false);
  assert.equal(asks('cinderberry', { gates: { log: false, rubble: true, key: false } }), true);
  assert.equal(asks('glideskip', { gates: { log: true, rubble: false, key: false } }), true);
  assert.equal(asks('firefin', { boatFixed: true }), true);
});

test('a slow crop is asked for once enough of it is carried, or will be ripe in time', () => {
  assert.equal(asks('melon'), false);
  const bed = (age, n = 5) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${i},20`, { w: true, crop: { type: 'melon', age, dead: false } }]));
  assert.equal(asks('melon', { soil: bed(CROPS.melon.days - QUEST.lasts + 1) }), true);
  assert.equal(asks('melon', { soil: bed(CROPS.melon.days - QUEST.lasts) }), false, 'a day too young');
  assert.equal(asks('melon', { soil: bed(CROPS.melon.days - 2), day: 54 }), true);
  assert.equal(asks('melon', { soil: bed(CROPS.melon.days - 2), day: 55 }), false, 'autumn withers it first');
  assert.equal(asks('melon', { greenSoil: bed(CROPS.melon.days - 2), day: 56 }), true, 'the greenhouse does not');
  freshFarm({ day: SUMMER }).bag.melon = 5;
  assert.ok(requestable().includes('melon'));
});

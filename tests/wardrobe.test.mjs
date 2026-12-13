// 134c: a wardrobe through the year. Neighbours dress for the season (short sleeves and sun hats in summer, something
// warm on everyone in winter), out of work clothes on their day off, and out of aprons and overalls at a festival.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NPCS } from '../src/data/npcs.js';
import { WARDROBE, COAT_ALL_YEAR } from '../src/data/wardrobe.js';
import { festivalOn } from '../src/data/festivals.js';
import { dateParts } from '../src/core/time.js';
import { lookOf, personLayers } from '../src/data/people.js';
import { dressFor } from '../src/systems/wardrobe.js';

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const restOf = (id) => WARDROBE[id]?.rest?.days || [];
// The season's working days with no festival, for each neighbour.
const days = (season, id) => {
  const out = [], s = SEASONS.indexOf(season);
  for (let day = s * 28 + 1; day <= s * 28 + 28; day++) if (!festivalOn(dateParts(day)) && !restOf(id).includes((day - 1) % 7)) out.push(day);
  return out;
};

test('every neighbour has a wardrobe, and every piece in it is on the sprite sheet', () => {
  for (const def of NPCS) {
    assert.ok(WARDROBE[def.id], def.id);
    for (const season of SEASONS) {
      const p = dressFor(def, days(season, def.id)[0]), L = lookOf(p);
      if (p.outfit) assert.equal(L.outfit || L.jacket, p.outfit, `${def.id} ${season} outfit`);
      if (p.hat && p.hatStyle) assert.equal(L.hat, p.hatStyle, `${def.id} ${season} hat`);
      if (p.sleeves === 'short' && !p.small) assert.equal(L.arms, 'short', `${def.id} ${season} sleeves`);
      if (p.mittens) assert.ok(p.scarf || L.arms === 'short', `${def.id} ${season}: mittens match a scarf`);
    }
  }
});

test('in winter everyone wears something warm: a coat, a cardigan or a scarf', () => {
  for (const def of NPCS) for (const day of days('Winter', def.id)) {
    const p = dressFor(def, day);
    assert.ok(['coat', 'cardigan'].includes(p.outfit) || p.scarf, `${def.id} on day ${day} is dressed for summer`);
    assert.notEqual(p.sleeves, 'short', `${def.id} in short sleeves in winter`);
  }
});

test('in summer nobody wears a scarf, a knit hat or mittens, and coats only for a reason', () => {
  for (const def of NPCS) for (const day of days('Summer', def.id)) {
    const p = dressFor(def, day);
    assert.ok(!p.scarf, `${def.id}: a scarf in summer`);
    assert.ok(!(p.hat && p.hatStyle === 'beanie'), `${def.id}: a knit hat in summer`);
    assert.ok(!p.mittens, `${def.id}: mittens in summer`);
    if (!COAT_ALL_YEAR.includes(def.id)) assert.notEqual(p.outfit, 'coat', `${def.id}: a coat in summer`);
  }
  const bare = NPCS.filter((def) => dressFor(def, days('Summer', def.id)[0]).sleeves === 'short').length;
  assert.ok(bare >= NPCS.length - 2, `only ${bare} roll their sleeves up in summer`);
});

test('a day off is out of work clothes: Bram out of the overalls on Tuesdays, Wren out of the apron on Wednesdays', () => {
  const bram = NPCS.find((d) => d.id === 'bram'), wren = NPCS.find((d) => d.id === 'wren');
  const tuesday = 2, monday = 1, wednesday = 3;   // day 1 is a Monday
  assert.equal(dressFor(bram, monday).outfit, 'overalls');
  assert.equal(dressFor(bram, tuesday).outfit, 'cardigan');
  assert.equal(dressFor(wren, monday).outfit, 'apron');
  assert.notEqual(dressFor(wren, wednesday).outfit, 'apron');
});

test('at a festival, aprons and overalls come off', () => {
  let day = 1;
  while (!festivalOn(dateParts(day))) day++;
  for (const def of NPCS) assert.ok(!['apron', 'overalls'].includes(dressFor(def, day).outfit), `${def.id} in work clothes at the festival`);
});

test("v50's seasonal colours are kept; the same day always dresses the same", () => {
  const juno = NPCS.find((d) => d.id === 'juno');
  assert.equal(dressFor(juno, days('Winter', 'juno')[0]).shirt, '#2b4352');
  assert.deepEqual(dressFor(juno, 90), dressFor(juno, 90));
});

test('short sleeves and mittens are drawn: bare forearms, and mittens in the scarf colour', () => {
  const base = { skin: '#fc9', hair: '#000', shirt: '#36c', pants: '#333' };
  assert.ok(personLayers({ ...base, sleeves: 'short' }).some(([b, col]) => b === 'arms:short|skin' && col === '#fc9'));
  assert.ok(personLayers({ ...base, scarf: '#c00', mittens: true }).some(([b, col]) => b === 'arms:mittens|scarf' && col === '#c00'));
  assert.ok(!personLayers({ ...base, small: true, sleeves: 'short' }).some(([b]) => b.startsWith('arms:')), 'a child keeps the child body');
});

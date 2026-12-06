// 134i: a mood for the day. Seeded by the date, drawn from the weather and each neighbour's life; it shows in their
// pace, hello, voice and emotes; in a cold snap someone is ill at home and Maren calls on them.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on } from '../src/core/events.js';
import { NPCS } from '../src/data/npcs.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { HOMES } from '../src/data/homes.js';
import { EMOTES } from '../src/data/emotes.js';
import { BABBLE } from '../src/data/babble.js';
import { SEED_SLOT } from '../src/data/hotbar.js';
import { FESTIVALS } from '../src/data/festivals.js';
import { MOODS, LIFE, ILL, ILL_LINES, FIRST_SNOW, AFTER_FESTIVAL } from '../src/data/moods.js';
import { moodOf, illToday, houseCall, coldSnap, paceFor, voiceFor, helloFor } from '../src/systems/moods.js';
import { NPCRT, startTalk, moodNow, illNow } from '../src/systems/npcs.js';
import { freshFarm } from './setup.mjs';

const IDS = NPCS.map((d) => d.id), byId = (id) => NPCS.find((d) => d.id === id);
const at = (o) => ({ day: 30, weather: 'sun', last: 'sun', hour: 14, ill: null, ...o });
let said = [];
on('ui:talk', (e) => said.push(e));
beforeEach(() => { freshFarm({ profile: { name: 'Robin', farm: 'Elm' }, time: 12 * 60 }); said = []; G.talking = null; });

test('every mood can be shown: a pace, a voice the babble knows, emotes that exist', () => {
  for (const [k, m] of Object.entries(MOODS)) {
    assert.ok(m.pace > 0.5 && m.pace < 1.5, k);
    assert.ok(!m.voice || BABBLE.mood[m.voice], `${k} voice`);
    assert.ok(EMOTES[m.hello], `${k} hello`);
    assert.ok(!m.emote || (EMOTES[m.emote] && m.every > 0), `${k} emote`);
  }
  for (const [id, l] of Object.entries(LIFE)) {
    assert.ok(IDS.includes(id), id);
    if (l.up) assert.ok(l.bright, `${id} says why they are bright`);
    if (l.down) assert.ok(l.low, `${id} says why they are low`);
  }
});

test('the same mood on a reload, and mostly fine', () => {
  const count = {};
  for (let day = 1; day <= 112; day++) for (const d of NPCS) {
    const m = moodOf(d, at({ day }));
    assert.deepEqual(m, moodOf(d, at({ day })));
    count[m.kind] = (count[m.kind] || 0) + 1;
  }
  assert.ok(count.fine > count.bright && count.fine > count.low, JSON.stringify(count));
});

test('their own life: Ines brighter in sun than in rain, Ysolde the other way', () => {
  const share = (id, weather, kind) => [...Array(200).keys()].filter((day) => moodOf(byId(id), at({ day: day + 1, weather })).kind === kind).length;
  assert.ok(share('ines', 'sun', 'bright') > share('ines', 'rain', 'bright') * 2);
  assert.ok(share('ines', 'rain', 'low') > share('ines', 'sun', 'low') * 2);
  assert.ok(share('ysolde', 'rain', 'bright') > share('ysolde', 'sun', 'bright'));
  const day = [...Array(200).keys()].find((d) => moodOf(byId('ines'), at({ day: d + 1, weather: 'rain' })).kind === 'low') + 1;
  assert.equal(moodOf(byId('ines'), at({ day, weather: 'rain' })).line, LIFE.ines.low, 'and they say why');
});

test('the children are wild on fresh snow; everyone is slow the morning after a festival; Maren is run off her feet in a cold snap', () => {
  for (const id of FIRST_SNOW.who) assert.equal(moodOf(byId(id), at({ day: 90, weather: 'snow', last: 'sun' })).kind, 'wild');
  assert.notEqual(moodOf(byId('pip'), at({ day: 90, weather: 'snow', last: 'snow' })).kind, 'wild', 'only the first day');
  const f = FESTIVALS[0], day = { Spring: 0, Summer: 28, Autumn: 56, Winter: 84 }[f.season] + f.day + 1;
  for (const d of NPCS) assert.equal(moodOf(d, at({ day, hour: 9 })).kind, 'tired', d.id);
  assert.ok(NPCS.some((d) => moodOf(d, at({ day, hour: AFTER_FESTIVAL.until })).kind !== 'tired'), 'back to themselves by noon');
  assert.equal(moodOf(byId('maren'), at({ day: 100, weather: 'snow', last: 'snow' })).kind, 'tired');
  assert.ok(paceFor({ kind: 'tired' }) < 1 && paceFor({ kind: 'wild' }) > 1);
  assert.equal(voiceFor({ kind: 'low' }), 'glum');
  assert.equal(helloFor({ kind: 'fine' }), 'wave');
});

test('ill only in a winter cold snap, never on a festival, never your spouse, never someone whose counter you need', () => {
  for (let day = 1; day <= 112; day++) {
    assert.equal(illToday(day, 'snow', 'sun'), null, 'one snow day is not a snap');
    if (!coldSnap(day, 'snow', 'snow')) assert.equal(illToday(day, 'snow', 'snow'), null);
    assert.notEqual(illToday(day, 'snow', 'snow', 'nell'), 'nell');
  }
  const ill = [...Array(28).keys()].map((i) => illToday(85 + i, 'snow', 'snow')).filter(Boolean);
  assert.ok(ill.length >= 3 && ill.length <= 15, `${ill.length} ill days in a month of snow`);
  for (const id of ['wren', 'corvin', 'hob', 'maren', 'bryn', 'tamsin', 'garrow', 'sabine', 'aldous', 'juno', 'pell', 'hale']) assert.ok(!ILL.who.includes(id), id);
  assert.equal(moodOf(byId('bram'), at({ ill: 'bram' })).kind, 'ill');
  assert.ok(ILL_LINES.includes(moodOf(byId('bram'), at({ ill: 'bram' })).line));
});

test("Maren's house call: the hour cut out of her day, at the foot of their door, on open ground", () => {
  const day = [{ from: 540, to: 900, map: 'town', path: [[1, 1]], stay: true }, { from: 900, to: 1080, map: 'village', path: [[3, 14], [7, 14]] }];
  const out = houseCall(day, 'bram');
  assert.deepEqual(out.map((b) => [b.from, b.to, b.map]), [[540, 900, 'town'], [900, 960, 'village'], [960, 1080, 'village']]);
  assert.equal(out[1].call, 'bram');
  for (const id of ILL.who) {
    const h = HOMES[id], [x, y] = houseCall([], id)[0].path[0];
    assert.ok(!SOLID.has(MAPS[h.map].grid[y][x]), `${id}'s door step`);
  }
});

test('in the game: ill at home on a cold snap, saying so in a glum voice; a festival morning tired', () => {
  const day = [...Array(28).keys()].map((i) => 85 + i).find((d) => illToday(d, 'snow', 'snow') === 'bram');
  Object.assign(G.S, { day, weather: 'snow', lastWeather: 'snow', slot: SEED_SLOT });
  G.S.npcs.bram.pts = 50; G.S.npcs.bram.talked = day - 1;
  assert.equal(illNow(), 'bram');
  const bram = NPCRT.find((n) => n.id === 'bram');
  assert.equal(moodNow(bram).kind, 'ill');
  startTalk(bram);
  assert.ok(ILL_LINES.some((l) => said[0].text.startsWith(l)), said[0].text);
  assert.equal(said[0].mood, 'glum');
});

test('in a cold snap they say they are ill (or run off their feet) first, before anything they notice about you', () => {
  // a cold-snap day with someone other than Bram ill (the talk above used Bram's day: today's talks are counted)
  const day = [...Array(28).keys()].map((i) => 85 + i).find((d) => illToday(d, 'snow', 'snow') && illToday(d, 'snow', 'snow') !== 'bram');
  for (const id of [illToday(day, 'snow', 'snow'), 'maren']) {
    freshFarm({ profile: { name: 'Robin', farm: 'Elm' }, time: 12 * 60, day, weather: 'snow', lastWeather: 'snow', map: 'village', energy: 5 });
    G.S.npcs[id].pts = 50; G.S.npcs[id].talked = day - 1; said = []; G.talking = null;
    const n = NPCRT.find((x) => x.id === id), m = moodNow(n);
    assert.ok(m.first, id);
    startTalk(n);
    assert.ok(said[0].text.startsWith(m.line), `${id}: ${said[0].text}`);
  }
});

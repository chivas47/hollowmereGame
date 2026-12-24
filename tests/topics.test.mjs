// v152: what neighbours talk about. Birthdays first (a friend gives away what the birthday neighbour loves), then
// the festival tomorrow, the first day of a season, rain and snow, and now and then a friend; otherwise nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topicFor } from '../src/systems/topics.js';
import { NPCS, RAIN_LINES } from '../src/data/npcs.js';
import { FESTIVALS } from '../src/data/festivals.js';
import { ABOUT, SEASON_START, SNOW, BIRTHDAY } from '../src/data/topics.js';
import { ITEMS } from '../src/data/items.js';
import { VOICES } from '../src/data/voices.js';

const def = (id) => NPCS.find((d) => d.id === id);
const ctx = (over = {}) => ({ day: 5, date: { season: 'Spring', d: 5 }, weather: 'sun', tomorrow: null, npcs: NPCS, ...over });
const nell = def('nell');
const onBday = (who) => ({ date: { season: who.birthday.season, d: who.birthday.d } });

test('their own birthday, then someone else\'s; a friend tells you what to bring', () => {
  assert.equal(topicFor(nell, ctx(onBday(nell))), VOICES.nell.birthday, 'in their own words (v295)');
  const ines = def('ines'), said = topicFor(nell, ctx(onBday(ines)));
  assert.match(said, /Ines/); assert.ok(said.includes(ITEMS[ines.loves[0]].name.toLowerCase()));
  assert.doesNotMatch(topicFor(def('corvin'), ctx(onBday(ines))), new RegExp(ITEMS[ines.loves[0]].name, 'i'));
});

test('the festival tomorrow, in its own words', () => {
  const f = FESTIVALS[0];
  const said = topicFor(nell, ctx({ tomorrow: f }));
  assert.ok(said.includes(f.name) && said.endsWith(f.intro), said);
});

test('the first day of a season, rain, snow', () => {
  assert.equal(topicFor(nell, ctx({ date: { season: 'Summer', d: 1 } })), VOICES.nell.season.Summer);
  assert.ok(VOICES.nell.rain.includes(topicFor(nell, ctx({ weather: 'storm' }))));
  assert.equal(topicFor(nell, ctx({ weather: 'snow', date: { season: 'Winter', d: 5 } })), VOICES.nell.snow);
});

test('a word about a friend about one day in three, the season now and then, and nothing for most of the rest', () => {
  let about = 0, none = 0, season = 0;
  for (let day = 2; day <= 85; day++) {
    const said = topicFor(nell, ctx({ day, date: { season: 'Spring', d: 2 } }));
    if (said === ABOUT.nell.ines) about++; else if (said === null) none++; else if (said === VOICES.nell.season.Spring) season++;
  }
  assert.ok(about >= 15 && about <= 42, `${about} of 84 days`); assert.ok(season >= 3 && season <= 20, `${season} season days`);
  assert.equal(about + none + season, 84);
});

test('no em dashes, every line has a friend to talk about', () => {
  const all = [...Object.values(ABOUT).flatMap(Object.values), ...Object.values(SEASON_START), ...SNOW, ...BIRTHDAY.mine, ...BIRTHDAY.friend, ...BIRTHDAY.other];
  for (const line of all) assert.ok(!line.includes('—'), line);
  for (const [a, m] of Object.entries(ABOUT)) for (const b of Object.keys(m)) assert.ok(def(a) && def(b));
});

// v167 (roadmap 75k): every neighbour talks about a friend, and no birthday falls on a festival.
import { FRIENDS, areFriends } from '../src/data/friends.js';
test('75k: everyone with a friend has a line about one, only about friends; birthdays avoid festival days', () => {
  for (const { a, b } of FRIENDS) for (const id of [a, b]) assert.ok(ABOUT[id], `${id} has a line about a friend`);
  for (const [id, lines] of Object.entries(ABOUT)) for (const f of Object.keys(lines)) assert.ok(areFriends(id, f), `${id} talks about ${f}`);
  for (const n of NPCS) if (n.birthday) assert.ok(!FESTIVALS.some((f) => f.season === n.birthday.season && f.day === n.birthday.d), `${n.id}'s birthday is a festival day`);
});

test('nobody says the same thing on two wet days running, and strangers have plenty to say (246)', () => {
  for (const n of NPCS) {
    const v = VOICES[n.id];
    assert.ok(v.rain.length >= 5 && v.rain.includes(RAIN_LINES[n.id]), `${n.id}: ${v.rain.length} rain lines`);
    assert.ok(n.lines[0].length + v.more[0].length >= 12, `${n.id}: strangers`);
    const heard = [];
    for (let day = 3; heard.length < v.rain.length; day += 5) heard.push(topicFor(n, ctx({ day, weather: 'rain', lately: (l) => heard.includes(l) })));
    assert.equal(new Set(heard).size, v.rain.length, n.id);
    assert.ok(v.rain.includes(topicFor(n, ctx({ weather: 'rain', lately: () => true }))), `${n.id} still talks when all are fresh in mind`);
  }
});

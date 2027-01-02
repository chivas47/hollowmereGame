// Roadmap 137a: neighbours notice your home. The house's tier from what is in it, a spouse's remark (a new piece the
// day after, the house now and then), the dinner guest's remark, and the village hearing of a renovation from Bram and
// of a finished set from Juno. Old saves load with the new news fields empty.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { dateParts } from '../src/core/time.js';
import { merge } from '../src/core/state.js';
import { yesterday } from '../src/systems/news.js';
import { topicFor } from '../src/systems/topics.js';
import { homeTier, homeScore, spouseHomeLine, dinnerHomeLine } from '../src/systems/homeTalk.js';
import { buyRenovation } from '../src/systems/house.js';
import { holdDinner } from '../src/systems/birthday.js';
import { NPCS } from '../src/data/npcs.js';
import { SPOUSE_HOME, NEW_PIECE, DINNER_HOME, HOME } from '../src/data/homeTalk.js';
import { SPOUSE_LINES } from '../src/data/partnerTalk.js';
import { NEWS } from '../src/data/topics.js';
import { freshFarm } from './setup.mjs';

const def = (id) => NPCS.find((d) => d.id === id);
const night = () => { emit('day:end', { payout: 0 }); G.S.day++; };
const say = (id, news) => topicFor(def(id), { day: 30, date: { season: 'Spring', d: 2 }, weather: 'sun', tomorrow: null, npcs: NPCS, news });
const furnish = (S, n) => { for (let i = 0; i < n; i++) S.placed[`house:${2 + i},3`] = { kind: 'oakchair' }; };

test('the house is bare, cosy or fine by what is in it', () => {
  const S = freshFarm();
  assert.equal(homeTier(S), 'bare');
  S.placed['5,5'] = { kind: 'oakchair' }; S.placed['shed:2,2'] = { kind: 'oakchair' };
  assert.equal(homeScore(S), 0, 'furniture on the farm or in the shed does not count');
  furnish(S, 4); S.house.wall = 3;
  assert.equal(homeScore(S), 4 + HOME.decor); assert.equal(homeTier(S), 'cosy');
  S.house.renos = ['nook', 'attic', 'south'];
  furnish(S, 12);
  assert.equal(homeTier(S), 'fine');
});

test('every spouse and roommate has a line for each tier, and no two share one', () => {
  for (const id of Object.keys(SPOUSE_LINES)) for (const t of HOME.tiers) assert.ok(SPOUSE_HOME[id]?.[t.id], `${id} ${t.id}`);
  const all = Object.values(SPOUSE_HOME).flatMap((l) => Object.values(l));
  assert.equal(new Set(all).size, all.length);
  for (const t of HOME.tiers) assert.ok(DINNER_HOME[t.id].length);
});

test('a piece placed in the farmhouse is noticed by the spouse the next day, by name', () => {
  const S = freshFarm({ day: 10 });
  emit('placed', { map: 'house', x: 3, y: 3, kind: 'bluesofa' });
  emit('placed', { map: 'farm', x: 3, y: 3, kind: 'sprinkler' });
  night();
  assert.deepEqual(yesterday().placed, ['bluesofa']);
  const line = spouseHomeLine(def('odile'), S, S.day, yesterday());
  assert.equal(line, NEW_PIECE[def('odile').seed % NEW_PIECE.length].replace('{piece}', 'blue sofa'));
  night();
  assert.deepEqual(yesterday().placed, [], 'only the day after');
});

test('without a new piece, a spouse talks about the house on about a third of days, the same all day', () => {
  const S = freshFarm(), d = def('rook');
  let said = 0;
  for (let day = 1; day <= 300; day++) {
    const l = spouseHomeLine(d, S, day, null);
    assert.equal(l, spouseHomeLine(d, S, day, null));
    if (l) { said++; assert.equal(l, SPOUSE_HOME.rook.bare); }
  }
  assert.ok(said > 70 && said < 130, `${said} of 300`);
  assert.equal(spouseHomeLine(def('bram'), S, 5, null), null, 'only spouses and the roommate');
});

test('the closest friend at the birthday dinner says something about the house', () => {
  const S = freshFarm();
  S.day = [...Array(112).keys()].map((i) => i + 1).find((d) => { const t = dateParts(d); return t.season === 'Summer' && t.d === 9; });
  S.birthday = { season: 'Summer', d: 9 }; S.house.renos = ['dining']; S.upgrades.house = 1;
  S.npcs.ines.pts = 900; S.npcs.odile.pts = 500;
  const msgs = [], take = (m) => msgs.push(m);
  on('toast', take);
  assert.ok(holdDinner());
  const line = dinnerHomeLine(def('ines'), S);
  assert.ok(DINNER_HOME.bare.includes(line), 'a dining room and nothing in it is still bare');
  assert.ok(msgs.some((m) => m.includes(`Ines looks round: "${line}"`)), msgs.join(' | '));
});

test('Bram tells of a renovation he did, and others heard it from him', () => {
  const S = freshFarm({ day: 20 });
  S.gold = 100000;
  assert.ok(buyRenovation('nook'));
  night();
  assert.deepEqual(yesterday().renos, ['Reading nook']);
  assert.equal(say('bram', yesterday()), NEWS.renovated.bram.replace('{reno}', 'reading nook'));
  const heard = NPCS.filter((n) => n.id !== 'bram').map((n) => say(n.id, yesterday())).filter((l) => l?.includes('reading nook'));
  assert.ok(heard.length > 0, 'some neighbours mention it');
});

test('a farmhouse upgrade counts as a renovation, and Juno tells of a finished set', () => {
  freshFarm({ day: 20 });
  G.S.upgrades.house = 1; emit('upgraded', 'house');
  emit('set:done', 'study');
  night();
  assert.deepEqual(yesterday().renos, ['Extended farmhouse']);
  assert.equal(say('juno', yesterday()), NEWS.set.juno.replace('{set}', 'Study'));
});

test('old saves load with no house news, and their first night reports none', () => {
  for (const name of ['v15', 'v117']) {
    const s = merge(JSON.parse(readFileSync(new URL(`saves/${name}.json`, import.meta.url))));
    assert.deepEqual([s.news.today.renos, s.news.today.sets, s.news.today.placed], [[], [], []], name);
    G.S = s; night();
    assert.deepEqual(yesterday().renos, []); assert.deepEqual(yesterday().placed, []);
  }
});

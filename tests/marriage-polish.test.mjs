// 460 to 463: what partners and spouses say (the friend they were, and enough lines of their own), the wedding day (never on
// a festival, in the Journal, clothes and an arch), one promise at a time, and the house at night.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { promptFor, runUpdaters } from '../src/core/registry.js';
import { dateParts } from '../src/core/time.js';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { NPCS } from '../src/data/npcs.js';
import { VOICES } from '../src/data/voices.js';
import { festivalOn, FESTIVALS } from '../src/data/festivals.js';
import { CANDIDATES, ANSWERS, WEDDING_WEAR, HEART_CAP } from '../src/data/romance.js';
import { DATE_LINES, SPOUSE_LINES, FAMILY_LINES, APART } from '../src/data/partnerTalk.js';
import { CHILD, CHILD_LINES } from '../src/data/family.js';
import { HOUSE_BEDS } from '../src/data/homes.js';
import { partnerLine, familyLines } from '../src/systems/homeTalk.js';
import { weddingDay, lookingForward, wedWear } from '../src/systems/wedding.js';
import { syncBeds, bedFor } from '../src/systems/beds.js';
import { buyPendant } from '../src/systems/marriage.js';
import { childAt } from '../src/systems/family.js';
import { objectives } from '../src/systems/journal.js';
import { startTalk, giveGift, NPCRT, npcAt } from '../src/systems/npcs.js';
import { dropCutscenes } from '../src/systems/cutscene.js';
import '../src/systems/interact.js'; import '../src/systems/layouts.js'; import '../src/systems/house.js';
import { freshFarm } from './setup.mjs';

const rt = (id) => NPCRT.find((n) => n.id === id), def = (id) => NPCS.find((d) => d.id === id);
let heard = []; on('ui:talk', (t) => heard.push(t));
const S = () => G.S;
beforeEach(() => { dropCutscenes(); freshFarm(); dropCutscenes(); G.P2 = null; G.talking = null; heard = []; G.S.npcs && Object.values(G.S.npcs).forEach((s) => { s.talked = 1; s.scenes = [2, 4, 5, 6, 8, 10, 14]; }); });
const love = (id, more = {}) => Object.assign(S().npcs[id], { pts: 1000, dating: true, ...more });
const wed = (id, more = {}) => { love(id, { married: true }); Object.assign(S(), { spouse: id, roommate: false, ...more }); };

test('460: everyone you can love has plenty to say, in plain text, and no line twice', () => {
  const all = [];
  for (const id of CANDIDATES) {
    assert.ok(DATE_LINES[id].length >= 8 && SPOUSE_LINES[id].length >= 10, id);
    const F = FAMILY_LINES[id]; for (const k of ['expecting', 'baby', 'child']) assert.ok(F[k].length >= 2, `${id} ${k}`);
    assert.ok([...F.baby, ...F.child].every((l) => l.includes('{child}')), `${id}: says whose news it is`);
    all.push(...DATE_LINES[id], ...SPOUSE_LINES[id], ...Object.values(F).flat(), ANSWERS[id].taken);
  }
  all.push(...SPOUSE_LINES.lamp);
  assert.equal(new Set(all).size, all.length);
  for (const l of all) { assert.ok(l && !l.includes('\u2014'), l); for (const m of l.matchAll(/\{(\w+)\}/g)) assert.ok(['name', 'child'].includes(m[1]), l); }
  const friends = new Set(NPCS.flatMap((d) => [...d.lines.flat(), ...VOICES[d.id].more.flat(), ...VOICES[d.id].again]));
  for (const l of APART) assert.ok(friends.has(l), `left out for a spouse, so somebody must say it: ${l}`);
});

test('460: a spouse is still your friend, and never says what only a visitor would', () => {
  for (const id of ['esme', 'juno']) {
    freshFarm(); dropCutscenes(); const st = S().npcs[id]; st.talked = 1; st.scenes = [2, 4, 5, 6, 8, 10, 14]; wed(id);
    const own = new Set(SPOUSE_LINES[id]), said = new Set(); heard = [];
    for (let day = 300; day < 356; day++) { S().day = day; startTalk(rt(id)); startTalk(rt(id)); }
    for (const t of heard) for (const l of APART) assert.ok(!t.text.includes(l), l);
    for (const t of heard) said.add(t.text);
    assert.ok(said.size >= 45, `${id}: ${said.size} different in 112 talks`);
    const homey = heard.filter((t) => [...own].some((l) => t.text.includes(l))).length;
    assert.ok(homey > 15 && homey < 90, `${id}: some of both (${homey})`);
  }
});

test('460: they talk about the baby on the way, then about the child by name; a roommate does not', () => {
  wed('pell'); const never = () => false;
  S().baby = { due: 20 }; assert.deepEqual(familyLines(def('pell'), S(), 5), FAMILY_LINES.pell.expecting);
  S().baby = null; S().children = [{ name: 'Ash', born: 1, hug: 0, love: 0 }];
  assert.ok(familyLines(def('pell'), S(), 5).every((l) => l.includes('Ash') && !l.includes('{')));
  assert.notDeepEqual(familyLines(def('pell'), S(), 5), familyLines(def('pell'), S(), 40), 'a baby, then a child');
  assert.ok(Array.from({ length: 60 }, (_, d) => partnerLine(def('pell'), S(), d, 0, never)).some((l) => l?.includes('Ash')));
  S().roommate = true; assert.deepEqual(familyLines(def('pell'), S(), 5), []);
});

test('461: a wedding never falls on a festival, and an old promise that did is moved', () => {
  for (let day = 1; day <= 112; day++) { const w = weddingDay(day); assert.ok(w >= day + 3 && !festivalOn(dateParts(w)), `said yes on ${day}`); }
  const fest = Array.from({ length: 112 }, (_, i) => i + 1).find((d) => festivalOn(dateParts(d))); assert.ok(FESTIVALS.length && fest);
  love('odile'); S().day = fest; S().wedding = { id: 'odile', day: fest }; emit('day:start', {});
  assert.equal(S().spouse, null); assert.ok(S().wedding.day > fest);
  S().day = S().wedding.day; emit('day:start', {});
  assert.equal(S().spouse, 'odile'); assert.equal(S().wedding, null);
});

test('461: the wedding and the birth stay in the Journal until they come', () => {
  S().wedding = { id: 'tavi', day: S().day + 3 };
  assert.match(objectives().find((o) => o.id === 'wedding').text, /Tavi is in 3 days/);
  S().wedding.day = S().day + 1; assert.match(lookingForward(S())[0].text, /tomorrow/);
  S().wedding = null; S().baby = { due: S().day + 5 };
  assert.match(objectives().find((o) => o.id === 'baby').text, /in 5 days/);
  S().baby = null; assert.equal(lookingForward(S()).length, 0);
});

test('461: both of you dress for it', () => {
  for (const id of CANDIDATES) assert.ok(WEDDING_WEAR[id].shirt, id);
  assert.equal(wedWear({ outfit: 'sundress' }), WEDDING_WEAR.gown); assert.equal(wedWear({ outfit: 'overalls' }), WEDDING_WEAR.suit);
});

test('462: a yes to the pendant makes the others friends again, at eight hearts', () => {
  love('esme'); love('rook'); love('ines', { pts: 820 }); S().npcs.hob.pts = 990; S().upgrades.house = 1; S().bag.pendant = 1;
  giveGift(rt('esme'), 'pendant');
  assert.equal(S().wedding.id, 'esme'); assert.equal(S().npcs.esme.dating, true); assert.equal(S().npcs.esme.pts, 1000);
  for (const o of ['rook', 'ines']) { assert.equal(S().npcs[o].dating, false); assert.equal(S().npcs[o].pts, HEART_CAP); }
  assert.equal(S().npcs.hob.pts, 990, 'a friend is not touched');
  assert.match(heard.at(-1).extra, /You and Ines and Rook are friends again/);
});

test('462: a no to the pendant changes nothing', () => {
  love('esme', { pts: 900 }); love('rook'); S().upgrades.house = 1; S().bag.pendant = 1;
  giveGift(rt('esme'), 'pendant');
  assert.equal(S().wedding, null); assert.equal(S().npcs.rook.dating, true); assert.equal(S().bag.pendant, 1);
});

test('462: nobody takes a bouquet from somebody promised, and the boatman sells no second pendant', () => {
  S().npcs.tavi.pts = 800; S().bag.bouquet = 1; S().gold = 20000; S().wedding = { id: 'esme', day: 9 };
  giveGift(rt('tavi'), 'bouquet');
  assert.equal(heard.at(-1).text, ANSWERS.tavi.taken); assert.equal(S().bag.bouquet, 1); assert.equal(!!S().npcs.tavi.dating, false);
  assert.equal(buyPendant(), false); assert.equal(S().gold, 20000);
  S().wedding = null; S().spouse = 'esme'; giveGift(rt('tavi'), 'bouquet'); assert.equal(heard.at(-1).text, ANSWERS.tavi.taken);
  S().spouse = 'lamp'; S().roommate = true; giveGift(rt('tavi'), 'bouquet'); assert.equal(S().npcs.tavi.dating, true, 'a roommate is not a promise');
});

const night = (t) => { S().time = t; NPCRT.forEach((n) => { n.snap = true; }); for (let i = 0; i < 3; i++) runUpdaters(0.05); };
test('463: whoever lives with you sleeps in a bed of their own at night and is up in the morning', () => {
  S().map = 'house'; S().upgrades.house = 1; wed('esme'); syncBeds();
  assert.deepEqual(bedFor('spouse'), { x: 6, y: 3 }); assert.deepEqual(MAPS.house.double, { x: 6, y: 3 }, 'against yours');
  night(23 * 60); const n = rt('esme');
  assert.ok(n.abed); assert.ok(!npcAt(6, 5), 'nobody stands there');
  assert.equal(promptFor({ tx: 6, ty: 4, tile: TILE.bed, mapId: 'house', item: null }), 'Sleep', 'the bed is still a bed');
  night(8 * 60); assert.ok(!n.abed && n.map === 'house');
  S().roommate = true; syncBeds(); assert.deepEqual(bedFor('spouse'), { x: HOUSE_BEDS.roommate[0][0][0], y: HOUSE_BEDS.roommate[0][0][1] }); assert.equal(MAPS.house.double, null);
  S().spouse = null; syncBeds(); assert.equal(bedFor('spouse'), null); assert.equal(MAPS.house.grid[3][6], TILE.boards);
});

test('463: a bed never goes on your furniture, and stays where it is', () => {
  S().upgrades.house = 1; wed('esme'); S().placed['house:6,4'] = { kind: 'chair' }; syncBeds();
  const at = bedFor('spouse'); assert.deepEqual(at, { x: 9, y: 3 }); assert.equal(MAPS.house.double, null);
  delete S().placed['house:6,4']; syncBeds(); assert.deepEqual(bedFor('spouse'), at);
});

test('463: children sleep in their beds at night, and have a prompt and words for their age', () => {
  S().map = 'house'; S().upgrades.house = 2; emit('game:loaded'); S().day = 100;
  S().children = [{ name: 'Ash', born: 60, hug: 0, love: 0 }, { name: 'Bee', born: 98, hug: 0, love: 0 }]; syncBeds(); S().time = 600;
  const ask = (i) => { const p = childAt(i); return promptFor({ tx: p.x, ty: p.y, tile: MAPS.house.grid[p.y][p.x], mapId: 'house', item: null }); };
  assert.equal(ask(0), 'Hug Ash'); assert.equal(ask(1), 'Hug Bee');
  S().time = CHILD.bedtime; assert.equal(ask(0), 'Tuck in Ash'); assert.ok(childAt(0).bed && childAt(1).crib);
  assert.equal(bedFor('child1'), null, 'the baby has the crib');
  S().children[0].hug = 100; assert.equal(ask(0), 'Look in on Ash');
  for (const st of ['baby', 'crawler', 'toddler']) assert.ok(CHILD_LINES.hug[st] && CHILD_LINES.tuck[st] && CHILD_LINES.busy[st].length >= 3);
  assert.ok(!CHILD_LINES.busy.baby.some((l) => /toy/.test(l)));
});

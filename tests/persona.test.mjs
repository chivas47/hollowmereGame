// 180g: pronouns, traits, a background and favourites: lines about you agree, the gift lands once, neighbours
// remark on them, old saves load as they were.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';
import { PRONOUNS, TRAITS, BACKGROUNDS, LIKES, GOSSIP, LIKE_REMARKS, YOUR_SEASON } from '../src/data/persona.js';
import { TALK_LINES } from '../src/data/neighbourTalk.js';
import { aboutFarmer, cleanPersona, toggleTrait, giveBackground, giftWords, remarkAbout, yourSeasonLine, gossipAbout } from '../src/systems/persona.js';
import { lineFor, newsLine } from '../src/systems/neighbourTalk.js';
import { topicFor } from '../src/systems/topics.js';
import { NPCS } from '../src/data/npcs.js';
import { ITEMS } from '../src/data/items.js';
import { CROPS } from '../src/data/crops.js';
import { recap } from '../src/systems/journal.js';
import { freshFarm } from './setup.mjs';

const who = (pronouns, more = {}) => ({ ...structuredClone(DEFAULT_PROFILE), name: 'Robin', pronouns, ...more });

test('lines about you agree with your pronouns', () => {
  const line = '{They} {are} out early. {They} work{s} and go{es} home to {their} farm; ask {them}. {They} {have} a {partner}.';
  assert.equal(aboutFarmer(line, who('they')), 'They are out early. They work and go home to their farm; ask them. They have a partner.');
  assert.equal(aboutFarmer(line, who('she')), 'She is out early. She works and goes home to her farm; ask her. She has a wife.');
  assert.equal(aboutFarmer(line, who('he')), 'He is out early. He works and goes home to his farm; ask him. He has a husband.');
  assert.equal(aboutFarmer('{farmer} and {themself}', null), 'the farmer and themself', 'no profile: they');
});

test('every line about you fills in, whatever the pronouns', () => {
  const lines = [...GOSSIP, ...TALK_LINES.you, ...Object.values(TALK_LINES.news), ...Object.values(TRAITS).map((t) => t.gossip), ...Object.values(BACKGROUNDS).map((b) => b.gossip)];
  for (const p of Object.keys(PRONOUNS)) for (const l of lines) {
    const out = aboutFarmer(l, who(p)).replace(/\{(spouse|who|skill)\}/g, 'X');
    assert.ok(!out.includes('{'), `${p}: ${out}`);
  }
  for (const t of Object.values(TRAITS)) assert.ok(t.label && t.remark && !t.remark.includes('{'), t.label);
});

test('overheard gossip uses your traits, background and pronouns', () => {
  const p = who('she', { traits: ['quiet'], background: 'fisher' });
  const heard = new Set(Array.from({ length: 200 }, (_, i) => lineFor('you', i / 200, { farmer: 'Robin', profile: p })));
  assert.ok(heard.has('Robin hardly says a word, but she remembers everything you tell her.'));
  assert.ok(heard.has('Robin comes from fishing people. She reads the mere nearly as well as Garrow.'));
  assert.deepEqual(gossipAbout(who('they')), [], 'nothing picked: only the usual lines');
  assert.match(newsLine({ wed: 'nell' }, 'Robin', NPCS, who('he')), /Robin and Nell! Nell has a husband now\./);
  assert.match(newsLine({ wed: 'nell' }, 'Robin'), /Nell has a partner now/, 'old callers: they');
});

test('two traits at most; a third pushes out the first', () => {
  let t = toggleTrait([], 'cheerful');
  t = toggleTrait(t, 'bold'); t = toggleTrait(t, 'tidy');
  assert.deepEqual(t, ['bold', 'tidy']);
  assert.deepEqual(toggleTrait(t, 'bold'), ['tidy'], 'again takes it off');
  assert.deepEqual(toggleTrait(t, 'nonsense'), t);
});

test('a save holds only real choices; old saves come in as they were, with they', () => {
  const p = cleanPersona({ name: 'x', pronouns: 'xe', traits: ['bold', 'bold', 'nope', 'tidy', 'quiet'], background: 'pirate', likes: { colour: 'blue', season: 'Autumn', flower: 'turnip', hobby: 9 } });
  assert.equal(p.pronouns, 'they');
  assert.deepEqual(p.traits, ['bold', 'tidy']);
  assert.equal(p.background, '');
  assert.deepEqual(p.likes, { colour: 'blue', season: 'Autumn', flower: '', hobby: '' });
  freshFarm(); G.S.profile = { name: 'Old', farm: 'Old', favourite: 'pie', pet: 'dog', look: { ...DEFAULT_PROFILE.look } }; emit('game:loaded');
  assert.equal(G.S.profile.pronouns, 'they'); assert.deepEqual(G.S.profile.traits, []); assert.equal(G.S.profile.favourite, 'pie');
  assert.ok(LIKES.flower.length >= 4 && LIKES.flower.every((k) => CROPS[k].flower));
});

test('a background brings a small gift, about 150g at Stardew prices', () => {
  for (const [k, b] of Object.entries(BACKGROUNDS)) {
    for (const i of Object.keys(b.gift.bag || {})) assert.ok(ITEMS[i], `${k}: ${i}`);
    for (const c of Object.keys(b.gift.seeds || {})) assert.ok(CROPS[c], `${k}: ${c}`);
    assert.ok(giftWords(k) && !giftWords(k).includes('undefined'), k);
  }
  freshFarm(); const S = G.S, seeds = S.seeds.turnip, gold = S.gold, bait = S.bag.bait;
  assert.equal(giveBackground(S, 'grower'), '6 turnip seeds'); assert.equal(S.seeds.turnip, seeds + 6);
  assert.equal(giveBackground(S, 'fisher'), '30 bait'); assert.equal(S.bag.bait, bait + 30);
  assert.equal(giveBackground(S, 'city'), '150g'); assert.equal(S.gold, gold + 150);
  assert.equal(giveBackground(S, ''), ''); assert.equal(S.gold, gold + 150, 'none: nothing');
});

test('neighbours remark on you now and then, and greet your favourite season', () => {
  const p = who('they', { traits: ['tidy'], background: 'cook', likes: { colour: 'green', season: 'Summer', flower: 'dahlia', hobby: 'knitting' } });
  assert.equal(remarkAbout(p, 'aurel', 0.99, 0), null, 'most days, nothing');
  const said = new Set(NPCS.map((n) => remarkAbout(p, n.id, 0, 0)));
  assert.ok(said.has(TRAITS.tidy.remark) && said.has(BACKGROUNDS.cook.remark));
  assert.ok(said.has('I saw dahlias by the path this morning and thought of you.'));
  assert.ok(said.has(LIKE_REMARKS.hobby.remark.replace('{hobby}', 'knitting')));
  assert.equal(NPCS.map((n) => remarkAbout(who('they'), n.id, 0, 0)).find(Boolean), undefined, 'nothing picked: nothing to say');
  for (const id of Object.keys(YOUR_SEASON.by)) { assert.ok(yourSeasonLine(p, 'Summer', id), id); assert.equal(yourSeasonLine(p, 'Winter', id), null); }
  assert.equal(yourSeasonLine(p, 'Summer', 'corvin'), null, 'nobody else says it');
  for (const x of [...Object.values(TRAITS), ...Object.values(BACKGROUNDS), ...Object.values(LIKE_REMARKS)]) assert.ok(NPCS.some((n) => n.id === x.who), `241: one neighbour says it: ${x.remark}`);
  // in a neighbour's day: the first of Summer, someone greets your season
  const ctx = (day, d) => ({ day, date: { season: 'Summer', d }, weather: 'sun', tomorrow: null, npcs: NPCS, you: p });
  const firsts = NPCS.map((n) => topicFor(n, ctx(29, 1)));
  assert.ok(firsts.some((l) => Object.values(YOUR_SEASON.by).some((y) => y.replace('{season}', 'summer') === l)));
  const later = NPCS.flatMap((n) => Array.from({ length: 60 }, (_, i) => topicFor(n, ctx(40 + i, 12 + (i % 10)))));
  assert.ok(later.includes(TRAITS.tidy.remark), 'a trait comes up on an ordinary day');
});

test('the journal says where you come from, in your pronouns', () => {
  freshFarm(); G.S.profile = who('he', { background: 'miner' }); emit('game:loaded');
  assert.ok(recap().includes('He is a miner\'s child.'));
});

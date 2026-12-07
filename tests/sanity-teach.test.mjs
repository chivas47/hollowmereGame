// Roadmap 138e: teaching sanity and two-player. The Shaken tip points home; the Hints tab's Sanity page appears once
// the Lamplighter has shown the meter; farmer two has their own sanity, drained where they stand, restored by what
// they do, saved, and either farmer at zero ends the night for both.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { merge, newState } from '../src/core/state.js';
import { TIPS } from '../src/data/tips.js';
import { SANITY, RESTORE } from '../src/data/sanity.js';
import { drainTick } from '../src/systems/sanity.js';
import { join, asFarmer } from '../src/systems/partner.js';
import { eat } from '../src/systems/cooking.js';
import { sanityPage } from '../src/ui/sanityPage.js';
import '../src/systems/restore.js';
import { freshFarm } from './setup.mjs';

const TWO = 26 * 60;
beforeEach(() => {
  freshFarm({ map: 'farm' }); G.P2 = null; G.keys = {}; G.paused = false; G.dialog = { you: false, p2: false };
  G.S.sanity.shown = true;
  G.S.cutscenes = { ...G.S.cutscenes, nightfall: 1, passout: 1 };
});

test('the Shaken tip: once the meter is shown and sanity is under 35, pointing home', () => {
  const t = TIPS.find((x) => x.id === 'shaken');
  assert.ok(t);
  G.S.sanity.v = 40; assert.ok(!t.when(G.S));
  G.S.sanity.v = 30; assert.ok(t.when(G.S));
  G.S.sanity.shown = false; assert.ok(!t.when(G.S));
  assert.deepEqual(t.aim, { map: 'farm', tile: 'D', route: true });
});

test('the Sanity page: hidden until the meter is shown, then where you stand and what helps', () => {
  G.S.sanity.shown = false; assert.equal(sanityPage(G.S), '');
  G.S.sanity.shown = true; G.S.sanity.v = 22;
  const p = sanityPage(G.S);
  assert.match(p, /22 of 100: Shaken/);
  assert.match(p, /Lamplighter's broth: 15 a bowl/);
  assert.match(p, /Breaking under 15/);
});

test('farmer two has their own sanity, drained where they stand', () => {
  join(); G.S.time = TWO;
  Object.assign(G.P2, { map: 'house' });           // they are home in the light; you are out in the dark
  drainTick(60);
  assert.equal(G.S.sanity.v, 100 - SANITY.dark);
  assert.equal(G.S.partner.sanity.v, 100 - SANITY.light);
});

test('what farmer two does restores their own, not yours', () => {
  join(); G.S.sanity.v = 30; G.S.partner.sanity.v = 30; G.S.bag.lampbroth = 1;
  asFarmer('p2', () => eat('lampbroth'));
  assert.equal(G.S.partner.sanity.v, 30 + RESTORE.broth.mind);
  assert.equal(G.S.sanity.v, 30);
});

test('either farmer at zero ends the night for both, and both wake to it', () => {
  join(); G.S.time = TWO; G.S.partner.sanity.v = 1; G.S.sanity.v = 90;
  const day = G.S.day;
  drainTick(10);
  assert.equal(G.S.day, day + 1);
  assert.equal(G.S.sanity.v, SANITY.collapse.sanity);
  assert.equal(G.S.partner.sanity.v, SANITY.collapse.sanity);
});

test('farmer two\'s sanity is saved; older saves start them at 100', () => {
  const old = newState(); delete old.partner.sanity;
  assert.equal(merge(old).partner.sanity.v, 100);
  const s = newState(); s.partner.sanity = { v: 42, sleepless: true, shown: false };
  assert.deepEqual(merge(s).partner.sanity, { v: 42, sleepless: true, shown: false });
});

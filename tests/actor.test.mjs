// 178: who is acting. While farmer two acts, me() is them (core/game.js actAs): their place, facing, slot, stats and
// swing are read and written where they live (G.P2, G.S.partner), and nothing moves into G.S. What a player would
// notice breaking: farmer two's tool using your energy, your stats or place saved as theirs (or theirs as yours) by
// a save or an error in the middle of their action, their swing drawn on you.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join as path } from 'node:path';
import { G, me, mapNow, OWN_STATS, PLACE } from '../src/core/game.js';
import { join, leave, asFarmer, asPartnerStats } from '../src/systems/partner.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

test('while farmer two acts, me() is them and the save keeps your own values where they are', () => {
  freshFarm();
  placePlayer('farm', 4, 6, 'down');
  join();
  Object.assign(G.P2, { map: 'farm', x: 12 * 16 + 8, y: 9 * 16 + 12, dir: 'left', slot: 3 });
  G.S.energy = 200; G.S.partner.energy = 50;
  const saved = JSON.stringify(G.S), you = { x: G.S.x, y: G.S.y, dir: G.S.dir, slot: G.S.slot };
  let mid = null;
  asFarmer('p2', () => {
    const m = me();
    assert.deepEqual({ x: m.x, y: m.y, dir: m.dir, slot: m.slot, energy: m.energy }, { x: G.P2.x, y: G.P2.y, dir: 'left', slot: 3, energy: 50 });
    m.energy -= 8; m.dir = 'up';   // their tool, their energy, their facing
    G.anim = { kind: 'hoe', t: 0, dur: 0.3 };
    assert.equal(G.P2.anim?.kind, 'hoe', 'their swing is theirs');
    assert.equal(mapNow(), G.P2.map);
    m.gold += 5;   // shared things are shared
    mid = JSON.parse(JSON.stringify(G.S));   // a save in the middle of their action
  });
  assert.deepEqual({ x: mid.x, y: mid.y, dir: mid.dir, slot: mid.slot, energy: mid.energy }, { ...you, energy: 200 }, 'a save mid-action holds your own values');
  assert.equal(G.S.partner.energy, 42);
  assert.equal(G.P2.dir, 'up');
  assert.equal(G.S.energy, 200);
  assert.deepEqual({ x: G.S.x, y: G.S.y, dir: G.S.dir, slot: G.S.slot }, you);
  assert.equal(G.anim, null, 'your swing is untouched');
  assert.equal(G.S.gold, JSON.parse(saved).gold + 5);
  assert.equal(me(), G.S, 'you again');
  leave();
});

test('alone, farmer two\'s stats are theirs for what happens to them; your place stays yours', () => {
  freshFarm();
  G.S.partner.hp = 30; G.S.hp = 90;
  asPartnerStats(() => {
    assert.equal(me().hp, 30);
    assert.equal(me().x, G.S.x, 'no place of their own while they are not playing');
    me().hp = 31;
  });
  assert.equal(G.S.partner.hp, 31);
  assert.equal(G.S.hp, 90);
});

// The rule that keeps it so: code that acts reads the acting farmer's place and stats through me(). G.S.<one of
// them> means you whoever acts, and is read only where that is meant (listed here, with why).
const KEYS = [...PLACE, ...OWN_STATS].join('|');
const YOURS = {
  'src/systems/world.js': 1,     // farmerMaps: the maps both farmers stand on
  'src/systems/partner.js': 5,   // they join beside you, follow you and wake beside you
  'src/systems/player.js': 1,    // you are drawn only in a view of your map
  'src/systems/sanity.js': 1,    // the morning: your own sanity, then theirs
  'src/systems/health.js': 2,    // the morning: your own health back to its top
  'src/systems/bossScenes.js': 1,   // a scene follows farmer one, whoever met the boss
  'src/ui/bossCard.js': 1,   // 453: your panel, beside farmer two's
  'src/ui/hurt.js': 1,           // the red edge of your half: your own health
};
const walk = (d) => readdirSync(d).flatMap((f) => { const p = path(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
test('acting code reads the acting farmer\'s place and stats through me(), not G.S', () => {
  const found = {};
  for (const f of [...walk('src/systems'), ...walk('src/ui')]) {
    const n = readFileSync(f, 'utf8').split('\n').map((l) => l.replace(/\/\/.*$/, ''))
      .reduce((a, l) => a + (l.match(new RegExp(`G\\.S\\??\\.(${KEYS})\\b`, 'g')) || []).length, 0);
    if (n) found[f] = n;
  }
  assert.deepEqual(found, YOURS, 'read the actor with me() (core/game.js); add to YOURS only a read that means you whoever acts');
});

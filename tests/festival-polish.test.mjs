// Roadmap 456 to 459: what a player meets at a festival: what Use says, the secret friend kept in the Journal, eggs only
// where someone can walk, tips waiting while the hunt runs, a picture for each thing on a stall and the Journal's words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm } from './setup.mjs';
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { promptFor } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { FESTIVALS, hoursOf } from '../src/data/festivals.js';
import { SEASONS, SEASON_LENGTH } from '../src/data/seasons.js';
import { placePlayer, solidAt } from '../src/systems/world.js';
import { hunt, hunting, startHunt, giftDue, giveExchange, secretFriend, festivalResult, buyStall, entry, festivalToday } from '../src/systems/festivals.js';
import { objectives, recap } from '../src/systems/journal.js';
import '../src/systems/quests.js';

const go = (key, d = null) => { const f = FESTIVALS.find((x) => x.key === key); G.S.day = SEASONS.indexOf(f.season) * SEASON_LENGTH + (d ?? f.day); G.S.time = hoursOf(f).from + 5; return f; };
const says = (mapId, tile) => { const g = MAPS[mapId].grid, ty = g.findIndex((r) => r.includes(tile)), tx = g[ty].indexOf(tile); return promptFor({ tx, ty, tile, mapId, item: null }); };

test('456: the festival table, the quest board and the chest in the maze say what Use does', () => {
  freshFarm(); const f = go('blossom');
  assert.equal(says('village', TILE.festivalTable), `Join the ${f.name}`);
  G.S.time = 23 * 60; assert.equal(says('village', TILE.festivalTable), 'Look at the festival table');
  assert.equal(says('village', TILE.questBoard), 'Read the quest board');
  assert.equal(says('maze', TILE.chest), 'Open the chest');
});

test('456: your secret friend stays in the Journal from the day you are told until the gift is given', () => {
  freshFarm(); const f = go('longnight'), here = () => objectives().find((o) => o.id === 'longnight');
  go('longnight', f.exchange.reveal - 1); assert.equal(here(), undefined, 'not before you are told');
  go('longnight', f.exchange.reveal); assert.match(here().text, new RegExp(`${giftDue().name}, ${f.day - f.exchange.reveal + 1} days`));
  go('longnight'); assert.match(here().text, /today/); assert.equal(giftDue().id, secretFriend());
  G.S.bag.turnip = 1; assert.ok(giveExchange('turnip')); assert.equal(here(), undefined);
  assert.ok(recap().some((l) => l.includes(`a gift for ${giftName()}`)));
});
const giftName = () => festivalResult(`longnight-${1}`, entry(festivalToday())).split('a gift for ')[1];

test('457: every egg lies where the hunter can walk, and the count is theirs in the village only', () => {
  freshFarm(); go('egghunt'); placePlayer('village', 12, 13, 'down');
  const g = MAPS.village.grid, met = new Set(['12,13']), way = [[12, 13]];
  for (const [x, y] of way) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (g[b]?.[a] && !met.has(`${a},${b}`) && !solidAt(a * 16 + 8, b * 16 + 8, 'village')) { met.add(`${a},${b}`); way.push([a, b]); }
  for (let i = 0; i < 60; i++) {
    hunt.on = false; assert.ok(startHunt()); assert.equal(hunt.eggs.length, festivalToday().hunt.eggs);
    for (const e of hunt.eggs) assert.ok(met.has(`${e.x},${e.y}`), `an egg nobody can reach at ${e.x},${e.y}`);
  }
  assert.ok(hunting('village') && !hunting('farm'));
  hunt.on = false; hunt.eggs = []; assert.ok(!hunting('village'));
});

test('459: what you buy reads as a sentence', () => {
  freshFarm(); go('frostlight'); G.S.gold = 5000; let said = ''; const off = on('toast', (t) => { said = t; });
  assert.ok(buyStall('lantern')); off?.();
  assert.match(said, /^Bought a frost lantern\./);
});

test('459: the Journal has a line for every kind of festival', () => {
  freshFarm();
  const V = { contest: { rank: 'First prize' }, grange: { rank: 'First prize' }, hunt: { found: 9, won: true }, pot: { item: 'turnip', label: 'Fine' }, dance: { with: 'ines' }, maze: { prize: 'x' }, exchange: { to: 'ines', item: 'turnip' } };
  for (const f of FESTIVALS.filter((x) => x.kind !== 'market')) assert.match(festivalResult(`${f.key}-1`, V[f.kind]) || '', new RegExp(`^${f.name}: [a-z0-9]`), `${f.key} is left out`);
  assert.equal(festivalResult('egghunt-1', { found: 1, won: false }), 'Egg Hunt: 1 egg found');
  assert.equal(festivalResult('grangefair-show-1', { name: 'Clover', rank: 'Blue ribbon' }), 'Grange Fair, Clover: blue ribbon');
  assert.equal(festivalResult('ribbondance-1', { with: null, refused: ['ines'] }), null);
  assert.equal(festivalResult('longago-1', { rank: 'x' }), null);
});

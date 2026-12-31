// Roadmap 167: set-pieces on plain floors of every band (data/setPieces.js, systems/setPieces.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { PIECE, PIECE_SIZE, SET_PIECES } from '../src/data/setPieces.js';
import { tileKind } from '../src/data/mineTiles.js';
import { CAVE_MOOD } from '../src/data/caveMood.js';
import { distances } from '../src/systems/hollowGen.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { PIECE_ART, LIGHT_PIECES } from '../src/render/setPieces.js';
import '../src/systems/player.js';
import '../src/systems/treasure.js';
import { freshFarm } from './setup.mjs';

const BANDS = { hollow: [3, 23, 43, 63, 83, 103, 113], cavern: [3, 13, 23, 33], vent: [2, 7], peak: [2, 7] };

test('every kind has a size and art; every cave look but the sewer has pieces; a piece is solid, an object to routes', () => {
  for (const k of Object.keys(PIECE_SIZE)) assert.ok(PIECE_ART[k] || LIGHT_PIECES[k], k);
  for (const look of Object.keys(CAVE_MOOD)) if (look !== 'sewer') for (const k of SET_PIECES[look].kinds) assert.ok(PIECE_SIZE[k], `${look}: ${k}`);
  assert.ok(SOLID.has(PIECE)); assert.equal(tileKind(PIECE), 'object');
});

test('pieces stand on plain floors of every band, whole, apart, every tile reached; never in a landmark or a lair', () => {
  freshFarm();
  const per = {};
  for (const [zone, floors] of Object.entries(BANDS)) for (const f of floors) for (let day = 1; day <= 6; day++) {
    G.S.day = day; enterMine(f, zone);
    const g = MAPS.mine.grid, P = MAPS.mine.pieces, d = distances(g, 2, 1), look = MAPS.mine.theme;
    if (MINE.special) { assert.equal(P.length, 0, `${zone} ${f}: none on a ${MINE.special}`); continue; }
    (per[look] ||= []).push(P.length);
    let tiles = 0;
    for (const p of P) {
      assert.deepEqual([p.w, p.h], PIECE_SIZE[p.kind]);
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) { assert.equal(g[y][x], PIECE); assert.ok(d[y][x] >= 0, `${zone} ${f} day ${day}: ${x},${y} reached`); tiles++; }
      assert.ok(!(p.x <= 5 && p.y <= 5), 'off the landing');
    }
    assert.equal(g.flat().filter((t) => t === PIECE).length, tiles, 'no stray piece tiles');
  }
  const avg = Object.fromEntries(Object.entries(per).map(([look, n]) => [look, n.reduce((a, b) => a + b, 0) / n.length]));
  for (const [look, a] of Object.entries(avg)) assert.ok(a >= 0.5, `${look}: about one piece a floor or more (${JSON.stringify(avg)})`);
});

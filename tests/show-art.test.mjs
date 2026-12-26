// Roadmap 316: the films' and the great skeleton's sheets, which film shows when, and a seed packet's name.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FILMS, filmOf } from '../src/data/theatre.js';
import { FILM_SHEET as F, BONES_SHEET as B, filmFrame } from '../src/data/showArt.js';
import { filmBrush } from '../src/render/showArt.js';
import { SEASONS } from '../src/data/seasons.js';
import { CROPS, seedsName } from '../src/data/crops.js';

const size = (n) => { const b = readFileSync(new URL(`../assets/sprites/${n}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('each film has its own row on the sheet, and every shot of it is drawn whole', () => {
  assert.deepEqual(size(F.sheet), [F.w * F.shots * F.frames, F.h * FILMS.length]);
  assert.deepEqual(size(B.sheet), [B.w, B.h]);
  const seen = new Set();
  FILMS.forEach((f, row) => { for (let s = 0; s < F.shots; s++) { const px = filmBrush(row, s * F.frames).px; assert.ok(px.every(Boolean), `${f.name}, shot ${s} fills the screen`); seen.add(px.join()); } });
  assert.equal(seen.size, FILMS.length * F.shots, 'no two shots are alike');
});

test('317: each film has a poster of its own, cut from inside one of its shots', () => {
  for (const { name, poster: [shot, x, y] } of FILMS) assert.ok(shot >= 0 && shot < F.shots && x >= 0 && x + 28 <= F.w && y >= 0 && y + 12 <= F.h, name);
});

test('a film a season, eight over two years, and the screen runs through its shots', () => {
  assert.deepEqual([1, 2].flatMap((year) => SEASONS.map((season) => filmOf({ season, year }))), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(filmOf({ season: 'Spring', year: 3 }), 0);
  const cols = new Set(); for (let t = 0; t < F.ms.shot * F.shots; t += 50) cols.add(filmFrame(t));
  assert.deepEqual([...cols].sort(), [0, 1, 2, 3, 4, 5]);
});

test('no packet is called "seeds seeds"', () => {
  for (const k of Object.keys(CROPS)) assert.match(seedsName(k), /^(?!.*seeds seeds).*seeds$/i, k);
  assert.equal(seedsName('wildautumn'), 'Autumn wild seeds');
  assert.equal(seedsName('turnip'), 'Turnip seeds');
});

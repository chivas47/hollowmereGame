// 223: every dish, snack, tackle and book has a picture of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { goodsPicture } from '../src/render/goodsArt.js';
import { DISHES, WISH_ITEMS } from '../src/data/cooking.js';
import { TACKLE } from '../src/data/angling.js';
import { BOOKS } from '../src/data/books.js';
import { SNACKS } from '../src/data/theatre.js';

const KEYS = [DISHES, WISH_ITEMS, TACKLE, BOOKS, SNACKS].flatMap((t) => Object.keys(t));

test('no two of them look the same, and none is missing', () => {
  const seen = new Map();
  for (const k of KEYS) {
    const b = goodsPicture(k);
    assert.ok(b, `${k} has no picture: add one to render/goodsArt.js`);
    const px = b.px.join();
    assert.ok(!seen.has(px), `${k} looks like ${seen.get(px)}`);
    seen.set(px, k);
  }
  assert.equal(goodsPicture('stone'), null);
  assert.equal(goodsPicture('constructor'), null);
});

test('each leaves a pixel clear all round for its outline, and uses colours the canvas knows', () => {
  for (const k of KEYS) goodsPicture(k).px.forEach((c, i) => {
    if (!c) return;
    const x = i % 16, y = i >> 4;
    assert.ok(x > 0 && y > 0 && x < 15 && y < 15, `${k} touches the edge at ${x},${y}`);
    assert.match(c, /^#[0-9a-f]{6}$/, k);
  });
});

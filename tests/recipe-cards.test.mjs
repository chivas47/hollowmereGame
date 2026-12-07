// Roadmap 125c: recipe cards. Each ingredient shows have/need, green when you have enough and red when you do not,
// so what you lack reads without reading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm } from './setup.mjs';
import { need, recipeCard } from '../src/ui/picture.js';

test('an ingredient you have enough of is green, one you lack is red', () => {
  assert.match(need('', 'Iron bar', 1, 63), /class="need ok"[^>]*>.*63\/1</);
  assert.match(need('', 'Copper bar', 5, 2), /class="need short"[^>]*aria-label="Copper bar: 2 of 5"/);
});

test('a card keeps the shoprow class and lists its ingredients under its line', () => {
  freshFarm();
  const c = recipeCard({ title: 'Sprinkler', detail: 'Waters 4 tiles.', needs: [need('', 'Iron bar', 1, 0)], btns: '<button>Craft</button>' });
  assert.match(c, /class="shoprow pshop recipe"/);
  assert.match(c, /Waters 4 tiles\.<span class="needs"><span class="need short"/);
});

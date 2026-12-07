// Roadmap 125b: shops by picture. A shop row leads with its picture, shows its price as a coin chip and greys when
// you are short of gold; other currencies are plain chips; the row keeps the shoprow class the dialogs rely on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm } from './setup.mjs';
import { shopRow, coin } from '../src/ui/picture.js';

test('a row you can afford is not greyed; one you cannot is', () => {
  const S = freshFarm(); S.gold = 500;
  const ok = shopRow({ title: 'Turnip seeds', price: 20, btns: '<button>Buy</button>' });
  assert.match(ok, /class="shoprow pshop"/);
  assert.match(ok, /data-price="20">20g</);
  assert.match(shopRow({ title: 'Steel sprinkler', price: 1000 }), /class="shoprow pshop short"/);
});

test('no price, no coin; another currency shows as its own chip', () => {
  freshFarm();
  const r = shopRow({ title: 'Heirloom booster', tag: '3 nuts' });
  assert.doesNotMatch(r, /data-price/);
  assert.match(r, /<span class="chip ">3 nuts<\/span>/);
  assert.equal(coin(1250), '<span class="chip coin" data-price="1250">1,250g</span>');
});

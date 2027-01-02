// 466: paying. Every price goes through here, so a shop is never silent and never forgets its coin
// (tests/purse.test.mjs fails on one that takes gold by hand). quiet: no coin, for a bill you wake up to or a sad one.
import { G } from './game.js';
import { emit } from './events.js';

export function pay(cost, { quiet = false } = {}) {
  G.S.gold -= cost;
  if (cost > 0 && !quiet) emit('sfx', 'coin');
}

// Bram's workbench: tool and house upgrades, and ordering the coop.
import { G, me, actAs } from '../core/game.js';
import { haveIngredient, takeIngredient } from './ingredients.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { UPGRADES, COOP, COAL_COST, MATERIAL_COST, tier } from '../data/upgrades.js';
import { buff } from './buffs.js';   // v396
import { addItem } from './quality.js';
import { amount } from '../data/items.js';   // 420

// Derived stats come from upgrade tiers plus bonuses. Call after anything that changes them. 455: the house, the
// wishfruit and the meals are shared, so each farmer's top is worked out, whoever set it off.
export function recalcStats() {
  const S = G.S;
  S.maxw = tier(S, 'can').cap + S.waterBonus;
  S.water = Math.min(S.water, S.maxw);
  for (const own of [S, S.partner]) if (own) actAs(S, own, energyTop);
}
// The acting farmer's most energy, from what is shared and from their own skills.
function energyTop() {
  const S = me(), fed = buff('maxEnergy');   // v35: food buffs (v396: through the modifier calculator)
  S.maxEnergy = tier(S, 'house').energy + (S.energyBonus || 0) + (S.wishfruits || 0) * 34 + fed;   // v35: each wishfruit +34
  S.energy = Math.min(S.energy, S.maxEnergy);
}

on('game:loaded', () => {
  // Older saves stored Bram's can reward directly in maxw. Keep the player's capacity.
  const S = me(), base = tier(S, 'can').cap;
  if (S.maxw > base + S.waterBonus) S.waterBonus = S.maxw - base;
  recalcStats();
});

export const nextTier = (key) => UPGRADES[key].tiers[G.S.upgrades[key] + 1] || null;

export const hasNeeds = (needs = {}) => Object.entries(needs).every(([k, n]) => haveIngredient(k) >= n);   // v338: FILLS
const takeNeeds = (needs = {}) => Object.entries(needs).forEach(([k, n]) => takeIngredient(k, n));
export const affordable = (cost, needs) => G.S.gold >= cost && hasNeeds(needs);

export function buyUpgrade(key) {
  const S = me(), t = nextTier(key);
  if (!t || !affordable(t.cost, t.needs)) return false;
  pay(t.cost);
  takeNeeds(t.needs);
  S.upgrades[key]++;
  recalcStats();
  if (key === 'can') S.water = S.maxw;
  if (key === 'house') S.energy = S.maxEnergy;
  notify(`The ${t.label} is yours.`);
  emit('upgraded', key);
  changed();
  return true;
}

export function buyCoal(n) {
  const S = me(), cost = COAL_COST * n;
  if (S.gold < cost) return false;
  pay(cost); addItem('coal', n);
  notify(`Bought ${n} coal.`);
  changed();
  return true;
}

// Wood and stone from Bram's workbench.
export function buyMaterial(k, n) {
  const S = me(), cost = (MATERIAL_COST[k] || 0) * n;
  if (!cost || S.gold < cost) return false;
  pay(cost); addItem(k, n);
  notify(`Bought ${amount(k, n)}.`);
  changed();
  return true;
}

export function orderCoop() {
  const S = me();
  if (S.built.coop || !affordable(COOP.cost, COOP.needs)) return false;
  pay(COOP.cost);
  takeNeeds(COOP.needs);
  S.built.coop = 'pending';
  emit('building:ordered', 'coop');   // 348: its scaffold (systems/sites.js)
  notify('Bram will build the coop tonight.');
  changed();
  return true;
}


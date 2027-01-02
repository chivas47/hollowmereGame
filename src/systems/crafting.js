// Crafting: turn materials and gold into sprinklers and machines. Open the menu with C or the Craft button.
import { G, me } from '../core/game.js';
import { changed, notify, emit } from '../core/events.js';
import { pay } from '../core/purse.js';
import { RECIPES, PLACEABLES, recipeKind } from '../data/crafting.js';
import { affordable } from './upgrades.js';
import { haveIngredient, takeIngredient } from './ingredients.js';
import { CROPS } from '../data/crops.js';
import { skillLevel } from './skills.js';
import { ITEMS, amount } from '../data/items.js';
import { keyHint } from '../core/controls.js';
import { addItem } from './quality.js';
import { an } from '../core/format.js';

// Recipes that also use seed packets (fiber seeds take a packet of mixed seeds).
export const seedsOk = (rc) => Object.entries(rc.seeds || {}).every(([k, n]) => (G.S.seeds[k] || 0) >= n);

// v37: recipes learnt at a skill level (bombs at mining 1, 6 and 8).
export const learnt = (rc) => !rc.skill || skillLevel(rc.skill[0]) >= rc.skill[1];

// v101: how many of a recipe you could make now (gold, materials and seed packets), 0 if not learnt.
export function craftable(key) {
  const S = me(), rc = RECIPES[key];
  if (!rc || !learnt(rc)) return 0;
  const most = (have, each) => (each > 0 ? Math.floor((have || 0) / each) : Infinity);
  const n = Math.min(most(S.gold, rc.cost), ...Object.entries(rc.needs).map(([k, m]) => most(haveIngredient(k), m)),
    ...Object.entries(rc.seeds || {}).map(([k, m]) => most(S.seeds[k], m)));
  return Number.isFinite(n) ? n : 0;
}

// 361: the recipes the Crafting menu shows for a search and a kind ('ready': what you could make now). A search finds a recipe by
// its name, by what it does and by what goes into it.
export const recipeName = (k) => RECIPES[k].name || (RECIPES[k].seed ? CROPS[k] : RECIPES[k].item ? ITEMS[k] : PLACEABLES[k]).name;
export function recipeList({ q = '', kind = 'all' } = {}) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return Object.keys(RECIPES).filter((k) => {
    if (kind === 'ready' ? !(learnt(RECIPES[k]) && craftable(k)) : kind !== 'all' && recipeKind(k) !== kind) return false;
    const text = [recipeName(k), RECIPES[k].desc, ...Object.keys(RECIPES[k].needs).map((i) => ITEMS[i].name)].join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

// times: how many batches (v101: the menu's x5 and All); makes as many as you can afford, up to that. Returns how many batches.
export function craft(key, times = 1) {
  const S = me(), rc = RECIPES[key], t = Math.min(times, craftable(key));
  if (!rc || t < 1 || !affordable(rc.cost, rc.needs) || !seedsOk(rc)) return 0;
  pay(rc.cost * t);
  Object.entries(rc.needs).forEach(([k, n]) => takeIngredient(k, n * t));
  Object.entries(rc.seeds || {}).forEach(([k, n]) => { S.seeds[k] -= n * t; });
  const n = (rc.makes || 1) * t;
  emit('sfx', 'place');   // 466: once, however many
  if (rc.item) {   // v41: bait and tackle go to the bag
    addItem(key, n);
    emit('crafted', { key, n, kit: false });   // v74: the crafted pose (systems/animation.js)
    notify(ITEMS[key].ring ? `Crafted the ${ITEMS[key].name.toLowerCase()}. Wear it from the bag${keyHint('bag')}.`   // v251: the umbrite band
      : `Crafted ${n > 1 ? amount(key, n) : an(ITEMS[key].name.toLowerCase())}. Fix it to the rod from the bag${keyHint('bag')}.`);
    changed();
    return t;
  }
  if (rc.seed) {   // v33: fiber seeds go to the seed slot
    S.seeds[key] += n;
    notify(`Crafted ${n > 1 ? `${n} packets of ` : 'a packet of '}${CROPS[key].name.toLowerCase()}. They are in the seed slot (6).`);
    changed();
    return t;
  }
  const out = rc.out || key;   // v251: bone meal makes soil boosters
  S.kit[out] += n;
  emit('crafted', { key: out, n, kit: true });
  if (S.kit[S.kitSel] <= 0) S.kitSel = out;
  notify(`Crafted ${n > 1 ? `${n} x ${PLACEABLES[out].name}` : an(PLACEABLES[out].name)}. Select slot 7 to place it.`);
  changed();
  return t;
}

// Everything that can sit in the basket, be shipped or be gifted.
import { PRODUCE } from './crops.js';
import { FORAGE } from './forage.js';
import { FISH } from './fish.js';
import { PRODUCTS } from './products.js';
import { MINERALS } from './minerals.js';
import { ARTISAN } from './artisan.js';
import { FRUIT } from './trees.js';
import { WOODS } from './clearing.js';
import { WEATHER_ITEMS } from './weather.js';
import { CLOTH_ITEMS } from './clothing.js';
import { PONDS_ITEMS, AGED_ROE } from './ponds.js';
import { DISHES, WISH_ITEMS } from './cooking.js';
import { ROMANCE_ITEMS, MARRIAGE_ITEMS } from './romance.js';
import { FAMILY_ITEMS } from './family.js';
import { FESTIVAL_ITEMS } from './festivals.js';
import { RING_ITEMS } from './weapons.js';
import { TRINKET_ITEMS } from './forge.js';
import { BOOK_ITEMS } from './books.js';
import { ANGLING_ITEMS, TRASH_ITEMS } from './angling.js';
import { ARTIFACTS } from './museum.js';
import { MARKET_ITEMS } from './market.js';
import { LOOT_ITEMS } from './loot.js';
import { PLACEABLES } from './crafting.js';

const DISH_ITEMS = Object.fromEntries(Object.entries(DISHES).map(([k, d]) => [k, { name: d.name, sell: d.sell, dish: true }]));

export const ITEMS = { ...PRODUCE, ...FORAGE, ...FISH, ...PRODUCTS, ...MINERALS, ...ARTISAN, ...FRUIT, ...WOODS, ...WEATHER_ITEMS, ...CLOTH_ITEMS, ...PONDS_ITEMS, ...AGED_ROE, ...DISH_ITEMS, ...WISH_ITEMS, ...ROMANCE_ITEMS, ...MARRIAGE_ITEMS, ...FAMILY_ITEMS, ...FESTIVAL_ITEMS, ...RING_ITEMS, ...TRINKET_ITEMS, ...BOOK_ITEMS, ...ANGLING_ITEMS, ...TRASH_ITEMS , ...ARTIFACTS, ...MARKET_ITEMS, ...LOOT_ITEMS };

// v338 (roadmap 117d): an ingredient a recipe or a neighbour names may be filled by any item that stands for it
// (its data's as): flower honey for meadow honey. Plainest (cheapest) first, so recipes use that up before the rest.
export const FILLS = {};
for (const [k, it] of Object.entries(ITEMS)) if (it.as) (FILLS[it.as] ||= [it.as]).push(k);
for (const list of Object.values(FILLS)) list.sort((a, b) => ITEMS[a].sell - ITEMS[b].sell);
export const fillsFor = (k) => FILLS[k] || [k];

// Roadmap 420: an amount of a thing in words, one way everywhere: "3 cucumbers", "2 eggs", "12 copper ore". A name's
// plural is worked out from its last word, so a new item needs nothing here unless that word has none (SAME) or an odd
// one (ODD). An item whose whole name is the exception says so itself, with `many` (Stone: a violet stone has a plural).

// Words that stay as they are: what is weighed or poured, not counted, and the fish that are the same in any number.
const SAME = new Set(`milk butter cheese spread oil honey syrup flour sugar roe wool cloth silk wood hardwood driftwood fiber
  ore coal gel quartz amber glass chitin mulch bait bread tea stuffing broth
  kale garlic broccoli corn wheat buckwheat celeriac choi thyme sorrel mint moss holly coral wine juice
  fish whitefish flatfish inkfish blowfish catfish crayfish trout pike char carp koi grayling perch rudd dace bass shad salmon chub sturgeon`.split(/\s+/));
const ODD = { tomato: 'tomatoes', potato: 'potatoes', shelf: 'shelves', leaf: 'leaves', narcissus: 'narcissi' };

export function plural(name) {
  const at = name.lastIndexOf(' ') + 1, head = name.slice(at), low = head.toLowerCase();
  if (SAME.has(low)) return name;
  if (ODD[low]) return name.slice(0, at) + head[0] + ODD[low].slice(1);
  if (/(ss|us|x|z|ch|sh)$/.test(low)) return `${name}es`;
  if (/s$/.test(low)) return name;   // more than one already: pressed flowers
  return /[^aeiou]y$/.test(low) ? `${name.slice(0, -1)}ies` : `${name}s`;
}
// "3 Cucumbers", for lists and rows; `amount` for the middle of a sentence. k: an item's key, or a kit piece's. kit: it goes
// to the kit if it can (the growth tonic, not the drink of the same key).
export function counted(k, n, kit = false) {
  const d = kit ? PLACEABLES[k] || ITEMS[k] : ITEMS[k] || PLACEABLES[k], name = d ? (n === 1 ? d.name : d.many || plural(d.name)) : k;
  return `${n.toLocaleString('en-US')} ${name}`;
}
export const amount = (k, n) => counted(k, n).toLowerCase();
// Each of { key: n }, as a list.
export const countedAll = (o, kit = false) => Object.entries(o || {}).map(([k, n]) => counted(k, n, kit)).join(', ');
export const amounts = (o) => countedAll(o).toLowerCase();

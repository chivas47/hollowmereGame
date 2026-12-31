// Roadmap 420: an amount of a thing in words, one way everywhere: "3 cucumbers", "2 eggs", "12 copper ore". A name's
// plural is worked out from its last word, so a new item needs nothing here unless that word has none (SAME) or an odd
// one (ODD). An item whose whole name is the exception says so itself, with `many` (Stone: a violet stone has a plural).
import { ITEMS } from './items.js';
import { PLACEABLES } from './crafting.js';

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

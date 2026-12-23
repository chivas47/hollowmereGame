// Your mark on their homes (roadmap 232). Every neighbour whose home you can visit has a shelf there with nothing on it,
// until you give them something they love: from then on it holds the latest such gift, as G.S.npcs[id].shown (an item).
// The shelf is a `keepsake` piece in the floor plan (by: whose), drawn in render/interiors.js with the item's own picture.
import { G } from '../core/game.js';
import { ITEMS } from '../data/items.js';
import { INTERIORS, piecesOf } from '../data/interiors.js';
import { VENUES } from '../data/venues.js';
import { NPCS } from '../data/npcs.js';

const nameOf = (id) => NPCS.find((d) => d.id === id)?.name;
// Where each neighbour's shelf is: { ines: 'ines', wren: 'store', ... }.
export const SHELVES = Object.fromEntries([...Object.keys(INTERIORS), ...Object.keys(VENUES)].flatMap((at) => piecesOf(at).filter((p) => p.by).map((p) => [p.by, at])));

// After a gift. Returns what they say about it the first time one goes on the shelf, else ''.
export function keep(id, item, kind) {
  const st = G.S.npcs[id];
  if (kind !== 'loved' || !SHELVES[id] || !ITEMS[item]) return '';
  const first = !st.shown;
  st.shown = item;
  return first ? `This is going on ${nameOf(id)}'s shelf, ${VENUES[SHELVES[id]] ? `at ${VENUES[SHELVES[id]].name}` : 'at home'}. Look in and see it.` : '';
}

// What you read when you look at the shelf.
export function shelfWords(id) {
  const it = ITEMS[G.S.npcs[id]?.shown];
  return it ? `The ${it.name.toLowerCase().replace(/^(the|a) /, '')} you gave ${nameOf(id)}, on a shelf of its own.` : `An empty shelf. ${nameOf(id)} is keeping it for something to love.`;
}

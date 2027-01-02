// Family (v53): children (G.S.children, G.S.baby, G.S.childAsk), divorce at the town hall, and the roommate's
// differences from a spouse (no children). See data/family.js.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction, addEntities, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { NPCS } from '../data/npcs.js';
import { CHILD, stageAt, CHILD_NAMES, CHILD_LINES, DIVORCE } from '../data/family.js';
import { drawChild, drawChildInBed, bedDepth } from '../render/sprites.js';
import { bedFor, syncBeds } from './beds.js';   // 463
import { hearts } from './npcs.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it

const nameOf = (id) => NPCS.find((d) => d.id === id)?.name || id;
export const ageOf = (c) => G.S.day - c.born;
export const stageOf = (c) => stageAt(ageOf(c));

// Whether your spouse might ask tonight: married (not a roommate), 10+ hearts, the nursery, room for another child.
export function canAsk() {
  const S = me();
  return !!S.spouse && !S.roommate && hearts(S.npcs[S.spouse]) >= CHILD.hearts && (S.upgrades.house || 0) >= CHILD.houseTier
    && S.children.length < CHILD.max && !S.baby;
}
on('day:start', () => { if (canAsk() && Math.random() < CHILD.askChance) G.S.childAsk = G.S.day; });
export const askingTonight = () => G.S.childAsk === G.S.day && canAsk();
export function answerChild(yes) {
  const S = me();
  S.childAsk = 0;
  if (yes) { S.baby = { due: S.day + 1 + CHILD.days }; notify(`${nameOf(S.spouse)} is overjoyed. In two weeks there will be a baby in the nursery.`); }
  changed();
}

// The birth: the morning the baby is due.
on('day:start', () => {
  const S = me();
  if (!S.baby || S.day < S.baby.due) return;
  S.baby = null;
  const used = new Set(S.children.map((c) => c.name)), name = CHILD_NAMES.find((n) => !used.has(n)) || 'Little one';
  S.children.push({ name, born: S.day, hug: 0, love: 0 });
  emit('ui:birth', S.children.length - 1);
  changed();
});
export function nameChild(i, name) { const c = G.S.children[i], n = String(name || '').trim().slice(0, 16); if (c && n) { c.name = n; changed(); } }

// Where each child is in the farmhouse nursery (house tiles): the baby in the crib, the crawler and toddler on the floor by day
// and, 463, in their own bed from CHILD.bedtime (systems/beds.js; one with no room for a bed stays up). asleep, bed: then.
const spots = [[[2, 3], [3, 5], [2, 7]], [[2, 3], [4, 5], [3, 7]]];
export function childAt(i) {
  const c = G.S.children[i], st = ['baby', 'crawler', 'toddler'].indexOf(stageOf(c)), night = G.S.time >= CHILD.bedtime, bed = st > 0 && night && bedFor(`child${i}`);
  if (st === 0) return { x: 2, y: 3, crib: true, asleep: night };
  if (bed) return { ...bed, bed, asleep: true };
  const [x, y] = spots[i % 2][st], wobble = st === 2 ? Math.round(Math.sin((G.S.time + i * 37) / 23)) : 0;
  return { x: x + Math.max(-1, Math.min(0, wobble)), y };
}
addEntities(() => (mapNow() !== 'house' ? [] : G.S.children.map((c, i) => {
  const p = childAt(i), st = stageOf(c);
  if (p.bed) return { y: bedDepth(p.bed), draw: (g) => drawChildInBed(g, p.bed, i) };
  return { y: p.y * T + 13 + (p.crib ? 1 : 0), shadow: st === 'baby' ? null : casterOf(st === 'crawler' ? 'crawler' : 'child', p.x * T + 8, p.y * T + 13), draw: (g) => drawChild(g, p.x * T + 8, p.y * T + 13, st, i) };
})));

// A daily hug (Stardew: talk to a child each day).
const childOn = ({ tx, ty, mapId }) => (mapId !== 'house' ? -1 : G.S.children.findIndex((c, k) => { const p = childAt(k); return p.x === tx && (p.y === ty || (p.bed && p.y + 1 === ty)); }));
addPrompt(USE.child, (ctx) => {   // 463
  const i = childOn(ctx), c = G.S.children[i];
  return !c ? null : c.hug === G.S.day ? `Look in on ${c.name}` : `${childAt(i).asleep ? 'Tuck in' : 'Hug'} ${c.name}`;
});
addInteraction(USE.child, (ctx) => {
  const i = childOn(ctx), c = G.S.children[i];
  if (!c) return false;
  const st = stageOf(c), asleep = childAt(i).asleep, L = CHILD_LINES, tell = (l) => notify(l.replace('{name}', c.name)), some = (l) => l[(G.S.day + i) % l.length];
  if (c.hug === G.S.day) { tell(some(asleep ? L.asleep : L.busy[st])); return true; }
  c.hug = G.S.day; c.love = (c.love || 0) + CHILD.hug;
  tell((asleep ? L.tuck : L.hug)[st]);
  changed();
  return true;
});

// ---- Divorce at the town hall ----
export function divorce() {
  const S = me(), id = S.spouse;
  if (!id || S.gold < DIVORCE.cost) return false;
  pay(DIVORCE.cost, { quiet: true });
  const st = S.npcs[id];
  Object.assign(st, { married: false, dating: false, pts: 0 });
  S.spouse = null; S.roommate = false; S.baby = null; S.childAsk = 0;
  syncBeds();
  notify(S.children.length ? `${nameOf(id)} has moved out. The children stay with you.` : `${nameOf(id)} has moved out.`);
  changed();
  return true;
}
// v98: the town hall's door takes you inside; the clerk's counter opens this (systems/venues.js).

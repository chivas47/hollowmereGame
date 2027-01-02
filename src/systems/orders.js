// v61: special orders on the quest board (data/orders.js).
// G.S.orders = { week, offer: [keys], active: { key, due, given } | null, done: n, marks: [keys] }.
// 145: marks: orders whose lasting reward (data/orders.js mark) has been given, the first time each is done.
import { G, me } from '../core/game.js';
import { on, emit, changed, notify } from '../core/events.js';
import { ORDERS, ORDER_POINTS, ORDERS_FROM, ORDERS_OFFERED } from '../data/orders.js';
import { NPCS } from '../data/npcs.js';
import { addPoints } from './npcs.js';
import { grangeKind } from './festivals.js';
import { fmtGold } from '../core/format.js';

const O = () => G.S.orders;
export const ordersOpen = () => G.S.day >= ORDERS_FROM;
const week = (day) => Math.floor((day - 1) / 7);
const nameOf = (id) => NPCS.find((d) => d.id === id).name;
export const orderLeft = () => { const a = O().active; return a ? ORDERS[a.key].n - a.given : 0; };
// Bag items an order takes.
export const orderItems = (key) => {
  const o = ORDERS[key];
  return Object.keys(G.S.bag).filter((k) => G.S.bag[k] > 0 && (o.item ? k === o.item : grangeKind(k) === o.kind));
};

// The week's offer: the same two orders for everyone that week, never the one in hand.
function offer() {
  const S = me(), w = week(S.day), keys = Object.keys(ORDERS).filter((k) => k !== O().active?.key);
  O().week = w;
  O().offer = Array.from({ length: ORDERS_OFFERED }, (_, i) => keys[(w * 3 + i * 5) % keys.length]).filter((k, i, a) => a.indexOf(k) === i);
}
on('day:start', () => {
  const S = me(), a = O().active;
  if (a && S.day > a.due) {
    notify(`The order "${ORDERS[a.key].name}" ran out of time. ${nameOf(ORDERS[a.key].npc)} found someone else.`);
    O().active = null;
  }
  if (ordersOpen() && O().week !== week(S.day)) offer();
});
on('game:loaded', () => { if (ordersOpen() && O().week !== week(G.S.day)) offer(); });

export function takeOrder(key) {
  const S = me();
  if (!ordersOpen() || O().active || !O().offer.includes(key)) return false;
  O().active = { key, due: S.day + ORDERS[key].days - 1, given: 0 };
  O().offer = O().offer.filter((k) => k !== key);
  notify(`You took the order. ${ORDERS[key].days} days to bring ${ORDERS[key].n}.`);
  changed();
  return true;
}
// Hands in as many of an item as the bag holds and the order still needs.
export function handIn(item) {
  const S = me(), a = O().active;
  if (!a || !orderItems(a.key).includes(item)) return 0;
  const n = Math.min(S.bag[item], orderLeft());
  S.bag[item] -= n; a.given += n;
  emit('sfx', orderLeft() <= 0 ? 'coin' : 'place');   // 466
  if (orderLeft() <= 0) {
    const o = ORDERS[a.key];
    S.gold += o.gold;
    addPoints(o.npc, ORDER_POINTS);
    O().active = null; O().done = (O().done || 0) + 1;
    notify(`Order complete: ${o.name}. +${fmtGold(o.gold)}, and ${nameOf(o.npc)} is delighted.`);
    leaveMark(S, a.key);
    emit('order:done', a.key);   // v69: a prize ticket (systems/market.js)
  } else notify(`Handed in ${n}. ${orderLeft()} more to go.`);
  changed();
  return n;
}

// 145: what an order leaves behind the first time it is done: a dish on the Lantern's menu (systems/town.js tavernMenu
// reads marks), a recipe, or a keepsake in the kit. Returns the mark given, or null.
export function leaveMark(S, key) {
  const m = ORDERS[key]?.mark;
  if (!m || S.orders.marks.includes(key)) return null;
  S.orders.marks.push(key);
  if (m.recipe && !S.recipes.includes(m.recipe)) S.recipes.push(m.recipe);
  if (m.kit) S.kit[m.kit] = (S.kit[m.kit] || 0) + 1;
  notify(m.said);
  return m;
}
// 145: the dishes orders have put on the Lantern's menu.
export const orderDishes = (S = me()) => S.orders.marks.map((k) => ORDERS[k]?.mark?.menu).filter(Boolean);

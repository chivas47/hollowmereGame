// v69: the travelling cart, the bookseller, the ranch counter and the prize machine (systems/market.js).
import { G, me } from '../core/game.js';
import { on, notify } from '../core/events.js';
import { CART, BOOKSELLER, PRIZES } from '../data/market.js';
import { SHOPS } from '../data/town.js';
import { COOP, BARN, AUTOPETTER } from '../data/upgrades.js';
import { ITEMS } from '../data/items.js';
import { BOOKS } from '../data/books.js';
import { cartStock, cartLeft, buyCart, bookStock, bookPrice, buyBook, ranchAnimals, ranchUnlocked, nextPrize, pullPrize } from '../systems/market.js';
import { buyLivestock, buyTool, noRoom, buyAutoPetter, hasAutoPetter } from '../systems/livestock.js';
import { buyFeed } from '../systems/coop.js';
import { buyHay } from '../systems/barn.js';
import { openModal, closeModal } from './modal.js';
import { $, own } from './dom.js';
import { fmtGold, an } from '../core/format.js';
import { shopRow, itemIcon, glyph, animalIcon } from './picture.js';

const g = (n) => `${fmtGold(n)}`;
const row = (title, detail, button, icon = '', price = null, cls = '') => shopRow({ icon, title, detail, price, btns: button, cls });   // 125b
const buy = (attr, key, cost, label = 'Buy') => `<button data-${attr}="${key}" ${G.S.gold < cost ? 'disabled' : ''}>${label}</button>`;
const D = own(() => ({ shown: null }));   // 444

function cart() {
  D.shown = cart;
  const rows = cartStock().map((o) => row(ITEMS[o.key].name, `${cartLeft(o)} left.`, cartLeft(o) > 0 ? buy('cart', o.key, o.cost) : '<span class="role">Sold</span>', itemIcon(o.key), cartLeft(o) > 0 ? o.cost : null)).join('');
  openModal(`<h2>${CART.name}</h2><p class="role">${CART.keeper} leans on a painted wagon. "Here till eight. Odd things from far roads, and never the same twice." You have <b>${g(G.S.gold)}</b>.</p>${rows}`,
    [['Leave', closeModal, true]]);
}

function bookseller() {
  D.shown = bookseller;
  const rows = bookStock().map((k) => row(BOOKS[k].name, BOOKS[k].power || (BOOKS[k].all ? 'XP in every skill.' : 'Skill XP.'), buy('book', k, bookPrice(k)), itemIcon(k), bookPrice(k))).join('');
  openModal(`<h2>${BOOKSELLER.name}</h2><p class="role">${BOOKSELLER.keeper} pushes up a pair of ink-stained cuffs. "Two days a season, then the road again." You have <b>${g(G.S.gold)}</b>.</p>${rows}`,
    [['Leave', closeModal, true]]);
}

function ranch() {
  D.shown = ranch;
  const S = me(), s = SHOPS.ranch;
  let html = `<h2>${s.name}</h2><p class="role">${s.keeper} brushes straw off an apron. "Feed, tools and stock. Build bigger and I'll have more to sell you." You have <b>${g(S.gold)}</b>.</p>`;
  html += `<h3>Feed</h3>${row('Chicken feed', `Each. You have ${S.feed}.`, buy('rfeed', 1, COOP.feedCost, 'Buy 1') + buy('rfeed', 10, COOP.feedCost * 10, 'Buy 10'), glyph('feed'), COOP.feedCost)}`;
  html += row('Hay', `Each. You have ${S.hay}.`, buy('rhay', 1, BARN.hayCost, 'Buy 1') + buy('rhay', 10, BARN.hayCost * 10, 'Buy 10'), glyph('hay'), BARN.hayCost);
  html += `<h3>Tools</h3>${Object.entries(BARN.tools).map(([k, t]) => row(t.name, S.ranch[k] ? 'You have it.' : t.desc, S.ranch[k] ? '' : buy('rtool', k, t.cost), glyph(k), S.ranch[k] ? null : t.cost)).join('')}`;
  html += ['coop', 'barn'].map((home) => {   // 149: the auto-petters, once the building stands
    const d = AUTOPETTER[home], have = hasAutoPetter(home), up = S.built[home] === true;
    return row(d.name, have ? 'You have it. It pets them every morning.' : up ? d.desc : `In stock once you have ${an(home)}.`, have || !up ? '' : buy('rauto', home, AUTOPETTER.cost), glyph('petter'), have ? null : AUTOPETTER.cost);
  }).join('');
  html += `<h3>Animals</h3>${ranchAnimals().map(([k, a]) => {
    if (!ranchUnlocked(k)) return row(a.name, `In stock once you have ${an((COOP.animals[k] ? COOP : BARN).levels[a.level].label.toLowerCase())}.`, '<span class="role">Coming</span>', animalIcon(k), a.cost, 'beastrow');
    const why = noRoom(k);
    return row(a.name, why || '', why ? '' : buy('ranimal', k, a.cost), animalIcon(k), a.cost, 'beastrow');
  }).join('')}`;
  openModal(html, [['Leave', closeModal, true]]);
}

function prizes() {
  D.shown = prizes;
  const S = me(), p = nextPrize(), n = S.bag.prizeticket || 0;
  openModal(`<h2>The prize machine</h2><p class="role">A brass box with a crank and a little window. A sign: "One ticket a turn. Tickets for every job done off the board and every order."</p>`
    + row(`Next prize: ${p.n > 1 ? `${p.n} × ` : ''}${ITEMS[p.key].name}`, `You have ${n} ticket${n === 1 ? '' : 's'}. The prizes go round in a set order of ${PRIZES.length}.`, `<button data-prize ${n > 0 ? '' : 'disabled'}>Turn the crank</button>`, itemIcon(p.key)),
  [['Leave', closeModal, true]]);
}

on('ui:cart', cart);
on('ui:bookseller', bookseller);
on('ui:ranch', ranch);
on('ui:prizes', prizes);

$('#mbody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cart],[data-book],[data-rfeed],[data-rhay],[data-rtool],[data-rauto],[data-ranimal],[data-prize]');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.cart) buyCart(d.cart);
  else if (d.book) buyBook(d.book);
  else if (d.rfeed) buyFeed(+d.rfeed);
  else if (d.rhay) buyHay(+d.rhay);
  else if (d.rtool) buyTool(d.rtool);
  else if (d.rauto) { if (buyAutoPetter(d.rauto)) notify(`Tamsin will fit the ${AUTOPETTER[d.rauto].name.toLowerCase()} tonight. It starts tomorrow morning.`); }   // 149
  else if (d.ranimal) { const name = buyLivestock(d.ranimal); if (name) notify(`${name} will be waiting at the ${COOP.animals[d.ranimal] ? 'coop' : 'barn'}.`); }
  else if ('prize' in d) { const p = pullPrize(); if (p) notify(`The machine rattles and drops ${p.n > 1 ? `${p.n} × ${ITEMS[p.key].name}` : an(ITEMS[p.key].name)}.`); }
  if (D.shown) D.shown();
});

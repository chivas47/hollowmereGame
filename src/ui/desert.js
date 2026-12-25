// v64: the dunes' dialogs: the coach, the Oasis, the desert trader and the casino (systems/desert.js).
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { CROPS } from '../data/crops.js';
import { ITEMS } from '../data/items.js';
import { canBuy } from '../systems/economy.js';
import { rumour } from '../systems/dunes.js';
import { forecast, pagesFound } from '../systems/dunewinds.js';   // 279
import { enterHall } from '../systems/sunstair.js';
import { PAGES } from '../data/dunewinds.js';
import { OASIS, CASINO, coachFare, rideOut, oasisSeeds, buySeeds, buyOasis, todaysTrade, canTrade, trade, tradeName, buyCoins, spin, buyCoinItem } from '../systems/desert.js';
import { openModal, closeModal } from './modal.js';
import { $ } from './dom.js';
import { fmtGold } from '../core/format.js';
import { shopRow, itemIcon, seedIcon, offerIcon, glyph } from './picture.js';

const g = (n) => `${fmtGold(n)}`;
const row = (title, detail, button, icon = '', price = null, tag = '') => shopRow({ icon, title, detail, price, tag, btns: button });   // 125b
const list = (o, kit) => Object.entries(o).map(([k, n]) => `${n} ${tradeName(k, kit)}`).join(', ');
let lastSpin = null;

function coach() {
  openModal(`<h2>The coach</h2><p class="role">A dusty coach and a driver who has seen it all. ${coachFare() ? `"To the dunes? ${g(coachFare())}, and I'll bring you back for nothing."` : 'The driver sees your token and sits up straight. "Any hour, any weather. Not a coin."'} You have <b>${g(G.S.gold)}</b>.</p>`,
    [['Ride', () => { closeModal(); rideOut(); }], ['Not now', closeModal, true]]);
}
function oasis() {
  const S = me();
  const seeds = oasisSeeds().map((k) => row(`${CROPS[k].name} seeds`, `Each. ${CROPS[k].days} days, ${CROPS[k].seasons.join(' and ')}. You have ${S.seeds[k] || 0}.`,
    `<button data-oseed="${k}" ${canBuy(k, 1, 'oasis') ? '' : 'disabled'}>Buy 1</button><button data-oseed="${k}" data-n="5" ${canBuy(k, 5, 'oasis') ? '' : 'disabled'}>Buy 5</button>`, seedIcon(k), CROPS[k].seed)).join('');
  const goods = OASIS.goods.map((o) => row(ITEMS[o.key].name, '', `<button data-ogood="${o.key}" ${S.gold < o.cost ? 'disabled' : ''}>Buy</button>`, itemIcon(o.key), o.cost)).join('');
  openModal(`<h2>${OASIS.name}</h2><p class="role">${OASIS.keeper} fans herself behind the counter. "Seeds you won't find in town, and cold things for the heat." She lowers her voice. "${rumour()} ${forecast()}" You have <b>${g(S.gold)}</b>.</p><h3>Seeds</h3>${seeds}<h3>Goods</h3>${goods}`, [...(pagesFound().length ? [[`The surveyor's pages (${pagesFound().length} of ${PAGES.length})`, pages, true]] : []), ['Leave', closeModal, true]]);
}
function dtrader() {
  const t = todaysTrade(), done = G.S.desertTraded === G.S.day;
  openModal(`<h2>The desert trader</h2><p class="role">A trader under a striped awning. "No coin. Only fair swaps, one a day. Talk is free: ${rumour()}"</p>`
    + row(`${list(t.get, t.kit)}`, done ? 'Traded today.' : `For ${list(t.give)}.`, `<button data-dtrade ${canTrade() ? '' : 'disabled'}>Trade</button>`, t.kit ? offerIcon({ kit: t.get }) : offerIcon({ bag: t.get })), [['Leave', closeModal, true]]);
}
function casino() {
  const c = G.S.casino;
  const face = { cherry: 'Cherry', bell: 'Bell', star: 'Star', moon: 'Moon', seven: 'Seven' };
  const result = lastSpin ? `<p class="gift">${lastSpin.reels.map((r) => face[r]).join(' | ')}: ${lastSpin.won ? `you win ${lastSpin.won} coins!` : 'nothing this time.'}</p>` : '';
  openModal(`<h2>${CASINO.name}</h2><p class="role">Lamps, velvet and the clatter of the wheels. You have <b>${c.coins.toLocaleString('en-US')} coins</b> and <b>${g(G.S.gold)}</b>.</p>`
    + row(`${CASINO.lot} club coins`, 'Coins are not bought back.', `<button data-coins ${G.S.gold < CASINO.lotCost ? 'disabled' : ''}>Buy</button>`, glyph('achievements'), CASINO.lotCost)
    + `<h3>The wheels</h3><p class="role">Three alike pays: cherries 4x, bells 10x, stars 18x, moons 40x, sevens 100x. Two cherries pay 1.5x.</p>${result}`
    + `<div class="btns">${CASINO.bets.map((b) => `<button data-spin="${b}" ${c.coins < b ? 'disabled' : ''}>Bet ${b}</button>`).join('')}</div>`
    + '<h3>Prize counter</h3>' + CASINO.shop.map((o) => { const owned = o.once && c.bought.includes(o.key); return row(o.label, owned ? 'You have it.' : '', `<button data-cprize="${o.key}" ${owned || c.coins < o.coins ? 'disabled' : ''}>Buy</button>`, offerIcon(o, 'wardrobe'), null, owned ? '' : `${o.coins.toLocaleString('en-US')} coins`); }).join(''),
    [['Leave', () => { lastSpin = null; closeModal(); }, true]]);
}
// 279: the surveyor's pages, kept at the Oasis; and where on the Sunless Stair to start.
function pages() {
  const found = pagesFound();
  openModal(`<h2>The surveyor's pages</h2><p class="role">${found.length} of ${PAGES.length}. They turn up where the Dunes give something up: dig marks, the week's cache, a wagon in the wind, chests.</p>${found.map((p, i) => `<p><b>${i + 1}.</b> ${p}</p>`).join('')}`, [['Back', oasis]]);
}
on('ui:sunstair', ({ starts }) => openModal('<h2>The Sunless Stair</h2><p class="role">Twelve halls, moved about each Monday. Each landing you have lit remembers you.</p>', [...starts.map((n) => [`Hall ${n}`, () => { closeModal(); enterHall(n); }]), ['Not now', closeModal, true]]));
on('ui:coach', coach);
on('ui:oasis', oasis);
on('ui:dtrader', dtrader);
on('ui:casino', () => { lastSpin = null; casino(); });

$('#mbody').addEventListener('click', (e) => {
  const os = e.target.closest('[data-oseed]'), og = e.target.closest('[data-ogood]');
  if (os && !os.disabled) { buySeeds(os.dataset.oseed, Number(os.dataset.n || 1)); oasis(); return; }
  if (og && !og.disabled) { buyOasis(og.dataset.ogood); oasis(); return; }
  if (e.target.closest('[data-dtrade]')) { trade(); dtrader(); return; }
  if (e.target.closest('[data-coins]')) { buyCoins(); casino(); return; }
  const sp = e.target.closest('[data-spin]'), cp = e.target.closest('[data-cprize]');
  if (sp && !sp.disabled) { lastSpin = spin(Number(sp.dataset.spin)); casino(); return; }
  if (cp && !cp.disabled) { buyCoinItem(cp.dataset.cprize); casino(); }
});

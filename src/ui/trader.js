// The sewer trader's dialog (v45): a few rare things, some once, some a day.
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { TRADER } from '../data/hidden.js';
import { ITEMS } from '../data/items.js';
import { left, buyFromTrader, stocked } from '../systems/hidden.js';
import { openModal, closeModal } from './modal.js';
import { shopRow, itemIcon } from './picture.js';
import { $ } from './dom.js';
import { fmtGold } from '../core/format.js';

function trader() {
  const S = me();
  const rows = TRADER.stock.filter(stocked).map((o) => {
    const n = left(o), what = o.note || (o.daily ? `${n} left today.` : '');
    return shopRow({ icon: itemIcon(o.key), title: ITEMS[o.key].name, detail: what, price: n <= 0 ? null : o.cost,   // 125b
      btns: n <= 0 ? '<span class="role">Sold</span>' : `<button data-trade="${o.key}" ${S.gold < o.cost ? 'disabled' : ''}>Buy</button>` });
  }).join('');
  openModal(`<h2>${TRADER.name}</h2><p class="role">A hooded figure turns up the lamp. "Not many come down here. Fewer still with coin." You have <b>${fmtGold(S.gold)}</b>.</p>${rows}`,
    [['Leave', closeModal, true]]);
}

on('ui:trader', trader);

$('#mbody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-trade]');
  if (b && !b.disabled && buyFromTrader(b.dataset.trade)) trader();
});

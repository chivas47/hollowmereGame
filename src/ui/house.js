// The catalogue lectern in the farmhouse: furniture, wallpaper and flooring.
// v331 (roadmap 114): furniture by room set (a picker), the weekly stock of collector's pieces, and the collection count.
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { FURNITURE, WALLPAPERS, FLOORS, DECOR_COST, CATALOGUE_COST, SETS } from '../data/furniture.js';
import { buyFurniture, furniturePrice, setDecor, buyCatalogue, onSale, weeklyStock, stockDaysLeft, setPieces, setOwned, collected } from '../systems/house.js';
import { shopRow, kitIcon, glyph } from './picture.js';
import { openModal, closeModal } from './modal.js';
import { $, $$, centreInRow, own } from './dom.js';
import { fmtGold } from '../core/format.js';

const D = own(() => ({ tab: 'furniture', room: Object.keys(SETS)[0] }));   // 444

function swatch(d) { return `<span class="decor" style="background:${d.base};box-shadow:inset 0 -6px 0 ${d.accent}"></span>`; }

const rows = (list) => `<div class="cols">${list.join('')}</div>`;

// v331: one piece's row: its picture, price, what you have, and Buy (or when a collector's piece comes round).
function pieceRow(k, S) {
  const f = FURNITURE[k], sale = onSale(k, S), price = furniturePrice(k, S), have = S.house.owned.includes(k);
  const notes = [f.stock === 'week' ? 'Collector\'s piece' : null, f.walk ? 'Walk over it' : null, S.kit[k] ? `${S.kit[k]} in your kit` : null, have ? 'Collected' : null].filter(Boolean).join('. ');
  const buy = sale ? `<button data-buy-furn="${k}" ${S.gold < price ? 'disabled' : ''}>Buy</button>` : '<span class="hint">In the weekly stock some weeks</span>';
  return shopRow({ icon: kitIcon(k), title: f.name, detail: notes, price: price || null, tag: price ? '' : 'Free', btns: buy });
}

function catalogue() {
  const S = me(), free = S.house.catalogue;
  const TABS = { furniture: 'Furniture', week: 'This week', wallpaper: 'Wallpaper', flooring: 'Flooring' };
  const tabs = Object.entries(TABS).map(([t, label]) => `<button data-cat-tab="${t}" aria-pressed="${D.tab === t}">${label}</button>`).join('');
  const { owned, total } = collected(S);
  let body = '';
  if (D.tab === 'furniture') {
    const rooms = Object.entries(SETS).map(([k, set]) => `<button data-cat-room="${k}" aria-pressed="${D.room === k}">${set.name} ${setOwned(k, S)}/${setPieces(k).length}</button>`).join('');
    body = `<div class="btns bagcats">${rooms}</div>${rows(setPieces(D.room).map((k) => pieceRow(k, S)))}`;
  } else if (D.tab === 'week') {
    const left = stockDaysLeft(S.day);
    body = `<p class="hint">Collector's pieces, a few at a time. This stock changes in ${left} day${left === 1 ? '' : 's'}; every piece comes round again within four weeks, and one you own can be bought again any time.</p>`
      + rows(weeklyStock(S.day).map((k) => pieceRow(k, S)));
  } else {
    const part = D.tab === 'wallpaper' ? 'wall' : 'floor', list = part === 'wall' ? WALLPAPERS : FLOORS;
    body = rows(list.map((d, i) => { const on = S.house[part] === i; return shopRow({ art: swatch(d), title: d.name, detail: on ? 'In use' : '', price: on || free ? null : DECOR_COST,
      btns: on ? '' : `<button data-decor="${part}:${i}" ${!free && S.gold < DECOR_COST ? 'disabled' : ''}>Use</button>` }); }));
  }
  const full = free ? '<p class="gift">You own the full catalogue: everything here is free but the collector\'s pieces.</p>'
    : shopRow({ icon: glyph('museum'), title: 'Full catalogue', detail: 'Every piece (but the collector\'s pieces), wallpaper and floor free from then on.', price: CATALOGUE_COST, btns: `<button data-catalogue ${S.gold < CATALOGUE_COST ? 'disabled' : ''}>Buy</button>` });
  openModal(`<h2>Catalogue</h2><div class="btns jtabs" role="tablist" aria-label="Catalogue tabs">${tabs}</div><p class="role">You have <b>${fmtGold(S.gold)}</b>. Collected <b>${owned} of ${total}</b> pieces. Furniture goes to the kit (slot 7): face the floor and press Use to place it, face it again to pick it up. Gallery pieces hang on a wall: face the wall from the floor.</p>${body}${full}`, [['Close', closeModal, true]], { size: 'frame' });
  for (const b of $$('#mbody .jtabs [aria-pressed="true"], #mbody .bagcats [aria-pressed="true"]')) centreInRow(b);   // on a phone both are rows that scroll
}

on('ui:catalogue', () => { D.tab = 'furniture'; catalogue(); });

$('#mbody').addEventListener('click', (e) => {
  const t = e.target.closest('[data-cat-tab]'), f = e.target.closest('[data-buy-furn]'), d = e.target.closest('[data-decor]'), c = e.target.closest('[data-catalogue]');
  const rm = e.target.closest('[data-cat-room]');   // v331
  if (rm) { D.room = rm.dataset.catRoom; catalogue(); return; }
  if (t) { D.tab = t.dataset.catTab; catalogue(); }
  else if (f && !f.disabled) { if (buyFurniture(f.dataset.buyFurn)) catalogue(); }
  else if (d && !d.disabled) { const [part, i] = d.dataset.decor.split(':'); if (setDecor(part, +i)) catalogue(); }
  else if (c && !c.disabled) { if (buyCatalogue()) catalogue(); }
});

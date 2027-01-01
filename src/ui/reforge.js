// v403 (roadmap 128e): Corvin's bench at the smithy, in the equipment screen's look: every piece you have (worn ones
// marked) as a grid; the piece picked as a card, each affix with its own Reforge, a Reforge all, and for a carried
// piece its price and Sell. Like the equipment screen it is drawn once and then updates in place (ui/equipment.js);
// hover or focus picks, and every button works the same with a controller.
import { G } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { $, esc, own, focused, focusOn } from './dom.js';
import { openModal, closeModal } from './modal.js';
import { SHOPS } from '../data/town.js';
import { fmtGold } from '../core/format.js';
import { pieces, piece, isWorn, describePiece } from '../systems/gear.js';
import { reforgeCost, reforgeAffix, reforgeAll, canPay, sellPrice, sellPiece } from '../systems/reforge.js';
import { pieceIconURL } from './picture.js';

const D = own(() => ({ sel: null, view: null, said: '' }));   // 444
const costText = (c) => `${c.cinder} cinder, ${fmtGold(c.gold)}`;
const purse = () => `You have <b>${fmtGold(G.S.gold)}</b> and <b>${G.S.bag.cinder || 0}</b> cinder shards.`;
const order = () => Object.keys(pieces()).sort((a, b) => isWorn(b) - isWorn(a));   // worn first

function cardHTML() {
  if (!D.sel || !piece(D.sel)) return `<div class="gcard empty"><b>${SHOPS.smithy.keeper}'s bench</b><p class="role">Pick a piece. ${SHOPS.smithy.keeper} reforges what it carries (its affixes) or buys what you do not wear.</p></div>`;
  const d = describePiece(D.sel), one = reforgeCost(D.sel), all = reforgeCost(D.sel, true), worn = isWorn(D.sel);
  const lines = d.lines.map((l) => {
    if (l.kind !== 'affix') return `<li class="g${l.kind}">${esc(l.text)}</li>`;
    const i = d.lines.filter((x) => x.kind === 'affix').indexOf(l);
    return `<li class="gaffix gforge"><span>${esc(l.text)}</span><button data-reforge="${i}" ${canPay(one) ? '' : 'disabled'} title="${costText(one)}">Reforge</button></li>`;
  }).join('');
  const acts = [
    all ? `<button data-reforgeall ${canPay(all) ? '' : 'disabled'}>Reforge all (${costText(all)})</button>` : `<span class="role">A common piece carries no affixes to reforge.</span>`,
    worn ? '<span class="role">Worn: take it off to sell it.</span>' : `<button data-sell>Sell for ${fmtGold(sellPrice(D.sel))}</button>`,
  ].join('');
  return `<div class="gcard r-${d.rarity}"><b class="gcardname">${esc(d.name)}</b><span class="gtype">${d.rarityName} ${esc(d.type.toLowerCase())}${d.level > 1 ? `, item level ${d.level}` : ''}${worn ? ', worn' : ''}</span>
    <ul class="glines">${lines}</ul>${one ? `<p class="role">Reforging one affix: ${costText(one)}.</p>` : ''}<div class="btns">${acts}</div>${D.said ? `<p class="gsaid">${D.said}</p>` : ''}</div>`;
}
const cellHTML = (u) => `<button class="gcell r-${piece(u).rarity}${u === D.sel ? ' sel' : ''}${isWorn(u) ? ' worn' : ''}" data-bpick="${esc(u)}" aria-label="${esc(describePiece(u).name)}${isWorn(u) ? ', worn' : ''}" title="${esc(describePiece(u).name)}" aria-pressed="${u === D.sel}"${u === order()[0] ? ' data-autofocus' : ''}><img src="${pieceIconURL(u)}" alt=""></button>`;

function bench() {
  if (!D.sel || !piece(D.sel)) D.sel = order()[0] || null;
  D.said = '';
  openModal(`<h2>${SHOPS.smithy.keeper}'s bench</h2><p class="role gpurse">${purse()}</p>
    <div class="armory bench"><div class="gside"><div class="gcardbox" aria-live="polite">${cardHTML()}</div></div>
    <div class="gbagwrap"><h3>Your gear <span class="role">worn pieces first</span></h3><div class="gbag">${order().map(cellHTML).join('')}</div></div></div>`,
  [['Back to the counter', () => emit('ui:smithy')], ['Leave', closeModal, true]], { size: 'wide' });
  const root = $('#mbody .bench');
  D.view = { root, card: root.querySelector('.gcardbox'), purse: $('#mbody .gpurse'), grid: root.querySelector('.gbag') };
  root.addEventListener('click', onClick);
  root.addEventListener('focusin', (e) => { const b = e.target.closest?.('[data-bpick]'); if (b) pick(b.dataset.bpick); });
  root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-bpick]'); if (b) pick(b.dataset.bpick); });
  const a = focused(); if (a && root.contains(a) && a.dataset.bpick) pick(a.dataset.bpick);
}

function pick(uid) {
  if (uid === D.sel) return;
  for (const c of D.view.grid.querySelectorAll('.sel')) { c.classList.remove('sel'); c.setAttribute('aria-pressed', 'false'); }
  const el = D.view.grid.querySelector(`[data-bpick="${CSS.escape(uid)}"]`);
  if (el) { el.classList.add('sel'); el.setAttribute('aria-pressed', 'true'); }
  D.sel = uid; D.said = '';
  D.view.card.innerHTML = cardHTML();
}
function redraw(focusSel) {   // after a reforge or a sale: the card, the purse, and the cell that changed
  D.view.purse.innerHTML = purse();
  D.view.card.innerHTML = cardHTML();
  if (focusSel) focusOn(D.view.card.querySelector(focusSel));
}
function onClick(e) {
  const b = e.target.closest('[data-bpick]');
  if (b) { e.stopPropagation(); if (b.dataset.bpick !== D.sel) pick(b.dataset.bpick); else focusOn(D.view.card.querySelector('button:not([disabled])')); return; }
  const rf = e.target.closest('[data-reforge]');
  if (rf && !rf.disabled) { e.stopPropagation(); const a = reforgeAffix(D.sel, +rf.dataset.reforge); if (a) D.said = `${SHOPS.smithy.keeper} hammers it anew.`; redraw(`[data-reforge="${rf.dataset.reforge}"]`); return; }
  if (e.target.closest('[data-reforgeall]:not([disabled])')) { e.stopPropagation(); if (reforgeAll(D.sel)) D.said = `${SHOPS.smithy.keeper} reforges every line.`; redraw('[data-reforgeall]'); return; }
  if (e.target.closest('[data-sell]')) {
    e.stopPropagation();
    const cell = D.view.grid.querySelector(`[data-bpick="${CSS.escape(D.sel)}"]`), cells = [...D.view.grid.querySelectorAll('[data-bpick]')], at = cells.indexOf(cell);
    const n = sellPiece(D.sel);
    if (!n) return;
    cell.remove();
    const now = [...D.view.grid.querySelectorAll('[data-bpick]')], next = now[at] || now[now.length - 1];
    D.sel = null; D.said = '';
    if (next) { focusOn(next); pick(next.dataset.bpick); } else redraw();
    D.said = `Sold for ${fmtGold(n)}.`; D.view.purse.innerHTML = purse(); D.view.card.innerHTML = cardHTML();
  }
}
on('ui:reforge', bench);

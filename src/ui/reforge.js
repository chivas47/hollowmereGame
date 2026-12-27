// v403 (roadmap 128e): Corvin's bench at the smithy, in the equipment screen's look: every piece you have (worn ones
// marked) as a grid; the piece picked as a card, each affix with its own Reforge, a Reforge all, and for a carried
// piece its price and Sell. Like the equipment screen it is drawn once and then updates in place (ui/equipment.js);
// hover or focus picks, and every button works the same with a controller.
import { G } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { esc } from './dom.js';
import { openModal, closeModal } from './modal.js';
import { SHOPS } from '../data/town.js';
import { fmtGold } from '../core/format.js';
import { pieces, piece, isWorn, describePiece } from '../systems/gear.js';
import { reforgeCost, reforgeAffix, reforgeAll, canPay, sellPrice, sellPiece } from '../systems/reforge.js';
import { pieceIconURL } from '../render/gearArt.js';

let sel = null, view = null, said = '';
const costText = (c) => `${c.cinder} cinder, ${fmtGold(c.gold)}`;
const purse = () => `You have <b>${fmtGold(G.S.gold)}</b> and <b>${G.S.bag.cinder || 0}</b> cinder shards.`;
const order = () => Object.keys(pieces()).sort((a, b) => isWorn(b) - isWorn(a));   // worn first

function cardHTML() {
  if (!sel || !piece(sel)) return `<div class="gcard empty"><b>${SHOPS.smithy.keeper}'s bench</b><p class="role">Pick a piece. ${SHOPS.smithy.keeper} reforges what it carries (its affixes) or buys what you do not wear.</p></div>`;
  const d = describePiece(sel), one = reforgeCost(sel), all = reforgeCost(sel, true), worn = isWorn(sel);
  const lines = d.lines.map((l) => {
    if (l.kind !== 'affix') return `<li class="g${l.kind}">${esc(l.text)}</li>`;
    const i = d.lines.filter((x) => x.kind === 'affix').indexOf(l);
    return `<li class="gaffix gforge"><span>${esc(l.text)}</span><button data-reforge="${i}" ${canPay(one) ? '' : 'disabled'} title="${costText(one)}">Reforge</button></li>`;
  }).join('');
  const acts = [
    all ? `<button data-reforgeall ${canPay(all) ? '' : 'disabled'}>Reforge all (${costText(all)})</button>` : `<span class="role">A common piece carries no affixes to reforge.</span>`,
    worn ? '<span class="role">Worn: take it off to sell it.</span>' : `<button data-sell>Sell for ${fmtGold(sellPrice(sel))}</button>`,
  ].join('');
  return `<div class="gcard r-${d.rarity}"><b class="gcardname">${esc(d.name)}</b><span class="gtype">${d.rarityName} ${esc(d.type.toLowerCase())}${d.level > 1 ? `, item level ${d.level}` : ''}${worn ? ', worn' : ''}</span>
    <ul class="glines">${lines}</ul>${one ? `<p class="role">Reforging one affix: ${costText(one)}.</p>` : ''}<div class="btns">${acts}</div>${said ? `<p class="gsaid">${said}</p>` : ''}</div>`;
}
const cellHTML = (u) => `<button class="gcell r-${piece(u).rarity}${u === sel ? ' sel' : ''}${isWorn(u) ? ' worn' : ''}" data-bpick="${esc(u)}" aria-label="${esc(describePiece(u).name)}${isWorn(u) ? ', worn' : ''}" title="${esc(describePiece(u).name)}" aria-pressed="${u === sel}"${u === order()[0] ? ' data-autofocus' : ''}><img src="${pieceIconURL(u)}" alt=""></button>`;

function bench() {
  if (!sel || !piece(sel)) sel = order()[0] || null;
  said = '';
  openModal(`<h2>${SHOPS.smithy.keeper}'s bench</h2><p class="role gpurse">${purse()}</p>
    <div class="armory bench"><div class="gside"><div class="gcardbox" aria-live="polite">${cardHTML()}</div></div>
    <div class="gbagwrap"><h3>Your gear <span class="role">worn pieces first</span></h3><div class="gbag">${order().map(cellHTML).join('')}</div></div></div>`,
  [['Back to the counter', () => emit('ui:smithy')], ['Leave', closeModal, true]], { size: 'wide' });
  const root = document.querySelector('#mbody .bench');
  view = { root, card: root.querySelector('.gcardbox'), purse: document.querySelector('#mbody .gpurse'), grid: root.querySelector('.gbag') };
  root.addEventListener('click', onClick);
  root.addEventListener('focusin', (e) => { const b = e.target.closest?.('[data-bpick]'); if (b) pick(b.dataset.bpick); });
  root.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-bpick]'); if (b) pick(b.dataset.bpick); });
  const a = document.activeElement; if (root.contains(a) && a.dataset.bpick) pick(a.dataset.bpick);
}

function pick(uid) {
  if (uid === sel) return;
  for (const c of view.grid.querySelectorAll('.sel')) { c.classList.remove('sel'); c.setAttribute('aria-pressed', 'false'); }
  const el = view.grid.querySelector(`[data-bpick="${CSS.escape(uid)}"]`);
  if (el) { el.classList.add('sel'); el.setAttribute('aria-pressed', 'true'); }
  sel = uid; said = '';
  view.card.innerHTML = cardHTML();
}
function redraw(focusSel) {   // after a reforge or a sale: the card, the purse, and the cell that changed
  view.purse.innerHTML = purse();
  view.card.innerHTML = cardHTML();
  if (focusSel) view.card.querySelector(focusSel)?.focus({ preventScroll: true });
}
function onClick(e) {
  const b = e.target.closest('[data-bpick]');
  if (b) { e.stopPropagation(); if (b.dataset.bpick !== sel) pick(b.dataset.bpick); else view.card.querySelector('button:not([disabled])')?.focus({ preventScroll: true }); return; }
  const rf = e.target.closest('[data-reforge]');
  if (rf && !rf.disabled) { e.stopPropagation(); const a = reforgeAffix(sel, +rf.dataset.reforge); if (a) said = `${SHOPS.smithy.keeper} hammers it anew.`; redraw(`[data-reforge="${rf.dataset.reforge}"]`); return; }
  if (e.target.closest('[data-reforgeall]:not([disabled])')) { e.stopPropagation(); if (reforgeAll(sel)) said = `${SHOPS.smithy.keeper} reforges every line.`; redraw('[data-reforgeall]'); return; }
  if (e.target.closest('[data-sell]')) {
    e.stopPropagation();
    const cell = view.grid.querySelector(`[data-bpick="${CSS.escape(sel)}"]`), cells = [...view.grid.querySelectorAll('[data-bpick]')], at = cells.indexOf(cell);
    const n = sellPiece(sel);
    if (!n) return;
    cell.remove();
    const now = [...view.grid.querySelectorAll('[data-bpick]')], next = now[at] || now[now.length - 1];
    sel = null; said = '';
    if (next) { next.focus({ preventScroll: true }); pick(next.dataset.bpick); } else redraw();
    said = `Sold for ${fmtGold(n)}.`; view.purse.innerHTML = purse(); view.card.innerHTML = cardHTML();
  }
}
on('ui:reforge', bench);

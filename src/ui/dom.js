// v144 (item 73i): two dialogs at once. Farmer two's dialog is #modal2, a copy of #modal with the same inner ids.
// $ and $$ look only in the dialog of whoever is acting (G.partnerActing: farmer two), so every dialog file works
// for either farmer unchanged: "#modal" means theirs while they act, and the other farmer's dialog is never found.
import { G } from '../core/game.js';

const mine = () => G.partnerActing && G.P2;
export const acting = () => (mine() ? 'p2' : 'you');
const other = () => document.getElementById(mine() ? 'modal' : 'modal2');
const scoped = (s) => (mine() ? s.replace(/#modal\b/g, '#modal2') : s);
const visible = (e) => !other()?.contains(e);

export const $ = (s) => { for (const e of document.querySelectorAll(scoped(s))) if (visible(e)) return e; return null; };
export const $$ = (s) => [...document.querySelectorAll(scoped(s))].filter(visible);
// Escapes player-typed text (names) before it goes into innerHTML.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// 429: brings one button of a sideways-scrolling row (the tabs, a list's filters) to the row's middle. It moves only the
// row: scrollIntoView moved the page too when the row lay further down it, so the Bag opened on a phone part-way down.
export const centreInRow = (el) => { const row = el?.parentElement; if (row) row.scrollLeft += el.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - el.offsetWidth) / 2; };

// 444: what a dialog file remembers while its dialog is up (its tab, the piece picked, the chest opened) is each farmer's
// own: const D = own(() => ({ tab: 'items' })), then D.tab is the acting farmer's. Kept once for both, one farmer's press
// changed the other's dialog, and what you stored went into the chest farmer two had opened.
export function own(make) {
  const kept = { you: make(), p2: make() };
  return new Proxy({}, { get: (_, k) => kept[acting()][k], set: (_, k, v) => { kept[acting()][k] = v; return true; } });
}

// 444: where the acting farmer stands in their dialog. The page has one focus and it is yours; farmer two's place is the
// element marked p2at (styles.css gives it the same ring). Dialog files ask focused() and call focusOn(el), never
// document.activeElement or el.focus(), so the two never take it from each other. byHand: a mouse or a keyboard is working
// their dialog (typing in its search), so the page's focus goes along, unless your own dialog has it.
let theirs = null, byHand = false;
export const focused = () => (!mine() ? document.activeElement : theirs?.isConnected ? theirs : null);
export function focusOn(el) {
  if (!el || el.disabled || focused() === el) return;
  if (!mine()) { el.focus({ preventScroll: true }); return; }
  const hand = byHand, at = document.activeElement;
  stand(el); byHand = hand;
  if (hand && (!at || at === document.body || at.closest('#modal2'))) el.focus({ preventScroll: true });
}
function stand(el) {
  unfocus('p2'); theirs = el;
  el.setAttribute('p2at', '');
  el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));   // for the cards that follow where you stand (equipment.js, reforge.js)
}
// The page's focus came into their dialog (ui/modal.js): a mouse or a keyboard put it there.
export function cameByHand(el) { if (theirs !== el) stand(el); byHand = true; }
export function unfocus(who = acting()) {
  if (who === 'you') document.activeElement?.blur();
  else { theirs?.removeAttribute('p2at'); theirs = null; byHand = false; }
}

// v235: a dialog re-drawn after a press puts the focus back on what was pressed (by its id or first data-
// attribute), else on the first fallback found, so a controller or keyboard player keeps their place.
export function pressedKey() {
  const a = focused();
  if (!a || a === document.body || !$('#mbody')?.contains(a)) return null;
  if (a.id) return [`#${a.id}`];
  const d = [...a.attributes].find((x) => x.name.startsWith('data-') && x.name !== 'data-drag');
  return d ? [`[${d.name}="${CSS.escape(d.value)}"]`] : null;
}
export function refocusIn(keys, fallbacks = []) {
  if (!keys) return;
  const box = $('#mbody');
  focusOn([...keys, ...fallbacks].map((q) => box.querySelector(q)).find((x) => x && !x.disabled));
}

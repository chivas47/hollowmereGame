// One dialog at a time. Opening it pauses the game.
// v141 (item 73f): with a second farmer in, a dialog belongs to whoever opened it, covers only their half of the
// screen and does not pause the game (Nuno's 73a call): the other farmer keeps playing and the clock runs.
// v144 (item 73i): one dialog each. Yours is #modal, farmer two's #modal2 (opened while they act, so their Use and
// their dialog's own buttons); both can be open at once. ui/dom.js points every dialog file at the right one.
import { G } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { asThem } from '../systems/partner.js';
import { $ } from './dom.js';

// 429: what stands still at the top of a dialog: its title and its tabs, written first in its HTML. All that follows goes
// in .dpage, the one part that scrolls, so the frame, the title, the tabs and the buttons below are always in sight.
// It is all still inside #mbody, where the dialog files listen.
const HEAD = 'h2, .talkhead, [role="tablist"]';
function layPage(body) {
  const page = document.createElement('div'); page.className = 'dpage';
  let n = body.firstChild;
  while (n && (n.nodeType === 1 ? n.matches(HEAD) : !n.data?.trim())) n = n.nextSibling;
  while (n) { const next = n.nextSibling; page.append(n); n = next; }
  body.append(page);
}
// The scrolling part of the acting farmer's dialog, and how far down it is: a dialog drawn again over itself reads
// pageScroll() before and sets it after, and keeps its place.
export const dialogPage = () => $('#modal .dpage');
export function pageScroll(to) { const p = dialogPage(); if (p && to !== undefined) p.scrollTop = to; return p?.scrollTop || 0; }

const box = (who) => document.getElementById(who === 'p2' ? 'modal2' : 'modal');
const acting = () => (G.partnerActing && G.P2 ? 'p2' : 'you');
export const whoseDialog = acting;   // 422: whose a dialog opened now would be
G.dialog = { you: false, p2: false };

// Places a dialog over the half of whoever owns it, or the whole window when playing alone.
function cover(m, who) {
  const r = G.P2 && $('.screen')?.getBoundingClientRect();
  m.classList.toggle('half', !!r);
  if (!r) { m.style.left = m.style.top = m.style.width = m.style.height = ''; m.style.removeProperty('--room'); return; }
  m.style.setProperty('--room', `${r.height}px`);   // 325: the height a menu may fill (styles.css .card.frame)
  const w = r.width / 2;
  Object.assign(m.style, { left: `${r.left + (who === 'p2' ? w : 0)}px`, top: `${r.top}px`, width: `${w}px`, height: `${r.height}px` });
}

// 134b: called whenever a dialog's content goes away (another opens in its place, or it closes): a neighbour's
// voice and typing stop with their words.
const ends = [];
export const onDialogEnd = (fn) => ends.push(fn);
const ended = () => { for (const fn of ends) fn(); };
// 422: called when a dialog closes, however it closes (its button, Esc, a controller's B, its farmer leaving), with
// whose it was ('you' or 'p2'): for what a dialog holds only while it is up (an unfinished look, ui/creation.js).
const closes = [];
export const onDialogClose = (fn) => closes.push(fn);

// actions: [[label, onClick, isPrimary], ...]
// size (325): 'note', words, a question or a counter, as tall as what it says; 'wide', two things side by side (a
// chest, Corvin's bench); 'frame', a menu: one size for all of them, whatever the tab holds, so nothing moves under
// the pointer. fit: the body fills the frame and never scrolls; its content sizes itself to the room (the Gear tab).
const SIZES = ['wide', 'frame'];
export function openModal(html, actions, { size = 'note', fit = false } = {}) {
  const who = acting(), m = box(who);
  ended();
  for (const s of SIZES) m.querySelector('.card').classList.toggle(s, s === size);
  m.querySelector('.card').classList.toggle('fit', fit);
  const body = m.querySelector('#mbody'); body.innerHTML = html; layPage(body);   // a new page, so it starts at its top
  const bar = m.querySelector('#mact'); bar.innerHTML = '';
  actions.forEach(([label, fn, primary]) => {
    const b = document.createElement('button');
    b.textContent = label; if (primary) b.className = 'primary';
    b.addEventListener('click', fn);
    bar.append(b);
  });
  if (m.hidden) emit('sfx', 'ui');
  m.hidden = false;
  G.dialog[who] = true; cover(m, who);
  if (G.P2) { if (who === 'p2') G.P2.keys = {}; else G.keys = {}; }   // only the owner stops
  else { G.paused = true; G.keys = {}; }
  if (who === 'p2' && G.dialog.you) return;   // v144: your focus stays in your dialog; their pad finds theirs
  // v400: a dialog may name where focus starts (data-autofocus: the Bag's tab, the gear screen's main hand), so a
  // controller starts inside it; otherwise its main button.
  (m.querySelector('#mbody [data-autofocus]') || bar.querySelector('.primary') || bar.querySelector('button'))?.focus({ preventScroll: true });
}

// Closes the dialog of whoever is acting (farmer two's B and buttons act as them).
export function closeModal() { close(acting()); }
function close(who) {
  ended();
  box(who).hidden = true;
  G.dialog[who] = false;
  G.paused = !$('#menu').hidden; G.talking = null;
  document.activeElement?.blur();   // so the next Space press reaches the game, not a hidden button
  for (const fn of closes) fn(who);
}

// 422: farmer two has left (their B, or their controller dropped out). Whatever they had open goes with them, and a
// dialog of yours is one player's again: the whole window, the game paused, your focus kept.
on('partner:left', () => {
  const { talking } = G, at = document.activeElement;
  if (!box('p2').hidden) close('p2');
  if (box('you').hidden) return;
  cover(box('you'), 'you'); G.paused = true; G.keys = {}; G.talking = talking;
  if (at && box('you').contains(at)) at.focus({ preventScroll: true });
});

// Whether the acting farmer's dialog is open (yours, unless farmer two is acting).
export const modalOpen = () => !box(acting()).hidden;
// v141: true while `who` ('you' or 'p2') has their dialog open.
export const dialogOf = (who) => !box(who).hidden;

// v141: anything clicked or changed in farmer two's dialog runs as them (their place, map, slot and energy), once.
for (const type of ['click', 'input', 'change']) {
  box('p2').addEventListener(type, (e) => {
    if (G.partnerActing || !G.P2) return;
    e.stopImmediatePropagation(); if (type === 'click') e.preventDefault();
    asThem(() => e.target.dispatchEvent(new e.constructor(type, { bubbles: true, cancelable: true })));
  }, true);
}

// v144: the dialog files listen on #mbody and #mact once, at load; those listeners serve farmer two's dialog too.
for (const id of ['mbody', 'mact']) {
  const mineEl = box('you').querySelector(`#${id}`), theirs = box('p2').querySelector(`#${id}`), add = mineEl.addEventListener.bind(mineEl);
  mineEl.addEventListener = (type, fn, opts) => { add(type, fn, opts); theirs.addEventListener(type, fn, opts); };
}

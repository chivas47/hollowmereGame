// v126: controller support (data/gamepad.js). Polls the first connected pad every frame. In play: the stick or
// d-pad walks, A uses (held, it lifts the fishing bar), the other buttons are the keyboard's actions. With a
// dialog or the menu open: the stick or d-pad moves between its buttons (left and right step a slider), A
// presses, B goes back.
import { G, me } from '../core/game.js';
import { notify, changed } from '../core/events.js';
import { stickDirs, stickRun, nextInDirection } from '../core/pad.js';
import { PAD_BUTTONS, PAD } from '../data/gamepad.js';
import { selectSlot, switchSlot } from '../systems/slots.js';
import { act } from '../systems/interact.js';
import { runAction, escape } from './input.js';
import { special } from '../systems/specials.js';
import { usableSlots } from './hotbar.js';
import { closeModal, dialogOf } from './modal.js';
import { menuOpen, openMenu } from './menu.js';
import { titleOpen } from './title.js';
import { arcadePad } from './arcade.js';
import { onPad, setPad } from '../core/controls.js';
import { isField, openField, closeSheet, sheetIn } from './padfields.js';
import { PARTNER } from '../data/partner.js';
import { join, mayJoin, leave, partnerKeys, partnerUse, partnerSlot, asThem } from '../systems/partner.js';
import { $, focused, focusOn } from './dom.js';

const DIRS = ['up', 'down', 'left', 'right'];
let was = {}, held = {}, since = {}, running = false, was2 = {};

// The controller was the last thing used until a key, a click or a tap (core/controls.js onPad: words name its buttons).
for (const type of ['keydown', 'pointerdown']) addEventListener(type, () => setPad(false), true);

// v141: the dialog belongs to whoever opened it; the menu is yours.
const dialogBox = (who) => (who === 'you' && G.credits ? document.getElementById('credits') : dialogOf(who) ? document.getElementById(who === 'p2' ? 'modal2' : 'modal') : who === 'you' && menuOpen() ? $('#menu')
  : who === 'you' && titleOpen() ? $('#title') : null);   // v271: the title screen's buttons
const panel = (who = 'you') => { const box = dialogBox(who); return sheetIn(box) || box; };   // 437: a field's sheet over it
const centre = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };   // v400: with its size, for the beam (core/pad.js)
const focusables = (box) => [...box.querySelectorAll('button, input, select, [tabindex]')].filter((el) => !el.disabled && el.offsetParent);

// 438: what the stick can move to from `at`. Left and right stay in the row, or cross to what stands beside it (a column
// of the Bag, the farmer's preview): never up or down to another row, or to the buttons at the foot. The parts of the
// page that hold the two, just below what holds both, stand side by side if they share some height.
const shows = (el) => { const r = el.getBoundingClientRect(); return r.width && r.height ? r : null; };
function beside(at, el) {
  let both = at.parentElement, a = at, b = el;
  while (!both.contains(el)) { a = both; both = both.parentElement; }
  while (b.parentElement !== both) b = b.parentElement;
  const p = shows(a) || at.getBoundingClientRect(), q = shows(b) || el.getBoundingClientRect();
  return Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2;
}
// What scrolls (a list up and down, a row of tabs sideways) is gone through to its end before you leave it, and from
// outside only what shows of it counts.
function scroller(el, box, across = false) {
  for (let s = el.parentElement; s && box.contains(s); s = s.parentElement) {
    const more = across ? s.scrollWidth > s.clientWidth + 1 : s.scrollHeight > s.clientHeight + 1;
    if (more && /auto|scroll/.test(getComputedStyle(s)[across ? 'overflowX' : 'overflowY'])) return s;
  }
  return null;
}
const inSight = (el, s) => { const r = el.getBoundingClientRect(), v = s.getBoundingClientRect(), y = r.top + r.height / 2; return y > v.top && y < v.bottom; };
function reachable(box, at, list, dir) {
  const across = dir === 'left' || dir === 'right', own = scroller(at, box);
  const holds = new Map(list.map((el) => [el, scroller(el, box)])), seen = new Set(list.filter((el) => holds.get(el) && inSight(el, holds.get(el))).map((el) => holds.get(el)));
  let open = list.filter((el) => { const s = holds.get(el); return !s || s === own || !seen.has(s) || inSight(el, s); });   // a stretch with no button in sight: any of its buttons
  if (across) open = open.filter((el) => beside(at, el));
  const mine = across ? scroller(at, box, true) : own, inside = mine && open.filter((el) => mine.contains(el));
  return inside && nextInDirection(centre(at), inside.map(centre), dir) >= 0 ? inside : open;
}

// The button a press of dir moves to from `at`, or null.
export function nextButton(box, at, dir, list = focusables(box)) {
  const others = reachable(box, at, list.filter((el) => el !== at), dir), i = nextInDirection(centre(at), others.map(centre), dir);
  return i >= 0 ? others[i] : null;
}

// In a dialog or the menu: moves focus the pressed way (a slider takes left and right itself).
function navigate(box, dir) {
  const at = focused(), list = focusables(box);
  if (at?.type === 'range' && box.contains(at) && (dir === 'left' || dir === 'right')) {
    if (dir === 'left') at.stepDown(); else at.stepUp();
    at.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if (!list.includes(at)) { focusOn(list[0]); return; }
  const to = nextButton(box, at, dir, list);
  if (to) { focusOn(to); to.scrollIntoView({ block: 'nearest' }); }
}

// v400: LB and RB step through a dialog's tabs (any row marked role="tablist": the Bag's, the Journal's), wrapping
// round. The tab shown is the one pressed (aria-pressed).
function stepTab(box, dir) {
  const row = box.querySelector('[role="tablist"]');
  if (!row) return false;
  const tabs = [...row.querySelectorAll('button')], at = tabs.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  const next = tabs[((at < 0 ? 0 : at) + dir + tabs.length) % tabs.length];
  next?.click();
  const on = focused();   // 438: what you stood on went with its page, or is the old tab: start from the tab shown
  if (!on || !box.contains(on) || !on.offsetParent || on.closest('[role="tablist"]')) focusOn([...box.querySelectorAll('[role="tablist"] button')].find((b) => b.getAttribute('aria-pressed') === 'true'));
  return true;
}
// v400: the controller's last press marks the page (html.pad), so the focused button always shows its ring: a
// browser shows focus moved by script only sometimes. A mouse or a finger takes the mark away.
const markPad = (on) => document.documentElement.classList.toggle('pad', on);
addEventListener('pointerdown', () => markPad(false), true);

// A in a dialog: presses what has the focus; a name field or a list opens its sheet (437, ui/padfields.js).
function pressFocused(box) {
  const at = focused();
  if (!at || !box.contains(at)) focusOn(focusables(box)[0]);
  else if (isField(at)) openField(box, at);
  else at.click?.();
}

// 438: B held in play works the button of the tip that is up, else the guide's Skip: nothing else reaches them without
// a mouse. Those buttons say so (HOLD) and fill as you hold (--hold, styles.css).
let holding = 0, filled = 0;
const note = () => document.querySelector('#tip:not([hidden]) button') || document.querySelector('#guide:not([hidden]) button');
function holdB(down, pressed, box, now) {
  if (box || G.cut || G.siting || !down.back) holding = 0;
  else if (pressed.back) holding = now;
  const part = holding && note() ? (now - holding) / (PAD.hold * 1000) : 0;
  if (part !== filled) { filled = part; document.documentElement.style.setProperty('--hold', Math.min(1, part).toFixed(2)); }
  if (part >= 1) { holding = 0; note().click(); }
}

function press(name, box) {
  if (box) {
    if (name === 'use') pressFocused(box);
    else if (name === 'back' || name === 'menu') escape();
    else if (name === 'prev' || name === 'next') stepTab(box, name === 'next' ? 1 : -1);
    return;
  }
  if (name === 'use') { act(); return; }
  if (name === 'back') { if (G.siting) escape(); else runAction('special'); return; }   // B stops placing a building; otherwise (v227) the weapon special
  if (name === 'menu') { openMenu(); return; }
  if (name === 'prev' || name === 'next') { const list = usableSlots(), at = Math.max(0, list.indexOf(me().slot)), n = list.length; selectSlot(list[(at + (name === 'next' ? 1 : n - 1)) % n]); return; }   // v300: and the filled item slots
  if (name === 'seeds') { selectSlot(switchSlot()); return; }   // 441: LT switches what you hold: seeds, or what the kit places
  runAction(name);
}

// What a pad holds now, by action name (its stick counted as the d-pad).
function read(pad) {
  const down = {};
  pad.buttons.forEach((b, i) => { if (PAD_BUTTONS[i] && (b.pressed || b.value > 0.5)) down[PAD_BUTTONS[i]] = true; });
  const stick = stickDirs(pad.axes[0] || 0, pad.axes[1] || 0, PAD.dead);
  for (const d of DIRS) if (stick[d]) down[d] = true;
  if (stickRun(pad.axes[0] || 0, pad.axes[1] || 0, PAD.run)) down.run = true;   // 180k: a full push runs
  return down;
}

// v129: the second controller is the second farmer (systems/partner.js): A joins, the stick walks, A uses and LB and RB step
// through their hotbar. v141: a dialog they open is theirs to work (the stick, A and B); yours and the menu stay yours, and
// each of you keeps playing while the other is in one. data/gamepad.js PAD2_LABELS names their buttons, index.html lists them.
let asked = false, goneAt = 0;
function partner(pad, box, now) {
  const down = pad ? read(pad) : {}, press = (k) => down[k] && !was2[k];
  if (asked && !G.P2 && pad && mayJoin() && !menuOpen()) { asked = false; notify(PARTNER.now); }   // 443: they pressed A before there was a farm to join
  if (box) {   // v141: their own dialog: their stick moves between its buttons, A presses (as them), B closes it
    asThem(() => {   // 444: as them, so they have their own place in it (ui/dom.js focused)
      for (const d of DIRS) if (press(d)) navigate(box, d);
      if (press('use')) pressFocused(box);
      if (press('back') && !closeSheet(box.parentElement)) closeModal();
      if (press('prev') || press('next')) stepTab(box, press('next') ? 1 : -1);   // v400
    });
    partnerKeys({}); goneAt = 0; was2 = down; return;
  }
  if (press('use')) { if (G.P2) partnerUse(); else if (mayJoin() && !menuOpen()) join(); else asked = true; }
  if (G.P2) {
    if (press('back')) { goneAt = now + PAD.leave * 1000; asThem(() => notify(PARTNER.holding, 'leave')); }   // 443: a tap only says so
    if (press('bag')) special('p2');   // v231: X, their weapon special
    if (press('craft') && !G.paused && !G.cut && !G.bed.p2 && !G.P2.fishing) asThem(() => runAction('bag'));   // 446: Y, their Bag
    if (press('prev')) partnerSlot(-1);
    if (press('next')) partnerSlot(1);
    if (press('seeds')) asThem(() => selectSlot(switchSlot()));   // 442: LT, as yours
  }
  if (!down.back) goneAt = 0;
  else if (goneAt && now >= goneAt) { goneAt = 0; leave(); }
  partnerKeys({ up: !!down.up, down: !!down.down, left: !!down.left, right: !!down.right, run: !!down.run });   // 454: a full push runs, as yours
  if (G.P2) G.P2.useHeld = !!down.use;   // v134: held A lifts their catch bar
  was2 = down;
}

function frame(now) {
  const pads = [...navigator.getGamepads()].filter(Boolean), pad = pads[0];
  if (!pad) { running = false; return; }
  requestAnimationFrame(frame);
  const box = panel(), down = read(pad);
  partner(pads[1], panel('p2'), now);
  if (Object.keys(down).length) { setPad(true); markPad(true); }
  const pressed = Object.fromEntries(Object.keys(down).filter((k) => !was[k]).map((k) => [k, true]));
  if (arcadePad(down, pressed)) { was = down; return; }   // 137h: a cabinet game takes the pad while it runs (ui/arcade.js)

  holdB(down, pressed, box, now);

  for (const d of DIRS) {
    if (box) {   // menus: a step on press, then repeats while held
      if (down[d] && !was[d]) { since[d] = now + PAD.delay * 1000; navigate(box, d); }
      else if (down[d] && now >= since[d]) { since[d] = now + PAD.every * 1000; navigate(box, d); }
    } else if (!!down[d] !== !!held[d]) { G.keys[d] = !!down[d]; held[d] = !!down[d]; }   // walking: only on a change, so the keyboard still works
  }
  if (box) for (const d of DIRS) if (held[d]) { held[d] = false; G.keys[d] = false; }
  const run = !box && !!down.run;   // 180k: held like walking, only on a change, so Shift still works
  if (run !== !!held.run) { G.keys.run = run; held.run = run; }
  if (!!down.use !== !!was.use) G.useHeld = !box && !!down.use;   // held A lifts the fishing bar; only on a change, like walking
  for (const name of Object.keys(down)) if (!was[name] && !DIRS.includes(name) && name !== 'run') press(name, box);
  was = down;
}

addEventListener('gamepadconnected', (e) => {
  const second = [...navigator.getGamepads()].filter(Boolean).length > 1;
  notify(second ? 'A second controller is connected: press A on it to play as a second farmer.'
    : `Controller connected: ${e.gamepad.id.split('(')[0].trim() || 'gamepad'}. The menu lists its buttons.`);
  changed();
  if (!running) { running = true; requestAnimationFrame(frame); }
});
addEventListener('gamepaddisconnected', () => {
  // With fewer than two pads left the second farmer leaves (whichever pad went, the one left is the first player's).
  if (G.P2 && [...navigator.getGamepads()].filter(Boolean).length < 2) leave(); else notify('Controller disconnected.');
  G.keys = {}; G.useHeld = false; held = {}; was = {}; was2 = {};
});

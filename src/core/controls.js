// v119: key bindings. Defaults come from data/controls.js; changes are kept per browser like the sound
// settings (not in the save). Systems name keys in their messages with keyName(), so a rebound key
// shows everywhere. ui/controls.js draws the list in the menu.
import { emit } from './events.js';
import { G } from './game.js';
import { onTouch } from './touch.js';
import { CONTROLS, FIXED_KEYS, KEY_NAMES } from '../data/controls.js';
import { PAD_LABELS, PAD2_LABELS } from '../data/gamepad.js';

const KEY = 'hollowmere-controls';
const defaults = () => Object.fromEntries(CONTROLS.map((c) => [c.id, [...c.keys]]));
let bound = defaults();
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
  for (const id in saved) if (bound[id] && Array.isArray(saved[id]) && saved[id][0]) bound[id] = saved[id].slice(0, 2);
  // v300: an action added since (the item slots) gives up a default key the player already chose for something else
  const chosen = new Set(Object.keys(saved).filter((id) => bound[id]).flatMap((id) => bound[id]));
  for (const id in bound) if (!(id in saved)) bound[id] = bound[id].filter((k) => !chosen.has(k));
} catch (e) { /* storage unavailable */ }

function store() {
  try { localStorage.setItem(KEY, JSON.stringify(bound)); } catch (e) { /* storage unavailable */ }
  emit('controls:changed');
}

export const keysOf = (id) => bound[id];
export const actionOf = (code) => Object.keys(bound).find((id) => bound[id].includes(code)) || null;
export const nameOfKey = (code) => (!code ? '' : KEY_NAMES[code] || code.replace(/^(Key|Digit|Numpad)/, (p) => (p === 'Numpad' ? 'Num ' : '')));   // v300: '' for an action left with no key
export const keyName = (id) => nameOfKey(bound[id][0]);

// 207: for who plays by touch a message names what to tap, never a key that is not there.
const TAPS = { use: 'Use', bag: 'Bag', craft: 'Craft', journal: 'Journal', friends: 'Friends', special: 'Special', whistle: 'Whistle', seeds: 'the seeds again' };
export { onTouch };
// 438: and for who plays by controller it names the controller's button. Whether that is now is kept here and nowhere
// else: ui/gamepad.js says so at each of its presses, and that it is over at a key, a click or a tap. Words that name a
// key come from the functions below, so they are right for whoever reads them.
let pad = false;
// 442: farmer two always plays by controller, and it has its own few buttons: what they are told while they act names
// those, and for anything only you can do, what you would press.
const theirs = () => G.partnerActing;
export const onPad = () => pad || theirs();
export function setPad(on) { if (on === pad) return; pad = on; emit('pad:changed', on); }
// What to press for an action, as this player plays ('' where they have nothing for it). 'menu' and 'back' (close, stop)
// are Esc on a keyboard. A controller reaches a hotbar slot by stepping to it.
const ESC = ['menu', 'back'];
const padName = (id) => (/^slot\d+$/.test(id) ? `${PAD_LABELS.prev} or ${PAD_LABELS.next}` : (theirs() ? PAD2_LABELS[id] || (pad && PAD_LABELS[id]) : PAD_LABELS[id]) || '');
export const keyLabel = (id, onAPad = onPad()) => (onAPad && (!theirs() || padName(id)) ? padName(id) : ESC.includes(id) ? 'Esc' : keyName(id));
const hint = (s) => (s ? ` (${s})` : '');
export const keyHint = (id, touch = onTouch(), onAPad = onPad()) => (onAPad ? hint(padName(id)) : touch ? '' : hint(keyLabel(id, false)));   // " (I)" after a button's name, or nothing
export const pressKey = (id, touch = onTouch(), onAPad = onPad()) => (onAPad && padName(id) ? `press ${padName(id)}` : touch && TAPS[id] ? `tap ${TAPS[id]}` : `press ${keyLabel(id, false)}`);
export const PressKey = (...a) => { const s = pressKey(...a); return s[0].toUpperCase() + s.slice(1); };

// Puts code in slot (0 or 1) of action id. A key another action used moves over, and that action takes
// this slot's old key in its place. Returns what to tell the player (why it cannot, or what moved), or null.
export function bind(id, slot, code) {
  if (FIXED_KEYS.includes(code)) return `${nameOfKey(code)} always opens the menu or the debug tools.`;
  const keys = bound[id], old = keys[slot] || null, other = actionOf(code);
  if (other === id) { keys.splice(keys.indexOf(code), 1); keys.splice(slot, 0, code); bound[id] = keys.slice(0, 2); store(); return null; }
  let moved = null;
  if (other) {
    const ok = bound[other], at = ok.indexOf(code), what = CONTROLS.find((c) => c.id === other).label.toLowerCase();
    if (!old && ok.length === 1) return `${nameOfKey(code)} is the only key for ${what}. Give that another key first.`;
    if (old) ok[at] = old; else ok.splice(at, 1);
    moved = `${nameOfKey(code)} was the key for ${what}, which now uses ${nameOfKey(ok[0])}.`;
  }
  keys[slot] = code;
  store();
  return moved;
}

// Removes an action's second key (the first always stays, so every action keeps a key).
export function unbindSecond(id) { bound[id] = bound[id].slice(0, 1); store(); }

export function resetControls() { bound = defaults(); store(); }

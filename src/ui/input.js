// Keyboard, touch pad, canvas taps and footer buttons.
import { G, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { toWorld } from '../render/views.js';
import { notify, emit } from '../core/events.js';
import { save } from '../core/state.js';
import { SEED_SLOT, SLOT_COUNT } from '../data/hotbar.js';
import { titleOpen } from './title.js';
import { act } from '../systems/interact.js';
import { moveChoice } from '../systems/cutscene.js';
import { playerTile, tileOf } from '../systems/world.js';
import { npcAt, personAt } from '../systems/npcs.js';
import { closeModal, dialogOf, dialogStays } from './modal.js';
import { closeSheet } from './padfields.js';
import { selectSlot } from '../systems/slots.js';
import { confirmReset } from './dialogs.js';
import { toggleDebug, debugAllowed } from './debugPanel.js';
import { typeCode, toggleCheat } from '../systems/cheats.js';
import { openMenu, closeMenu, menuOpen, menuBack } from './menu.js';
import { toggleAll } from './sound.js';
import { cycleHud } from './hudPrefs.js';
import { whistle } from '../systems/stable.js';
import { cancelSiting } from '../systems/sites.js';
import { turnFacing } from '../systems/house.js';
import { undo } from '../systems/undo.js';
import { special } from '../systems/specials.js';
import { actionOf } from '../core/controls.js';
import { thumbDirs } from '../core/pad.js';
import { $, $$ } from './dom.js';

const MOVES = ['up', 'down', 'left', 'right'];

// v119: what each bound action does on a key press (core/controls.js maps keys to actions). Once per
// press: holding the key does not repeat it. Walking and Use are handled apart, since they are held.
const PRESS = {
  seeds: () => selectSlot(SEED_SLOT),   // pick seeds, again to switch type
  bag: () => emit('ui:inventory'), craft: () => emit('ui:craft'), friends: () => emit('ui:social'),
  journal: () => emit('ui:journal'),   // v68: collections, notes, achievements, completion
  mute: () => toggleAll(), whistle: () => whistle(),
  hud: () => cycleHud(),   // v112: full, minimal or hidden HUD
  turn: () => turnFacing(),   // v99: turn the furniture you face
  undo: () => undo(),   // v99
  special: () => special(),   // v227: the weapon's special move
};
for (let i = 0; i < SLOT_COUNT; i++) PRESS[`slot${i + 1}`] = () => selectSlot(i);   // v300: and the item slots (slot10 to slot12)
// v126: an action by name, for the controller too (ui/gamepad.js).
export const runAction = (a) => PRESS[a]?.();

// What Esc does: close a dialog, then the menu, stop placing a building, else open the menu (also the pad's B).
export function escape() {
  if (G.credits) { emit('credits:close'); return; }   // 137g: the credits roll closes first
  if (G.cut) return;   // v240: Esc held skips a cutscene (below); a tap does nothing
  if (closeSheet(document.getElementById(dialogOf('you') ? 'modal' : 'menu'))) return;   // 437: a field's sheet first
  if (dialogStays('you')) return;
  if (dialogOf('you')) closeModal();   // v141: farmer two's dialog is theirs to close (B)
  else if (menuOpen()) { if (!menuBack()) closeMenu(); }   // v273: a menu page goes back to the tiles first
  else if (G.siting) cancelSiting();
  else openMenu();
}

// v141: a key whose focus sits in farmer two's dialog: yours to play with, not a press of their button.
let typed = '';   // v363: letters toward the cheat code (systems/cheats.js)
const theirs = (e) => !!document.getElementById('modal2')?.contains(e.target);

export function initInput(canvas) {
  for (const ev of ['keydown', 'keyup']) addEventListener(ev, (e) => { if (theirs(e) && ['Space', 'Enter'].includes(e.code)) e.preventDefault(); }, true);
  addEventListener('keydown', (e) => {
    if (G.cut && !G.paused) {   // v240: in a cutscene only Use (on, or held to skip) and Esc (held to skip) count
      if (e.code === 'Escape') G.skipHeld = true;
      else if (MOVES.includes(actionOf(e.code))) { e.preventDefault(); if (!e.repeat) moveChoice(['up', 'left'].includes(actionOf(e.code)) ? -1 : 1); }   // v245: pick in a choice (the pad goes through G.keys)
      else if (actionOf(e.code) === 'use') { e.preventDefault(); G.useHeld = true; if (!e.repeat) act(); }
      return;
    }
    if (e.code === 'Escape') { escape(); return; }
    if (dialogOf('you') || menuOpen() || titleOpen()) return;   // v271: the title screen's buttons take the keys   // v141: farmer two's dialog leaves your keys to you
    if (theirs(e) && e.target.matches('input, textarea')) return;   // 444: but letters typed in a field of theirs are only letters
    if (e.code === 'Backquote') { toggleDebug(); return; }
    if (debugAllowed && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {   // v363: the cheat code; its letters do nothing else
      const t = typeCode(typed, e.key);
      typed = t.buffer;
      if (t.done) { notify(toggleCheat()); return; }
      if (t.eat) { e.preventDefault(); return; }
    }
    if (e.ctrlKey || e.metaKey) {   // browser shortcuts stay the browser's, except Ctrl Z (undo)
      if (e.code === 'KeyZ') { e.preventDefault(); if (!e.repeat) undo(); }
      return;
    }
    const a = actionOf(e.code);
    if (!a) return;
    if (MOVES.includes(a)) { G.keys[a] = true; e.preventDefault(); return; }
    if (a === 'run') { G.keys.run = true; return; }   // 180h: held
    if (a === 'use') {
      if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter') && !theirs(e)) return;
      e.preventDefault(); G.useHeld = true; if (!e.repeat) act(); return;   // v41: held Use lifts the catch bar
    }
    if (a === 'undo') e.preventDefault();
    if (!e.repeat) runAction(a);
  });
  addEventListener('keyup', (e) => {
    if (e.code === 'Escape') G.skipHeld = false;
    const a = actionOf(e.code);
    if (MOVES.includes(a) || a === 'run') G.keys[a] = false;
    if (a === 'use') G.useHeld = false;
  });
  addEventListener('blur', () => { G.keys = {}; G.useHeld = false; G.skipHeld = false; });

  // 207: the pad is one control, read from where the thumb is, so sliding from one arrow to the next turns you without
  // lifting (each arrow used to keep the touch that began on it), and the corners walk diagonally.
  const pad = $('.dpad'), arrows = $$('[data-dir]');
  let thumb = null;   // the pointer on the pad
  const steer = (dirs) => { for (const b of arrows) { const on = dirs.includes(b.dataset.dir); G.keys[b.dataset.dir] = on; b.classList.toggle('on', on); } };
  const read = (e) => { const r = pad.getBoundingClientRect(); steer(G.paused ? [] : thumbDirs(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2, r.width * 0.09)); };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (thumb !== null) return;
    thumb = e.pointerId; try { pad.setPointerCapture(thumb); } catch (err) { /* already up */ }
    read(e);
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === thumb) read(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => pad.addEventListener(ev, (e) => { if (e.pointerId === thumb) { thumb = null; steer([]); } }));
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  // v41: the Use button acts on press and, while held, lifts the catch bar.
  const use = $('#use');
  use.addEventListener('pointerdown', (e) => { e.preventDefault(); G.useHeld = true; act(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => use.addEventListener(ev, () => { G.useHeld = false; }));
  use.addEventListener('keydown', (e) => { if (e.code === 'Enter') act(); });
  use.addEventListener('contextmenu', (e) => e.preventDefault());
  const sp = $('#special');   // v227: shown while the weapon is in hand (ui/hotbar.js)
  sp?.addEventListener('pointerdown', (e) => { e.preventDefault(); special(); });
  sp?.addEventListener('contextmenu', (e) => e.preventDefault());
  const wh = $('#whistle');   // 208: on pointerdown, not click, so it works while the other thumb walks
  wh?.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!G.paused && !G.cut) whistle(); });
  wh?.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());   // v227: right click is the weapon special
  canvas.addEventListener('pointerdown', (e) => {
    if (G.paused) return;
    if (e.button === 2) { special(); return; }
    const rc = canvas.getBoundingClientRect();
    const at = toWorld((e.clientX - rc.left) / rc.width, (e.clientY - rc.top) / rc.height);   // v139: through your half's camera
    if (at.v.who !== 'you') return;   // the second farmer's half: theirs is the controller
    const who = npcAt(Math.floor(at.x / T), Math.floor(at.y / T)) || personAt(at.x, at.y), feet = who && tileOf(who.x, who.y);   // 183f: a tap on a head picks its person
    const tx = feet ? feet.tx : Math.floor(at.x / T), ty = feet ? feet.ty : Math.floor(at.y / T);
    const p = playerTile(), dx = tx - p.tx, dy = ty - p.ty;
    // v306: any of the eight tiles around you, or your own (systems/reach.js); you turn toward it unless it is underfoot
    if (Math.max(Math.abs(dx), Math.abs(dy)) <= 1) { if (dx || dy) me().dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); act({ tx, ty }); }
    else notify('Walk next to that tile, then tap it.');
  });

  $('#bagBtn').addEventListener('click', (e) => { emit('ui:inventory'); e.currentTarget.blur(); });
  $('#craftBtn').addEventListener('click', (e) => { emit('ui:craft'); e.currentTarget.blur(); });
  $('#undoBtn').addEventListener('click', () => { closeMenu(); undo(); });   // v99: for touch screens
  $('#reset').addEventListener('click', closeMenu);
  $('#reset').addEventListener('click', confirmReset);
  $('#debugToggle')?.addEventListener('click', toggleDebug);   // v237: not there on itch.io
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
}

// Tiny event bus. Systems talk to each other and to the UI only through events.
//
// Events used in the game (full table in docs/ARCHITECTURE.md):
//   state:changed        something the HUD shows changed
//   toast (msg, about)          show a short message
//   game:loaded          a save was loaded or a new game started
//   game:reset           the player started a new farm
//   map:changed (id)     player moved to another map
//   world:changed (ids?) map tiles changed, redraw the cached background (v298: of those map ids only, if given)
//   tiles:changed ({map, tiles})  v381: tiles of a map changed in place ([[x, y], ...]; its size and layout kept): only
//                        those are painted again (render/renderer.js); see retile()
//   day:closing (report) 142: the day as played, before day:end changes anything (systems/recap.js)
//   day:end (report)     before the date advances (growth, payouts, eggs)
//   season:changed ({from, to, report})
//   day:start (report)   after the date advances (spawns, resets, buildings)
//   menu:page (name)     a page of the pause menu opened (195)
//   day:report (report)  UI shows the morning summary
//   mine:floor ({floor, rng})  a mine floor was generated
//   mine:faint           health hit zero
//   touch:changed (on)   333: the player took up touch or a mouse, or the phone layout came or went (core/touch.js)
//   sfx (name)           play a sound effect (audio/sfx.js listens)
//   ui:sleep, ui:shop, ui:talk ({npc, text, extra, mood: 'happy' | 'glum' | null, 134b}), ui:inventory, ui:upgrades,
//   ui:coop, ui:mineEntrance, ui:message ({title, text}), ui:scene ({npc, at, scene, extra})
const handlers = {};

export function on(event, fn) {
  (handlers[event] ??= []).push(fn);
}

export function emit(event, data, more) {
  (handlers[event] || []).forEach((fn) => heard(fn, data, more));
  for (let i = 0; i < any.length; i++) heard(any[i], event, data);
}
// 198: one listener that throws must not stop the rest (196: a slip in one system left the night half done and the
// farm unsaved). The others hear the event first; then the error is thrown on its own, once a listener, so the
// console, the tests, the balance simulator and the play bot still see it.
const failed = new WeakSet();
function heard(fn, ...args) {
  try { fn(...args); }
  catch (e) {
    if (failed.has(fn)) return;
    failed.add(fn);
    queueMicrotask(() => { throw e; });
  }
}
// v400: fn(event, data) after every event (main.js redraws a paused world only when something happened).
const any = [];
export function onAny(fn) { any.push(fn); }

// v332: while changes are held (holdChanges), changed() only notes one is due; it is sent once when the hold ends.
// systems/partner.js holds them while farmer two's stats are swapped into G.S, so the HUD and everything else
// listening never reads the second farmer's values in your place.
let held = 0, due = false;
export const changed = () => { if (held) due = true; else emit('state:changed'); };
export function holdChanges(fn) {
  held++;
  try { return fn(); } finally {
    held--;
    if (!held && due) { due = false; emit('state:changed'); }
  }
}
// about: what the notice counts ('seeds'), when a newer one makes it untrue: one still waiting its turn gives way (ui/toast.js).
export const notify = (msg, about) => emit('toast', msg, about);
// v381: tiles of a map changed in place (a rock broken, a ladder opened): cheaper than world:changed, which draws the
// whole map again. Use world:changed when a map is rebuilt or changes shape.
export const retile = (map, tiles) => { if (tiles.length) emit('tiles:changed', { map, tiles }); };

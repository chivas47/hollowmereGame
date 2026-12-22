// v271 (roadmap 89b): the title screen, shown each time the game opens, over the living valley (render/title.js).
// Continue plays the farm you last played; New farm starts one in an empty slot (asking which farm to replace when
// all are in use) and opens the new game screen; Farms lists the slots; Settings and controls opens the menu with
// only what makes sense before a farm is loaded (body.titling hides the rest). Nuno's choices, November 2026.
// The screen itself (art, buttons) is ui/titleScreen.js, shown by src/boot.js before the game loads; this half
// runs the buttons once it has. main.js holds the game's start until begin() is called.
import { G } from '../core/game.js';
import { START, SLOTS } from '../core/constants.js';
import { save, slotInfo, useSlot, currentSlot, newState, keepReplaced } from '../core/state.js';
import { emit } from '../core/events.js';
import { openMenu, menuOpen } from './menu.js';
import { rollCredits } from './credits.js';
import { showTitle, showView, titleReady, closeTitle, titleOpen } from './titleScreen.js';
import { $ } from './dom.js';

export { titleOpen, closeTitle };

let onBegin = null;

function begin() {
  closeTitle();
  G.title = false;   // v318
  onBegin?.();
}

// A new farm in slot n: the slot's old farm, if any, is replaced at once (195: and kept as an earlier copy).
function newFarm(n) {
  useSlot(n);
  keepReplaced();
  G.S = newState(); G.S.time = START;
  begin();
  save({ night: true });
}

function act(what, n, mode) {
  emit('sfx', 'ui');
  if (what === 'continue') { G.S = useSlot(currentSlot()); begin(); }   // 199: read again: another tab may have played on since this title opened
  else if (what === 'new') {
    const empty = Array.from({ length: SLOTS }, (_, i) => i + 1).find((k) => !slotInfo(k));
    if (empty) newFarm(empty); else showView('replace');
  } else if (what === 'settings') openMenu();
  else if (what === 'credits') rollCredits(() => $('#titleButtons [data-title="credits"]')?.focus({ preventScroll: true }));
  else if (n && mode === 'replace') newFarm(n);
  else if (n) { if (slotInfo(n)) { G.S = useSlot(n); begin(); } else newFarm(n); }
}

// Opens the title screen (or takes over the one boot.js showed); then(...) is called once a farm is chosen
// (G.S set), to start the game on it.
export function openTitle(then) {
  onBegin = then;
  G.title = true;   // v318: the main menu music (systems/musicDirector.js)
  G.paused = true;
  showTitle();
  titleReady(act);
}

// Back from the menu (settings) to the title: put the focus on its buttons again.
new MutationObserver(() => { if (titleOpen() && !menuOpen()) { G.paused = true; $('#titleButtons button')?.focus({ preventScroll: true }); } })
  .observe($('#menu'), { attributes: true, attributeFilter: ['hidden'] });

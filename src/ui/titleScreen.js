// The title screen's light half: the living valley and the buttons, loaded by src/boot.js before the rest of the
// game so the title appears with its art at once. Every button can be tapped at once: Farms and Back only show what
// the slots hold, and one that needs the game is remembered until it is ready (titleReady, from ui/title.js), under
// "Waking the valley…". Another tap changes the choice. Imports only light modules (no game data, systems or other
// screens): keep it that way.
import { SLOTS, MOVED_KEY, RESUME_KEY } from '../core/constants.js';
import { dateParts } from '../core/time.js';
import { slotInfo, currentSlot } from '../core/slots.js';
import { drawTitleScene, titleLayout } from '../render/title.js';
import { fmtGold } from '../core/format.js';
import { $, esc } from './dom.js';

let raf = 0, t0 = 0, season = 'Spring', view = 'main', onAction = null;
// 199: said once, when this tab's farm was opened in another one (ui/otherTab.js).
let moved = false;
try { moved = !!sessionStorage.getItem(MOVED_KEY); sessionStorage.removeItem(MOVED_KEY); } catch (e) { /* storage unavailable */ }
// 202: the page reloaded itself into a newer version: Continue, without asking (ui/morningUpdate.js).
export let resumed = false;
try { resumed = !!sessionStorage.getItem(RESUME_KEY); sessionStorage.removeItem(RESUME_KEY); } catch (e) { /* storage unavailable */ }
let chosen = null;   // [what, slot, mode] tapped before the game was ready
export const titleOpen = () => !$('#title').hidden;

const describe = (s) => {
  const d = dateParts(s.day);
  return `${esc(s.farm ? `${s.farm} Farm` : 'A farm not yet named')}${s.name ? `, ${esc(s.name)}` : ''}: ${d.season} ${d.d}, Year ${d.year}, ${fmtGold(s.gold)}`;
};

function paint(now) {
  if (!titleOpen()) { raf = 0; return; }
  const cv = $('#titleArt'), box = $('#title'), L = titleLayout(box.clientWidth, box.clientHeight);   // 436: as many scene pixels as the window holds
  if (cv.width !== L.w || cv.height !== L.h) { Object.assign(cv, { width: L.w, height: L.h }); cv.style.width = `${L.w * L.zoom}px`; cv.style.height = `${L.h * L.zoom}px`; }
  drawTitleScene(cv.getContext('2d'), (now - t0) / 1000, season, L);
  raf = requestAnimationFrame(paint);
}

// The panel under the title: the main buttons, the farm list, or which farm a new one should replace.
export function showView(v = 'main') {
  view = v;
  const here = slotInfo(currentSlot()), box = $('#titleButtons');
  if (v === 'main') {
    box.innerHTML = `${moved ? '<p class="titlenote" role="status">Your farm was opened in another tab, so it closed here. Continue brings it back to this one.</p>' : ''}${here ? `<button class="primary" data-title="continue">Continue<small>${describe(here)}</small></button>` : ''}
      <button ${here ? '' : 'class="primary"'} data-title="new">New farm</button>
      <button data-title="farms">Farms</button>
      <button data-title="settings">Settings and controls</button>
      <button data-title="credits">Credits</button>`;   // 137g
  } else {
    const rows = Array.from({ length: SLOTS }, (_, i) => i + 1).map((n) => {
      const s = slotInfo(n);
      const label = v === 'replace' ? `Replace Farm ${n}` : s ? `Play Farm ${n}` : `Start Farm ${n}`;
      return `<button data-title-slot="${n}" data-mode="${v}">${label}<small>${s ? describe(s) : 'Empty'}</small></button>`;
    }).join('');
    box.innerHTML = `${v === 'replace' ? `<p class="titlenote">All ${SLOTS} farms are in use. Which one should the new farm replace? The old one is kept for a while: Menu, Saves, Earlier copies.</p>` : ''}${rows}<button data-title="back">Back</button>`;
  }
  box.querySelector('button')?.focus({ preventScroll: true });
}

// A newer version is on the device: offer it in the corner, so no button moves under a finger. Left alone, or found
// while playing, it is taken up the next morning (ui/morningUpdate.js) or the next time the game opens.
export const titleUpdate = () => { $('#titleUpdate').hidden = false; };
$('#titleUpdate').addEventListener('click', () => location.reload());

// The game is still loading: say so on the button tapped, where the eye is (a phone may not show the list's end).
function hold(button, choice) {
  chosen = choice;
  const box = $('#titleButtons');
  box.querySelector('.titleload')?.remove();
  button.insertAdjacentHTML('beforeend', '<small class="titleload" role="status">Waking the valley…</small>');
}

// Shows the title over the valley, in the season of the farm last played. Safe to call again while it is open.
export function showTitle() {
  const s = slotInfo(currentSlot());
  season = s ? dateParts(s.day).season : 'Spring';
  document.body.classList.add('titling');
  $('#title').hidden = false;
  if (raf) return;   // already up: rebuilding the buttons would lose a tap in progress
  showView(view);
  t0 = t0 || performance.now();
  raf = requestAnimationFrame(paint);
  const go = resumed && $('#titleButtons [data-title="continue"]');
  if (go) hold(go, ['continue']);
}

// The game is ready: act(what, slot, mode) runs the buttons that need it, starting with one already tapped.
export function titleReady(act) {
  onAction = act;
  document.documentElement.dataset.ready = '1';   // index.html's start-up fallback stands down
  if (!titleOpen() || !chosen) return;
  const choice = chosen;
  chosen = null;
  showView(view);
  act(...choice);
}

export function closeTitle() {
  $('#title').hidden = true;
  document.body.classList.remove('titling');
  view = 'main'; chosen = null;
}

$('#titleButtons').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const what = b.dataset.title;
  if (what === 'farms' || what === 'back') { chosen = null; onAction?.('sfx'); showView(what === 'farms' ? 'farms' : 'main'); return; }
  const choice = [what, +b.dataset.titleSlot, b.dataset.mode];
  if (onAction) onAction(...choice); else hold(b, choice);
});

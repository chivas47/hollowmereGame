// The title screen's light half: the living valley and the buttons, loaded by src/boot.js before the rest of the
// game so the title appears with its art at once. Until the game is ready (titleReady, from ui/title.js) the buttons
// that need it wait, dimmed, under "Waking the valley…"; Farms and Back only show what the slots hold, so they work
// at once. Imports only light modules (no game data, systems or other screens): keep it that way.
import { SLOTS } from '../core/constants.js';
import { dateParts } from '../core/time.js';
import { slotInfo, currentSlot } from '../core/slots.js';
import { drawTitleScene } from '../render/title.js';
import { fmtGold } from '../core/format.js';
import { $, esc } from './dom.js';

let raf = 0, t0 = 0, season = 'Spring', view = 'main', onAction = null;
export const titleOpen = () => !$('#title').hidden;

const describe = (s) => {
  const d = dateParts(s.day);
  return `${esc(s.farm ? `${s.farm} Farm` : 'A farm not yet named')}${s.name ? `, ${esc(s.name)}` : ''}: ${d.season} ${d.d}, Year ${d.year}, ${fmtGold(s.gold)}`;
};

function paint(now) {
  if (!titleOpen()) { raf = 0; return; }
  drawTitleScene($('#titleArt').getContext('2d'), (now - t0) / 1000, season);
  raf = requestAnimationFrame(paint);
}

// The panel under the title: the main buttons, the farm list, or which farm a new one should replace.
export function showView(v = 'main') {
  view = v;
  const here = slotInfo(currentSlot()), box = $('#titleButtons');
  const wait = onAction ? '' : ' disabled';
  if (v === 'main') {
    box.innerHTML = `${here ? `<button class="primary" data-title="continue"${wait}>Continue<small>${describe(here)}</small></button>` : ''}
      <button ${here ? '' : 'class="primary"'} data-title="new"${wait}>New farm</button>
      <button data-title="farms">Farms</button>
      <button data-title="settings"${wait}>Settings and controls</button>
      <button data-title="credits"${wait}>Credits</button>`;   // 137g
  } else {
    const rows = Array.from({ length: SLOTS }, (_, i) => i + 1).map((n) => {
      const s = slotInfo(n);
      const label = v === 'replace' ? `Replace Farm ${n}` : s ? `Play Farm ${n}` : `Start Farm ${n}`;
      return `<button data-title-slot="${n}" data-mode="${v}"${wait}>${label}<small>${s ? describe(s) : 'Empty'}</small></button>`;
    }).join('');
    box.innerHTML = `${v === 'replace' ? `<p class="titlenote">All ${SLOTS} farms are in use. Which one should the new farm replace? It cannot be undone.</p>` : ''}${rows}<button data-title="back">Back</button>`;
  }
  if (!onAction) box.insertAdjacentHTML('beforeend', '<p class="titlenote titleload" role="status">Waking the valley…</p>');
  box.setAttribute('aria-busy', String(!onAction));
  box.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}

// Shows the title over the valley, in the season of the farm last played. Safe to call again while it is open.
export function showTitle() {
  const s = slotInfo(currentSlot());
  season = s ? dateParts(s.day).season : 'Spring';
  document.body.classList.add('titling');
  $('#title').hidden = false;
  showView(view);
  t0 = t0 || performance.now();
  if (!raf) raf = requestAnimationFrame(paint);
}

// The game is ready: the buttons come alive, and act(what, slot, mode) runs the ones that need the game.
export function titleReady(act) {
  onAction = act;
  document.documentElement.dataset.ready = '1';   // index.html's start-up fallback stands down
  if (titleOpen()) showView(view);
}

export function closeTitle() {
  $('#title').hidden = true;
  document.body.classList.remove('titling');
  view = 'main';
}

$('#titleButtons').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const what = b.dataset.title;
  if (what === 'farms' || what === 'back') { onAction?.('sfx'); showView(what === 'farms' ? 'farms' : 'main'); return; }
  onAction?.(what, +b.dataset.titleSlot, b.dataset.mode);
});

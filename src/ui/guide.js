// v308 (roadmap 100): the guided first day's line at the top of the field (systems/guide.js): a few words, then the
// key to press as this player plays (keyboard, controller or touch), and a pulse on the hotbar slot to pick.
import { G } from '../core/game.js';
import { addUpdater } from '../core/registry.js';
import { keyLabel, onPad, onTouch } from '../core/controls.js';
import { HOTBAR, toolWord } from '../data/hotbar.js';
import { PAD_LABELS } from '../data/gamepad.js';
import { skipGuide } from '../systems/guide.js';
import { bossFight } from '../systems/bossFights.js';
import { hunting } from '../systems/festivals.js';
import { hud } from './hudPrefs.js';
import { HOLD } from './holdMark.js';
import { $, esc } from './dom.js';

const kbd = (k) => `<kbd>${esc(k)}</kbd>`;

// 439: on a longer phone held sideways the tools stand in a column beside the field (styles.css).
const toolsBeside = () => { const b = $('#bar'); return b.offsetHeight > b.offsetWidth; };
// How to do it with what this player plays on.
function how(g) {
  if (g.slot) {
    const i = HOTBAR.indexOf(g.slot);
    if (onPad()) return `${kbd(PAD_LABELS.prev)} ${kbd(PAD_LABELS.next)}`;
    if (onTouch()) return toolsBeside() ? 'tap it on the right' : 'tap it below';   // 434: the line has just named it, and its slot pulses
    return `press ${kbd(keyLabel(`slot${i + 1}`))}`;
  }
  if (g.key) return onPad() ? kbd(keyLabel(g.key)) : onTouch() ? 'tap the seeds again' : `press ${kbd(keyLabel(g.key))}`;   // v310: switch seeds
  if (g.use) return onTouch() && !onPad() ? 'tap Use' : kbd(keyLabel('use'));
  return '';
}

let shown = null, pulsed = null;
addUpdater(() => {
  const el = $('#guide'), g = hud.mode === 'hidden' || bossFight() || hunting() ? null : G.guide;   // 263: a guardian's fight has the top of the field; 457: so has the egg hunt's count
  const html = g ? `<b>${esc(g.say)}</b>${how(g) ? ` <span>${how(g)}</span>` : ''}${g.count ? ` <i>${esc(g.count)}</i>` : ''}<button type="button" data-skipguide aria-label="Skip the guide">${G.tip ? '' : HOLD()}Skip</button>` : '';
  if (html !== shown) { shown = html; el.innerHTML = html; el.hidden = !g; }
  const slot = g?.slot ? $(`#slot${HOTBAR.indexOf(g.slot)}`) : null;
  if (slot !== pulsed) { pulsed?.classList.remove('guided'); slot?.classList.add('guided'); pulsed = slot; }
});
$('#guide').addEventListener('click', (e) => { if (e.target.closest('[data-skipguide]')) { e.target.blur(); skipGuide(); } });

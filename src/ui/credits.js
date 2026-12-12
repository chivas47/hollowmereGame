// 137g: the credits roll (data/credits.js). It scrolls up over a dark screen with the credits track (the music
// director's credits layer, systems/musicDirector.js), and ends on its own; Escape, Enter, Space, a click or a
// controller button closes it early. Opened from the title screen and after Bram's reckoning (ui/reckoning.js).
import { G, me } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { CREDITS } from '../data/credits.js';
import { NPCS } from '../data/npcs.js';
import { updateMusic } from '../systems/musicDirector.js';
import { esc } from './dom.js';

let el = null, shown = 0, timer = 0, then = null, wasPaused = false;
export const creditsOpen = () => !!el;

// The roll's lines, as HTML. Pure: tests read it.
export function creditsHtml(S = me()) {
  const part = (s) => `<h3>${esc(s.head)}</h3>${(s.cast ? NPCS.map((n) => n.name) : s.lines).map((l) => `<p>${esc(l)}</p>`).join('')}`;
  const p = S?.profile, farm = p?.name && p?.farm ? `<p class="creditsfarm">${esc(CREDITS.farm.replace('{farmer}', p.name).replace('{farm}', p.farm))}</p>` : '';
  return `<h2>${esc(CREDITS.title)}</h2>${CREDITS.sections.map(part).join('')}${farm}<p class="creditsend">${esc(CREDITS.end)}</p>`;
}

export function rollCredits(done = null) {
  if (el) return;
  then = done; wasPaused = G.paused; G.paused = true; G.credits = true;
  el = document.createElement('div');
  el.id = 'credits'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Credits');
  el.innerHTML = `<div class="creditsroll" style="animation-duration:${CREDITS.secs}s">${creditsHtml()}</div><button class="creditsskip" type="button">Close</button>`;
  document.body.append(el);
  el.querySelector('.creditsroll').addEventListener('animationend', closeCredits);
  el.addEventListener('click', () => closeCredits());
  shown = performance.now();
  el.querySelector('.creditsskip').focus({ preventScroll: true });
  updateMusic('credits', true);
}

export function closeCredits() {
  if (!el || performance.now() - shown < CREDITS.hold * 1000) return;
  el.remove(); el = null; G.credits = false; G.paused = wasPaused;
  clearTimeout(timer);
  updateMusic('credits over', true);
  const f = then; then = null; f?.();
}

addEventListener('keydown', (e) => {
  if (!el || !['Escape', 'Enter', ' '].includes(e.key)) return;
  e.preventDefault(); e.stopPropagation();
  closeCredits();
}, true);
on('credits:close', closeCredits);   // B on a controller (ui/input.js escape); A presses its Close button (ui/gamepad.js)
on('credits:roll', (done) => rollCredits(typeof done === 'function' ? done : null));

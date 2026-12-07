// Roadmap 138c: the menu's Shadows button (Farms page): Gentle, Full, Off in turn, for the farm that is open
// (systems/shadows.js). It counts at once.
import { on } from '../core/events.js';
import { SHADOWS } from '../data/sanity.js';
import { shadowSetting, setShadows } from '../systems/shadows.js';
import { $ } from './dom.js';

const KEYS = Object.keys(SHADOWS.settings);

function show() {
  const s = SHADOWS.settings[shadowSetting()];
  $('#shadowsBtn').textContent = `Shadows: ${s.name}`;
  $('#shadowsNote').textContent = s.desc;
}

$('#shadowsBtn').addEventListener('click', (e) => {
  setShadows(KEYS[(KEYS.indexOf(shadowSetting()) + 1) % KEYS.length]);
  e.currentTarget.blur();
});
for (const ev of ['shadows:changed', 'game:loaded']) on(ev, show);
show();

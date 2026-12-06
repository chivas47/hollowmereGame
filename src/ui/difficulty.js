// The menu's Difficulty button (Farms page): Easy, Normal, Hard in turn, for the farm that is open. Takes effect at
// once (systems/difficulty.js).
import { on } from '../core/events.js';
import { DIFFICULTIES } from '../data/difficulty.js';
import { difficulty, setDifficulty } from '../systems/difficulty.js';
import { $ } from './dom.js';

const KEYS = Object.keys(DIFFICULTIES);

function show() {
  const d = DIFFICULTIES[difficulty()];
  $('#difficultyBtn').textContent = `Difficulty: ${d.name}`;
  $('#difficultyNote').textContent = d.desc;
}

$('#difficultyBtn').addEventListener('click', (e) => {
  setDifficulty(KEYS[(KEYS.indexOf(difficulty()) + 1) % KEYS.length]);
  e.currentTarget.blur();
});
for (const ev of ['difficulty:changed', 'game:loaded']) on(ev, show);
show();

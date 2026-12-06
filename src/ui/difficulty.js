// The menu's Difficulty button (Farms page): Easy, Normal, Hard in turn, for the farm that is open. The choice counts
// from the next mine floor or area (systems/difficulty.js); until then the note says so.
import { on } from '../core/events.js';
import { DIFFICULTIES } from '../data/difficulty.js';
import { difficulty, activeDifficulty, pending, setDifficulty } from '../systems/difficulty.js';
import { $ } from './dom.js';

const KEYS = Object.keys(DIFFICULTIES);

function show() {
  const d = DIFFICULTIES[difficulty()];
  $('#difficultyBtn').textContent = `Difficulty: ${d.name}`;
  $('#difficultyNote').textContent = pending()
    ? `${d.desc} From the next mine floor or area; ${DIFFICULTIES[activeDifficulty()].name} until then.`
    : d.desc;
}

$('#difficultyBtn').addEventListener('click', (e) => {
  setDifficulty(KEYS[(KEYS.indexOf(difficulty()) + 1) % KEYS.length]);
  e.currentTarget.blur();
});
for (const ev of ['difficulty:changed', 'game:loaded']) on(ev, show);
show();

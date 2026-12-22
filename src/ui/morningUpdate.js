// 202: a newer version waiting on the device (ui/offline.js) is taken up in the morning, once the report and
// whatever else the morning opens (Bram's reckoning, a scene) are closed: the night has just saved the farm, so the
// page reloads and goes straight on. Before, it waited for the game to be closed and opened again, which on a phone
// can be days.
import { G } from '../core/game.js';
import { on, notify } from '../core/events.js';
import { save } from '../core/state.js';
import { saveKey, currentSlot, setSlot, playedElsewhere } from '../core/slots.js';
import { RESUME_KEY, START } from '../core/constants.js';
import { updateWaiting } from './offline.js';
import { resumed } from './titleScreen.js';

const SETTLE = 400;   // ms between two looks at whether the morning is quiet
const EARLY = 30;     // game minutes after waking: later than this it waits for the next morning, never mid-work

// Not over a dialog or a scene, nor with a second farmer in, who would have to join again.
const quiet = () => !G.paused && !G.cut && !G.P2 && !G.title && !G.credits;

function takeUp() {
  save();
  try {   // only with the farm safely stored: a full or blocked storage keeps the version in play
    if (JSON.parse(localStorage.getItem(saveKey(currentSlot())))?.day !== G.S.day) return;
    setSlot(currentSlot());   // another tab may have chosen another farm since
    sessionStorage.setItem(RESUME_KEY, '1');
  } catch (e) { return; }
  location.reload();
}
let timer = 0;
on('day:report', () => {
  clearInterval(timer);
  if (!updateWaiting()) return;
  timer = setInterval(() => {
    const early = G.S.time >= START && G.S.time < START + EARLY;
    if (early && !quiet()) return;
    clearInterval(timer);
    if (early && !playedElsewhere()) takeUp();
  }, SETTLE);
});

let told = !resumed;
on('game:loaded', () => { if (!told) { told = true; notify('The game was updated to the newest version.'); } });

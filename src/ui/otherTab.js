// 199: a farm open in two tabs (or two windows). The one opened last plays it; the other goes back to the title, where
// Continue picks up the farm as the first left it. Before, whichever tab saved last won, and could undo days of play.
import { on } from '../core/events.js';
import { claimFarm, playedElsewhere } from '../core/slots.js';
import { MOVED_KEY } from '../core/constants.js';

let leaving = false;
function leave() {
  if (leaving) return;
  leaving = true;
  try { sessionStorage.setItem(MOVED_KEY, '1'); } catch (e) { /* no note, then */ }
  location.reload();
}
const check = () => { if (playedElsewhere()) leave(); };

on('game:loaded', () => claimFarm());
on('farm:elsewhere', leave);
addEventListener('storage', check);
document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });   // a phone may have slept through the event

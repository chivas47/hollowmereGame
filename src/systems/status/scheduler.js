// v396 (roadmap 126): one updater moves every status in the game forward: the player's, and each creature's that has
// any. No status runs an update loop or timer of its own. It is a world updater, so statuses wait during a
// cutscene, as the creatures do. A creature's set is let go once it is empty, or once the creature is gone
// (addLifeCheck: each kind of owner says when one of its own is gone; monsters.js for creatures).
import { G } from '../../core/game.js';
import { on } from '../../core/events.js';
import { addWorldUpdater } from '../../core/registry.js';
import { playerSet, liveSets } from './statusSet.js';

const LIFE = [];
export function addLifeCheck(test, isAlive) { LIFE.push({ test, isAlive }); }
const alive = (o) => { for (const l of LIFE) if (l.test(o)) return l.isAlive(o); return true; };

export function tick(dt) {
  const now = G.S.time;
  playerSet().advance(dt, now);
  for (const s of liveSets()) {
    if (!alive(s.owner)) { liveSets().delete(s); continue; }
    s.advance(dt, now);
    if (!s.size) liveSets().delete(s);
  }
}
addWorldUpdater(tick);

// Statuses that last until bed end as the day does (food, drink, the blessing, the ward).
on('day:start', () => playerSet().clear((def) => def.endsAtDay, 'day'));
// A creature that is not on the floor any more takes its statuses with it.
on('map:changed', () => { for (const s of [...liveSets()]) if (!alive(s.owner)) liveSets().delete(s); });

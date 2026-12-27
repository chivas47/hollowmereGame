// Roadmap 294: the fight with a named foe that is under way on a map, whichever system runs it. The HUD (its panel, bar and
// card: ui/bossCard.js), the music (systems/musicDirector.js), the guide and the tips ask here, so a new kind of boss
// fight gets all of them by registering, and none of them knows who runs what. Registered by systems/lairs.js (the
// guardians) and systems/sunstair.js (the Sunless King).
import { mapNow } from '../core/game.js';

const runs = [];
// fn(map) returns the fight on that map, or null: { m: the creature, stage (1 up), marks: the shares of its health where
// each next stage begins, open: whether it can be struck to the full now (else it is on its guard), hint: the HUD's line, without its name, unseen: it has not come in yet (319: its music waits) }. Whoever runs it says changed() when one of them does.
export function addBossFight(fn) { runs.push(fn); }
export function bossFight(map = mapNow()) {
  for (const fn of runs) { const f = fn(map); if (f) return f; }
  return null;
}

// Food and drink buffs and the day's luck (v35), read by the systems they change. Kept apart from systems/cooking.js
// so low-level modules (skills, player, health) can import it without a cycle.
// v396 (roadmap 126): the buffs are statuses now (systems/status: food, drink, blessing, ward, savage), and every
// number here comes from the one modifier calculator, value(). These functions stay as the names the rest of the
// game reads; the Tailwind Treatise registers here as a modifier source, as any permanent bonus would.
import { G } from '../core/game.js';
import { value, addModifierSource } from './status/index.js';

addModifierSource((owner, attr, push) => { if (owner === 'player' && attr === 'moveSpeed' && G.S.read?.includes('pw_tailwind')) push('mulPct', 0.05); });   // v40

// A flat bonus in levels (skills, defense, max energy, talk) from everything active.
export const buff = (key) => value(key, 'player', 0);
export const luck = () => value('luck', 'player', G.S.luck || 0);
export const speedMult = () => value('moveSpeed');
export const attackMult = () => value('attackMult');

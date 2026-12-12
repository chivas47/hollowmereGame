// v397 (roadmap 127): creatures' debuffs. When a creature's blow lands on you (health.js 'player:hurt' with its
// source), its affliction (data/debuffs.js AFFLICTIONS) may take hold: on a share of hits for ordinary creatures,
// every hit for a boss, only a charge's hit where it says so. It also keeps the player's limits in step with their
// statuses: max energy (Soul drained), the health cap (Ancient curse), and the 'moving' condition (Thorned).
// Who reads the debuffs' attributes: moveSpeed player.js; attackSpeed, missChance monsters.js; noAttack, immobile
// interact.js, specials.js, player.js; energyCost world.js useEnergy; healReceived cooking.js and health.js;
// maxHpMult here and health.js; vision mine.js; damageTaken, heavyDamageTaken status/combat.js.
import { G, me } from '../core/game.js';
import { on, changed } from '../core/events.js';
import { AFFLICTIONS } from '../data/debuffs.js';
import { apply, value, defineCondition } from './status/index.js';
import { recalcStats } from './upgrades.js';

export const afflictionOf = (kind) => AFFLICTIONS[kind] || null;
export const blowType = (kind) => AFFLICTIONS[kind]?.type || 'physical';

on('player:hurt', ({ who, source, heavy }) => {
  if (who !== 'you' || !source?.kind) return;   // farmer two shares your buffs but not (yet) a status set of their own
  const a = AFFLICTIONS[source.kind];
  if (!a || (a.charge && !heavy) || Math.random() >= a.chance) return;
  apply('player', a.status, { source: source.kind });
});

// The health cap: max health x maxHpMult (1 unless cursed).
export const hpCap = () => Math.max(1, Math.round(me().maxHp * value('maxHpMult')));
function limits({ owner }) {
  if (owner !== 'player' || !me()) return;
  recalcStats();   // max energy follows the statuses (systems/upgrades.js reads buff('maxEnergy'))
  const cap = hpCap();
  if (me().hp > cap) me().hp = cap;
  changed();
}
for (const e of ['status:applied', 'status:removed', 'status:stacked']) on(e, limits);

defineCondition('moving', (owner) => owner === 'player' && !!G.moving);

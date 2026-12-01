// v396 (roadmap 126): every hit goes through resolveHit, so resistances, immunities and the statuses that react to
// damage (shields, reflection, lifesteal) work for any attacker and any target without the systems that deal damage
// knowing about them. A hit: { amount, type (data/damage.js), target, source (an owner or null), crit, reflected }.
// Order, always the same: the target's resistance to the type (1 or more: immune), then each of the target's
// statuses in the order applied (onHitTaken: a shield absorbs, a reflection takes its share), then the attacker's
// (onHitDealt: lifesteal). Damage reflected back is a hit of its own marked reflected: it is never reflected again,
// so two reflecting creatures cannot bounce a hit forever.
import { DAMAGE_TYPES } from '../../data/damage.js';
import { value } from './modifiers.js';
import { peekSet } from './statusSet.js';

const SINKS = [];
// Who takes damage that does not come from their own combat code (damage over time, reflection): test(owner) picks
// the sink, apply(owner, hit) takes the hit's amount from it. health.js registers the player, monsters.js creatures.
export function addDamageSink(test, apply) { SINKS.push({ test, apply }); }
const RESOURCES = [];
// A resource an effect may restore or drain (health, energy): get(owner), add(owner, n) for the owners test accepts.
export function addResource(name, test, get, add) { RESOURCES.push({ name, test, get, add }); }
export function resource(name, owner) { return RESOURCES.find((r) => r.name === name && r.test(owner)) || null; }

// v397: heavy, a charge's blow (heavyDamageTaken); every hit is scaled by the target's damageTaken (a death mark).
export function resolveHit({ amount, type = 'physical', target, source = null, crit = false, reflected = false, heavy = false }) {
  if (!DAMAGE_TYPES[type]) throw new Error(`unknown damage type ${type}`);
  const hit = { amount: Math.max(0, amount), type, target, source, crit, reflected, heavy, immune: false, absorbed: 0, reflect: 0 };
  const r = value(`resist_${type}`, target);
  if (r >= 1) { hit.immune = true; hit.amount = 0; return hit; }
  hit.amount *= (1 - r) * Math.max(0, value('damageTaken', target)) * (heavy ? Math.max(0, value('heavyDamageTaken', target)) : 1);   // r below 0: a weakness
  peekSet(target)?.forEachBehavior((ctx) => { if (ctx.b.onHitTaken && hit.amount > 0) ctx.b.onHitTaken(ctx, hit); });
  if (source && hit.amount > 0) peekSet(source)?.forEachBehavior((ctx) => { if (ctx.b.onHitDealt) ctx.b.onHitDealt(ctx, hit); });
  if (hit.reflect > 0 && source && !reflected) dealDamage(source, hit.reflect, { type, source: target, reflected: true });
  return hit;
}

// Damage from outside an owner's own combat code: resolved, then taken through its sink. Returns the hit.
export function dealDamage(target, amount, opts = {}) {
  const hit = resolveHit({ ...opts, amount, target });
  if (hit.amount > 0) SINKS.find((s) => s.test(target))?.apply(target, hit);
  return hit;
}

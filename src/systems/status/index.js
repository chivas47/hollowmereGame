// v396 (roadmap 126): the status effect system's public face. Systems import from here only.
//   apply(owner, id, opts), remove(owner, id, reason), has(owner, id), statuses(owner), flag(owner, name),
//   value(attr, owner, base), dealDamage(target, amount, opts), resolveHit(hit),
//   and the extension points: defineStatus, defineBehavior, definePolicy, addModifierSource, addDamageSink,
//   addResource, addLifeCheck. docs/STATUS.md explains the parts and how to add to them.
import './policies.js';
import './behaviors.js';
import './scheduler.js';
import { setOf, peekSet } from './statusSet.js';

export { defineStatus, defineBehavior, definePolicy, defineCondition, statusDef, statusIds } from './registry.js';
export { value, compute, addModifierSource, OPS } from './modifiers.js';
export { resolveHit, dealDamage, addDamageSink, addResource } from './combat.js';
export { addLifeCheck, tick } from './scheduler.js';
export { loadRecords } from './persist.js';
export { MAX_REACTION_DEPTH, setOf } from './statusSet.js';

export const apply = (owner, id, opts) => setOf(owner).apply(id, opts);
export const remove = (owner, id, reason) => peekSet(owner)?.remove(id, reason) || 0;
export const has = (owner, id) => !!peekSet(owner)?.has(id);
export const statuses = (owner) => peekSet(owner)?.list || [];
export const flag = (owner, name) => !!peekSet(owner)?.flag(name);

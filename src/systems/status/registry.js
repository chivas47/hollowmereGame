// v396 (roadmap 126): the three tables the status system is built from, each open for additions without touching
// the core: status definitions (data, frozen deep on registration), behaviors (what a status does) and stacking
// policies (what applying it again does). Every lookup is by string key, so saves and data never hold functions.
import { STATUSES } from '../../data/statuses.js';
import { DEBUFFS } from '../../data/debuffs.js';
import { CATEGORIES } from '../../data/damage.js';

const DEFS = new Map(), BEHAVIORS = new Map(), POLICIES = new Map();

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) deepFreeze(v); }
  return o;
}

// A definition, checked and frozen. Behaviors and policies are checked when first used (they may register later).
export function defineStatus(id, def) {
  if (DEFS.has(id)) throw new Error(`status ${id} is already defined`);
  if (!Array.isArray(def.behaviors)) throw new Error(`status ${id}: behaviors must be a list`);
  if (def.category && !CATEGORIES.includes(def.category)) throw new Error(`status ${id}: unknown category ${def.category}`);
  const d = deepFreeze({ kind: 'buff', category: 'physical', tags: [], stack: { policy: 'refresh' }, blocks: [], reactions: [], save: true, ...def, id });
  DEFS.set(id, d);
  return d;
}
export const statusDef = (id) => DEFS.get(id) || null;
export const statusIds = () => [...DEFS.keys()];

// A behavior: { mods?(ctx) -> [[attr, op, value]], flags?(ctx) -> {}, onApply?(ctx), onRemove?(ctx), every?(cfg) -> s,
// onTick?(ctx), onHitTaken?(ctx, hit), onHitDealt?(ctx, hit), init?(cfg, rec) -> data }. ctx: { set, rec, def, cfg }.
export function defineBehavior(type, b) {
  if (BEHAVIORS.has(type)) throw new Error(`behavior ${type} is already defined`);
  BEHAVIORS.set(type, Object.freeze({ ...b }));
}
export function behavior(type) {
  const b = BEHAVIORS.get(type);
  if (!b) throw new Error(`unknown status behavior ${type}`);
  return b;
}

// A stacking policy: (current record, incoming record, def) -> 'add' | 'replace' | 'ignored' | any word naming what it
// did to the current record in place ('refreshed', 'stacked', 'extended'), which becomes the event sent.
export function definePolicy(name, fn) {
  if (POLICIES.has(name)) throw new Error(`stacking policy ${name} is already defined`);
  POLICIES.set(name, fn);
}
// A condition a periodic behavior may wait on (cfg.when): fn(owner) -> true while it holds ('moving').
const CONDITIONS = new Map();
export function defineCondition(name, fn) { CONDITIONS.set(name, fn); }
export function condition(name) {
  const c = CONDITIONS.get(name);
  if (!c) throw new Error(`unknown status condition ${name}`);
  return c;
}

export function policy(name) {
  const p = POLICIES.get(name);
  if (!p) throw new Error(`unknown stacking policy ${name}`);
  return p;
}

for (const [id, def] of Object.entries({ ...STATUSES, ...DEBUFFS })) defineStatus(id, def);   // v397: the creatures' debuffs

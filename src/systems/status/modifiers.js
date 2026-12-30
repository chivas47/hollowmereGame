// v396 (roadmap 126): the one place an attribute's value is worked out. Modifiers come from active statuses (their
// behaviors' mods) and from sources other systems register (a book read, a ring worn), and combine in a fixed order:
//   (base + every flat) * (1 + every addPct) * each (1 + mulPct), unless an override applies (the highest priority,
//   the last pushed on a tie). Sources are read first, then statuses in the order they were applied, so the same
//   state always gives the same number. No allocation per call: one accumulator is reused.
import { ATTRIBUTES } from '../../data/attributes.js';

export const OPS = Object.freeze(['flat', 'addPct', 'mulPct', 'override']);

class Accumulator {
  reset() { this.flat = 0; this.add = 0; this.mul = 1; this.over = null; this.pri = -Infinity; return this; }
  push(op, v, priority = 0) {
    if (op === 'flat') this.flat += v;
    else if (op === 'addPct') this.add += v;
    else if (op === 'mulPct') this.mul *= 1 + v;
    else if (op === 'override') { if (priority >= this.pri) { this.over = v; this.pri = priority; } }
    else throw new Error(`unknown modifier op ${op}`);
  }
  result(base) { return this.over !== null ? this.over : (base + this.flat) * (1 + this.add) * this.mul; }
}
const acc = new Accumulator();

// The calculation alone, for a list of [op, value, priority?] (tests, tooltips that preview a change).
export function compute(base, mods) {
  const a = new Accumulator().reset();
  for (const [op, v, p] of mods) a.push(op, v, p);
  return a.result(base);
}

const SOURCES = [];
// fn(owner, attr, push(op, value, priority?)): add modifiers that do not come from a status. Read every call.
export function addModifierSource(fn) { SOURCES.push(fn); }

// 371: the statuses' own part, from statusSet.js (which imports this file): fn(owner) -> its set, or null.
let setOn = () => null;
export const statusesFrom = (fn) => { setOn = fn; };

const push = (op, v, p) => acc.push(op, v, p);
// An attribute's value for an owner ('player' or a creature). base: what it is before modifiers (default the
// attribute's own base, data/attributes.js); systems with a live base (today's luck) pass theirs.
export function value(attr, owner = 'player', base = ATTRIBUTES[attr]?.base ?? 0) {
  if (!ATTRIBUTES[attr]) throw new Error(`unknown attribute ${attr}`);
  acc.reset();
  for (let i = 0; i < SOURCES.length; i++) SOURCES[i](owner, attr, push);
  setOn(owner)?.collect(attr, push);
  return acc.result(base);
}

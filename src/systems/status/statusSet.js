// v396 (roadmap 126): the statuses on one owner, and the rules for applying and removing them. An owner is
// 'player' (its records live in the save, G.S.status.player, so saving needs no extra step) or a creature object
// (its records live with it and go when it does). A record is plain data:
//   { id, seq, stacks, left (seconds or null), until (game minute or null), params, src, ticks, data }
// Definitions are never changed at run time; everything that changes is on the record.
// Events (core/events.js), for the HUD, sound, effects and anything else that shows a status:
//   status:applied, status:refreshed / stacked / extended (the policy's word), status:removed { reason },
//   status:resisted, status:reacted, status:loop (a reaction chain cut short). Payload { owner, id, rec, ... }.
// A behavior's onApply and onRefresh get ctx.chain, to pass on to any status it applies (the loop guard).
import { G, asSecond } from '../../core/game.js';
import { emit } from '../../core/events.js';
import { statusDef, behavior, policy } from './registry.js';
import { value, statusesFrom } from './modifiers.js';
import { levelMod } from '../../data/statuses.js';

export const MAX_REACTION_DEPTH = 3;
let nextSeq = 1;
export const seenSeq = (n) => { if (n >= nextSeq) nextSeq = n + 1; };

const modsCache = new WeakMap();   // record -> { params, stacks, mods }: rebuilt when its settings or stacks change

// 454: the farm's food, drink, blessings and gear help both farmers, but what a creature's blow put on you is yours alone:
// while farmer two acts, your debuffs do not count (they take none of their own, systems/afflictions.js).
const spared = (owner, def) => def.kind === 'debuff' && owner === 'player' && asSecond();

export class StatusSet {
  constructor(owner, list) { this.owner = owner; this.source = list; this.version = 0; }
  get list() { return typeof this.source === 'function' ? this.source() : this.source; }
  get size() { return this.list.length; }
  get(id) { return this.list.find((r) => r.id === id) || null; }
  has(id) { return this.list.some((r) => r.id === id); }
  count(id) { return this.list.reduce((n, r) => n + (r.id === id ? 1 : 0), 0); }

  // Each behavior of each record, in order: fn(ctx) with ctx { set, rec, def, cfg, b }. Stops when fn returns true.
  // A snapshot, so a behavior may remove its own record (a shield breaking) without skipping the next one.
  forEachBehavior(fn) {
    const list = this.list.slice();
    for (let i = 0; i < list.length; i++) {
      const rec = list[i], def = statusDef(rec.id);
      if (i > 0 && !this.list.includes(rec)) continue;
      for (let j = 0; j < def.behaviors.length; j++) {
        const cfg = def.behaviors[j];
        if (fn({ set: this, rec, def, cfg, b: behavior(cfg.type), index: j }) === true) return;
      }
    }
  }

  // The modifiers of every record for one attribute (modifiers.js value()).
  collect(attr, push) {
    const list = this.list, now = G.S.time;
    for (let i = 0; i < list.length; i++) {
      if (list[i].until !== null && now >= list[i].until) continue;   // past its time: over, even before the scheduler sees it
      if (spared(this.owner, statusDef(list[i].id))) continue;
      const mods = this.modsOf(list[i]);
      for (let k = 0; k < mods.length; k++) if (mods[k][0] === attr) push(mods[k][1], mods[k][2], mods[k][3]);
    }
  }
  modsOf(rec) {
    const c = modsCache.get(rec);
    if (c && c.params === rec.params && c.stacks === rec.stacks) return c.mods;
    const def = statusDef(rec.id), mods = [];
    for (const cfg of def.behaviors) { const b = behavior(cfg.type); if (b.mods) mods.push(...b.mods({ set: this, rec, def, cfg, b })); }
    modsCache.set(rec, { params: rec.params, stacks: rec.stacks, mods });
    return mods;
  }

  // Whether any active status sets a control flag (immobile, rooted, silenced, ...).
  flag(name) {   // read every frame for each creature: plain loops, no closures
    const list = this.list;
    for (let i = 0; i < list.length; i++) {
      const def = statusDef(list[i].id);
      if (spared(this.owner, def)) continue;
      for (let j = 0; j < def.behaviors.length; j++) if (def.behaviors[j].flags?.[name]) return true;
    }
    return false;
  }

  // Applies a status. opts: { stacks, duration (seconds), until (game minute, for clock 'game'), params, source }.
  // Returns the record now holding it, or null if it was resisted, blocked or ignored.
  apply(id, opts = {}, chain = []) {
    const def = statusDef(id);
    if (!def) throw new Error(`unknown status ${id}`);
    if (chain.length >= MAX_REACTION_DEPTH || chain.includes(id)) { emit('status:loop', { owner: this.owner, id, chain }); return null; }
    if (this.blocked(def)) { emit('status:resisted', { owner: this.owner, id, why: 'blocked' }); return null; }
    let scale = 1;
    if (def.kind === 'debuff') {
      const r = value(`statusResist_${def.category}`, this.owner);
      if (r >= 1) { emit('status:resisted', { owner: this.owner, id, why: 'immune' }); return null; }
      scale = 1 - Math.max(0, r);
    }
    const reacted = this.react(def, opts, chain);
    if (reacted !== undefined) return reacted;

    const inc = this.record(def, opts, scale), cur = def.stack.policy === 'independent' ? null : this.get(id);
    const did = cur ? policy(def.stack.policy)(cur, inc, def) : 'add';
    if (did === 'ignored') return null;
    if (did !== 'add' && did !== 'replace') {
      this.changed();
      emit(`status:${did}`, { owner: this.owner, id, rec: cur });
      this.forEachBehavior((ctx) => { if (ctx.rec === cur && ctx.b.onRefresh) ctx.b.onRefresh({ ...ctx, chain: [...chain, id] }); });   // v397: a stack reaching its threshold
      return cur;
    }
    if (did === 'replace') this.remove(cur, 'replaced');
    if (def.group) for (const r of [...this.list]) if (r.id !== id && statusDef(r.id).group === def.group) this.remove(r, 'replaced');
    if (def.stack.policy === 'independent') {
      const max = def.stack.max ?? Infinity;
      while (this.count(id) >= max) this.remove(this.get(id), 'replaced');
    }
    this.list.push(inc);
    this.changed();
    this.forEachBehavior((ctx) => { if (ctx.rec === inc && ctx.b.onApply) ctx.b.onApply({ ...ctx, chain: [...chain, id] }); });
    emit('status:applied', { owner: this.owner, id, rec: inc });
    return inc;
  }

  record(def, opts, scale) {
    const clock = def.clock === 'game';
    if (clock && !Number.isFinite(opts.until)) throw new Error(`status ${def.id} runs on the game clock: give it until`);
    const secs = opts.duration ?? def.duration ?? null;
    const rec = {
      id: def.id, seq: nextSeq++, stacks: Math.max(1, opts.stacks ?? 1),
      left: clock || secs === null || secs === Infinity ? null : secs * scale, until: clock ? opts.until : null,
      params: opts.params ? Object.freeze({ ...opts.params }) : null, src: opts.source ?? null,
      ticks: def.behaviors.map((cfg) => { const b = behavior(cfg.type); return b.every ? b.every(cfg) : null; }), data: {},
    };
    def.behaviors.forEach((cfg) => { const b = behavior(cfg.type); if (b.init) Object.assign(rec.data, b.init(cfg, rec)); });
    return rec;
  }

  blocked(def) {
    if (!def.tags.length) return false;
    return this.list.some((r) => statusDef(r.id).blocks.some((t) => def.tags.includes(t)));
  }

  // A reaction: the incoming status meets one already active that either names as a partner. It makes another
  // status instead (consuming the partner if the reaction says so). Returns undefined when nothing reacts.
  react(def, opts, chain) {
    for (const r of this.list) {
      const other = statusDef(r.id);
      const rule = def.reactions.find((x) => x.with === r.id) || other.reactions.find((x) => x.with === def.id);
      if (!rule) continue;
      if (rule.consume !== false) this.remove(r, 'reacted');
      emit('status:reacted', { owner: this.owner, id: def.id, with: r.id, makes: rule.makes });
      return this.apply(rule.makes, { source: opts.source, params: rule.params }, [...chain, def.id]);
    }
    return undefined;
  }

  // Removes a record (or every record of an id). reason: 'expired', 'cleansed', 'replaced', 'reacted', 'depleted',
  // 'day', 'gone'. Returns how many went.
  remove(target, reason = 'cleansed') {
    const list = this.list, recs = typeof target === 'string' ? list.filter((r) => r.id === target) : [target];
    let n = 0;
    for (const rec of recs) {
      const i = list.indexOf(rec);
      if (i < 0) continue;
      list.splice(i, 1); n++;
      const def = statusDef(rec.id);
      def.behaviors.forEach((cfg, index) => { const b = behavior(cfg.type); if (b.onRemove) b.onRemove({ set: this, rec, def, cfg, b, index }); });
      emit('status:removed', { owner: this.owner, id: rec.id, rec, reason });
    }
    if (n) this.changed();
    return n;
  }
  clear(test = () => true, reason = 'cleansed') {
    let n = 0;
    for (const r of [...this.list]) if (test(statusDef(r.id), r)) n += this.remove(r, reason);
    return n;
  }
  changed() { this.version++; }

  // Time passes: seconds of play for timed statuses and periodic behaviors; the game clock for clock 'game' ones.
  advance(dt, now) {
    if (!this.list.length) return;
    const list = this.list, recs = list.slice();   // a tick may remove records (damage over time ends a creature)
    let gone = null;
    for (let i = 0; i < recs.length; i++) {
      const rec = recs[i], def = statusDef(rec.id);
      if (!list.includes(rec)) continue;
      for (let j = 0; j < rec.ticks.length; j++) {
        if (rec.ticks[j] === null) continue;
        rec.ticks[j] -= dt;
        const cfg = def.behaviors[j], b = behavior(cfg.type);
        while (rec.ticks[j] <= 0 && list.includes(rec)) { rec.ticks[j] += b.every(cfg); b.onTick({ set: this, rec, def, cfg, b, index: j }); }
      }
      if (rec.left !== null && (rec.left -= dt) <= 0) (gone ||= []).push(rec);
      else if (rec.until !== null && now >= rec.until) (gone ||= []).push(rec);
    }
    if (gone) for (const rec of gone) this.remove(rec, 'expired');
  }
}

// ---- Owners ----
const creatures = new WeakMap(), live = new Set();
let player = null;
export function playerSet() {
  return (player ||= new StatusSet('player', () => ((G.S.status ||= { player: [] }).player ||= [])));
}
// The set of an owner, made on first use (setOf) or only if it exists (peekSet: reading never creates one).
export function setOf(owner) {
  if (owner === 'player') return playerSet();
  let s = creatures.get(owner);
  if (!s) { s = new StatusSet(owner, []); creatures.set(owner, s); }
  live.add(s);
  return s;
}
export const peekSet = (owner) => (owner === 'player' ? playerSet() : creatures.get(owner) || null);
statusesFrom(peekSet);
// The sets the scheduler visits: the player's, and each creature's that has anything on it.
export const liveSets = () => live;
export const forget = (owner) => { const s = creatures.get(owner); if (s) live.delete(s); };

// Bonus levels for food-style statuses ('modify' with fromLevels): params.levels as attribute modifiers.
export const levelsToMods = (levels, stacks = 1) => Object.entries(levels || {}).map(([k, n]) => levelMod(k, n * stacks));

// Roadmap 138a: sanity (data/sanity.js, docs/sketches/138-sanity.md). G.S.sanity = { v: 0 to 100, sleepless: a night
// went by without sleep, shown: the meter is on the HUD (after the nightfall scene) }. The clock (systems/clock.js)
// calls drainTick every 10 game minutes; at zero you collapse. One sleepless night, never two: after it, nothing but
// sleep raises sanity past 50 and the night drains twice as fast, so the second night always ends before dawn.
import { G, me } from '../core/game.js';
import { emit, changed } from '../core/events.js';
import { on } from '../core/events.js';
import { MAPS } from '../data/maps.js';
import { SANITY, STAGES, LIT_BASES, LAMP_MAPS } from '../data/sanity.js';
import { sleep } from './days.js';
import { playCutscene, queued, seen } from './cutscene.js';
import { asFarmer } from './partner.js';   // 138e: farmer two's own sanity

const M = () => me().sanity;

export const stageOf = (v = M().v) => STAGES.find((s) => v >= s.from) || STAGES.at(-1);

export function lit(S = me()) {
  const base = MAPS[S.map]?.base;
  return LIT_BASES.includes(base) || (!!S.projects?.lamps && LAMP_MAPS.includes(S.map));
}

// Sanity lost an hour, now.
export function drainRate(S = me()) {
  let r = 0;
  if (S.time >= SANITY.from) r += (lit(S) ? SANITY.light : SANITY.dark) * (S.sanity.sleepless ? SANITY.sleepless : 1);
  if (S.hp < S.maxHp * SANITY.hurtBelow) r += SANITY.hurt;
  return r;
}

// Every change goes through here. Gains stop at the sleepless cap (sleep sets sanity directly).
export function mind(n, why = '') {
  const s = M(), was = s.v;
  const top = s.sleepless && n > 0 ? Math.max(was, SANITY.sleeplessCap) : SANITY.max;
  s.v = Math.max(0, Math.min(top, was + n));
  if (s.v !== was) emit('sanity:changed', { from: was, to: s.v, why });
  return s.v - was;
}

// The first time you are up past 2 am: the Lamplighter explains, and the meter appears.
function nightfall() {
  if (seen('nightfall') || queued('nightfall')) return;
  playCutscene('nightfall', { then: () => { M().shown = true; emit('sanity:shown'); changed(); } });   // 138d: systems/restore.js teaches the broth
}

export function collapse() {
  if (queued('passout') || G.cut?.id === 'passout') return;
  if (!seen('passout') && playCutscene('passout', { then: () => sleep(true) })) return;
  sleep(true);
}

// Called by the clock for every `mins` game minutes that pass.
export function drainTick(mins = 10) {
  const S = me();
  if (S.time >= SANITY.from && !M().shown) nightfall();
  const r = drainRate(S);
  if (r) mind(-r * mins / 60, 'night');
  // 138e: farmer two has their own, drained where they are while they play. Either farmer at zero ends the night
  // for both (the bed waits for both; the old 2 am faint took you both home too).
  let theirs = false;
  if (G.P2) asFarmer('p2', () => { const q = drainRate(me()); if (q) mind(-q * mins / 60, 'night'); theirs = M().v <= 0; });
  if (M().v <= 0 || theirs) collapse();
}

// The night's end: in bed (sleep), collapsed (passedOut) or still up at dawn (awake). 138e: both farmers wake to it
// (farmer two's waits in G.S.partner.sanity while you play; they share the night).
export function wake(s, report = {}) {
  if (!s) return;
  if (report.awake) { s.sleepless = true; return; }
  s.sleepless = false;
  s.v = report.passedOut ? SANITY.collapse.sanity : report.late ? Math.max(s.v, SANITY.lateSleep) : SANITY.max;
}
on('day:start', (report) => { wake(G.S.sanity, report || {}); wake(G.S.partner?.sanity, report || {}); });

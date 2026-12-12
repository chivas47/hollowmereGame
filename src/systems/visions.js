// Roadmap 138b: what a falling mind shows (data/sanity.js VISIONS). Uneasy: the edges darken, whispers, a glimpse at the
// edge of sight. Shaken and worse: phantoms (forage that is not there, a figure in the field) and footsteps behind you.
// Nothing here is saved or touches the farm; all of it is gone on a new map, in a cutscene, or once you recover.
// 138g: each farmer has their own (seenBy), from their own sanity, drawn only in their own half of the split screen.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit } from '../core/events.js';
import { addUpdater, addLayer } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { FORAGE } from '../data/forage.js';
import { VISIONS } from '../data/sanity.js';
import { today } from '../core/time.js';
import { stageOf, drainRate } from './sanity.js';
import { blocked, mover } from './world.js';
import { visible, views } from '../render/views.js';
import { drawVignette, drawFade, drawFigure, drawPhantomForage } from '../render/visions.js';

const V = VISIONS;
const fresh = () => ({ phantoms: [], glimpse: null, whisperIn: null, phantomIn: null, glimpseIn: null, steps: [], wasMoving: false, t: 0, map: null });
export const seen = fresh();                       // yours
export const seenBy = { you: seen, p2: fresh() };  // 138g: and farmer two's

// 138g: who sees: { who, x, y, map, moving, sanity, S } for you and, while they play, farmer two. S is what lit() and
// drainRate() read (their map, their health, their sanity). Exported for systems/shadows.js.
export function farmers() {
  const S = G.S, out = [{ who: 'you', x: S.x, y: S.y, map: S.map, moving: !!G.moving, sanity: S.sanity, S }];
  const p = G.P2, P = S.partner;
  if (p && P?.sanity) out.push({ who: 'p2', x: p.x, y: p.y, map: p.map, moving: !!p.moving, sanity: P.sanity,
    S: { map: p.map, projects: S.projects, time: S.time, hp: P.hp, maxHp: P.maxHp, sanity: P.sanity } });
  return out;
}
export const farmer = (who = 'you') => farmers().find((f) => f.who === who) || farmers()[0];
// The half being drawn (render/views.js), else yours.
export const drawingFor = () => (G.drawing?.who === 'p2' && G.P2 ? 'p2' : 'you');

const roll = ([a, b]) => a + Math.random() * (b - a);
const ph0 = (st) => (V.phantoms.every[st] ? roll(V.phantoms.every[st]) : null);

export function stage(S = me()) { return S?.sanity ? stageOf(S.sanity.v).id : 'steady'; }
const active = (f = farmer()) => !!(G.S?.profile && f?.sanity && !G.cut);

export function clear(who = 'you') {
  const r = seenBy[who];
  r.phantoms.length = 0; r.glimpse = null; r.steps.length = 0;
}
const clearAll = () => { clear('you'); clear('p2'); };
on('map:changed', () => clear(mover()));   // 138g: only the farmer who moved
on('game:loaded', clearAll);
on('day:start', clearAll);

const eyeOf = (f) => ({ x: f.x, y: f.y - 6 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const outdoors = (map) => (MAPS[map]?.base || '-') === '-';

// The world rectangle a farmer sees: their half of the split screen (yours: the view being drawn, else your half).
function sight(who) {
  if (who === 'you') return visible();
  const v = views().find((o) => o.who === who) || views()[0];
  return { x: v.cam, y: v.camY, w: v.w, h: v.h };
}

// A free tile on screen between `from` and `to` tiles from the farmer, or null.
export function spotNear(from, to, f = farmer(), tries = 24) {
  const v = sight(f.who), p = eyeOf(f);
  for (let i = 0; i < tries; i++) {
    const a = Math.random() * Math.PI * 2, d = (from + Math.random() * (to - from)) * T;
    const tx = Math.floor((p.x + Math.cos(a) * d) / T), ty = Math.floor((p.y + Math.sin(a) * d) / T);
    const x = tx * T + T / 2, y = ty * T + T / 2;
    if (x < v.x + 8 || y < v.y + 12 || x > v.x + v.w - 8 || y > v.y + v.h - 4) continue;
    if (blocked(x, y + 6, undefined, f.map)) continue;
    return { tx, ty, x, y };
  }
  return null;
}

function pickKind(map = mapNow()) {
  const kinds = Object.entries(V.phantoms.kinds).filter(([, k]) => !k.outdoors || outdoors(map));
  let w = Math.random() * kinds.reduce((s, [, k]) => s + k.weight, 0);
  for (const [id, k] of kinds) if ((w -= k.weight) <= 0) return id;
  return kinds.at(-1)?.[0] || null;
}

const seasonForage = () => {
  const s = today().season, list = Object.keys(FORAGE).filter((k) => FORAGE[k].season === s);
  return list.length ? list : Object.keys(FORAGE);
};

export function spawnPhantom(kind, f = farmer()) {
  kind ??= pickKind(f.map);
  if (!kind) return null;
  const seen = seenBy[f.who], at = spotNear(V.phantoms.from, V.phantoms.to, f);
  if (!at) return null;
  const q = { kind, ...at, age: 0, fade: 0, gone: false, look: Math.random() };
  if (kind === 'forage') { const l = seasonForage(); q.type = l[Math.floor(Math.random() * l.length)]; }
  seen.phantoms.push(q);
  return q;
}

// One frame of visions, for each farmer. Exported for tests.
export function step(dt) {
  const list = me() ? farmers() : [];
  for (const f of list) stepFor(f, dt);
  if (!list.some((f) => f.who === 'p2')) clear('p2');
}

function stepFor(f, dt) {
  const seen = seenBy[f.who];
  seen.t += dt;
  if (seen.map !== f.map) { clear(f.who); seen.map = f.map; }   // a new map: a fresh start
  if (!active(f)) { clear(f.who); return; }
  const st = stage(f);
  if (st === 'steady') { clear(f.who); seen.whisperIn = seen.phantomIn = seen.glimpseIn = null; return; }
  const p = eyeOf(f);
  // a stage just begun: the first of each comes after a wait, not at once
  seen.whisperIn ??= roll(V.whisper.every[st]); seen.glimpseIn ??= roll(V.glimpse.every); seen.phantomIn ??= ph0(st);

  // whispers
  if ((seen.whisperIn -= dt) <= 0) {
    emit('sfx', { id: 'whisper', vol: V.whisper.vol[st] });
    seen.whisperIn = roll(V.whisper.every[st]);
  }

  // a glimpse at the edge of sight
  const g = seen.glimpse;
  if (g) {
    g.age += dt;
    if (!g.gone && (g.age > V.glimpse.lasts || dist(p, g) < V.glimpse.near)) g.gone = true;
    if (g.gone && (g.fade += dt) > V.glimpse.fade) seen.glimpse = null;
  } else if ((seen.glimpseIn -= dt) <= 0) {
    const at = spotNear(7, 11, f);
    if (at) seen.glimpse = { ...at, age: 0, fade: 0, gone: false, look: Math.random() };
    seen.glimpseIn = roll(V.glimpse.every);
  }

  // phantoms, Shaken and worse
  const ph = V.phantoms;
  for (const q of seen.phantoms) {
    q.age += dt;
    if (!q.gone && (q.age > ph.lasts || dist(p, q) < ph.kinds[q.kind].near)) { q.gone = true; if (q.age <= ph.lasts) emit('vision:vanished', q); }
    if (q.gone) q.fade += dt;
  }
  for (let i = seen.phantoms.length - 1; i >= 0; i--) if (seen.phantoms[i].fade > 0.5) seen.phantoms.splice(i, 1);
  if (ph.every[st]) {
    if (seen.phantoms.filter((q) => !q.gone).length > ph.most[st]) seen.phantoms.slice(ph.most[st]).forEach((q) => { q.gone = true; });
    seen.phantomIn ??= ph0(st);
    if ((seen.phantomIn -= dt) <= 0) {
      if (seen.phantoms.filter((q) => !q.gone).length < ph.most[st]) spawnPhantom(undefined, f);
      seen.phantomIn = roll(ph.every[st]);
    }
  } else { seen.phantoms.forEach((q) => { q.gone = true; }); seen.phantomIn = null; }

  // footsteps behind you when you stop
  const fs = V.footsteps;
  if (seen.wasMoving && !f.moving && ph.every[st] && Math.random() < fs.chance) {
    const n = Math.round(roll(fs.steps));
    for (let i = 0; i < n; i++) seen.steps.push(fs.after + i * fs.gap);
  }
  seen.wasMoving = f.moving;
  for (let i = seen.steps.length - 1; i >= 0; i--) {
    if (f.moving) { seen.steps.length = 0; break; }   // they stop when you move
    if ((seen.steps[i] -= dt) <= 0) { emit('sfx', { id: 'phantomStep', vol: 0.8 }); seen.steps.splice(i, 1); }
  }
}
addUpdater(step);

// 138g: each half draws only its own farmer's visions.
addLayer(55, (c) => {
  const who = drawingFor(), seen = seenBy[who];
  if (!active(farmer(who))) return;
  for (const f of seen.phantoms) {
    const a = Math.max(0, 1 - f.fade / 0.5);
    if (f.kind === 'forage') drawPhantomForage(c, f.tx * T, f.ty * T, f.type, a);
    else drawFigure(c, f.x, f.y + 6, a * 0.9, seen.t + f.look * 10);
  }
  const g = seen.glimpse;
  if (g) drawFigure(c, g.x, g.y + 6, Math.min(1, g.age * 2) * Math.max(0, 1 - g.fade / V.glimpse.fade) * 0.55, seen.t + g.look * 10);
});

addLayer(999, (c) => {
  const who = drawingFor(), meTile = farmer(who);
  if (!active(meTile)) return;
  const f = fadeOf(meTile.sanity.v);
  if (f > 0.005) drawFade(c, visible(), f);
  const a = vignetteAlpha(stage(meTile), drainRate(meTile.S) > 0, seenBy[who].t);
  if (a > 0.005) drawVignette(c, visible(), a, V.vignette.colour);
});

// How much colour has gone out of the world (0 to V.fade.most), from sanity 0 to 100.
export const fadeOf = (v) => V.fade.most * (1 - Math.max(0, Math.min(100, v)) / 100);

// How dark the edges are: the stage's darkness, breathing, plus a heartbeat pulse while sanity is falling.
export function vignetteAlpha(st, draining, t) {
  const k = V.vignette[st] || 0, breathe = 1 + Math.sin(t * Math.PI * 2 / V.vignette.period) * V.vignette.breathe;
  const pulse = draining ? V.draining.pulse * (0.5 - 0.5 * Math.cos(t * Math.PI * 2 / V.draining.period)) : 0;
  return Math.min(0.8, k * breathe + pulse);
}

// Roadmap 138b: what a falling mind shows (data/sanity.js VISIONS). Uneasy: the edges darken, whispers, a glimpse at the
// edge of sight. Shaken and worse: phantoms (forage that is not there, a figure in the field) and footsteps behind you.
// Nothing here is saved or touches the farm; all of it is gone on a new map, in a cutscene, or once you recover.
import { G } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit } from '../core/events.js';
import { addUpdater, addLayer } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { FORAGE } from '../data/forage.js';
import { VISIONS } from '../data/sanity.js';
import { today } from '../core/time.js';
import { stageOf, drainRate } from './sanity.js';
import { blocked } from './world.js';
import { visible } from '../render/views.js';
import { drawVignette, drawFade, drawFigure, drawPhantomForage } from '../render/visions.js';

const V = VISIONS;
export const seen = { phantoms: [], glimpse: null, whisperIn: null, phantomIn: null, glimpseIn: null, steps: [], wasMoving: false, t: 0 };
const roll = ([a, b]) => a + Math.random() * (b - a);
const ph0 = (st) => (V.phantoms.every[st] ? roll(V.phantoms.every[st]) : null);

export function stage(S = G.S) { return S?.sanity ? stageOf(S.sanity.v).id : 'steady'; }
const active = () => !!(G.S?.profile && G.S.sanity && !G.cut);

export function clear() {
  seen.phantoms.length = 0; seen.glimpse = null; seen.steps.length = 0;
}
on('map:changed', clear);
on('game:loaded', clear);
on('day:start', clear);

const me = () => ({ x: G.S.x, y: G.S.y - 6 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const outdoors = (S = G.S) => (MAPS[S.map]?.base || '-') === '-';

// A free tile on screen between `from` and `to` tiles from you, or null.
export function spotNear(from, to, tries = 24) {
  const v = visible(), p = me();
  for (let i = 0; i < tries; i++) {
    const a = Math.random() * Math.PI * 2, d = (from + Math.random() * (to - from)) * T;
    const tx = Math.floor((p.x + Math.cos(a) * d) / T), ty = Math.floor((p.y + Math.sin(a) * d) / T);
    const x = tx * T + T / 2, y = ty * T + T / 2;
    if (x < v.x + 8 || y < v.y + 12 || x > v.x + v.w - 8 || y > v.y + v.h - 4) continue;
    if (blocked(x, y + 6)) continue;
    return { tx, ty, x, y };
  }
  return null;
}

function pickKind() {
  const kinds = Object.entries(V.phantoms.kinds).filter(([, k]) => !k.outdoors || outdoors());
  let w = Math.random() * kinds.reduce((s, [, k]) => s + k.weight, 0);
  for (const [id, k] of kinds) if ((w -= k.weight) <= 0) return id;
  return kinds.at(-1)?.[0] || null;
}

const seasonForage = () => {
  const s = today().season, list = Object.keys(FORAGE).filter((k) => FORAGE[k].season === s);
  return list.length ? list : Object.keys(FORAGE);
};

export function spawnPhantom(kind = pickKind()) {
  if (!kind) return null;
  const at = spotNear(V.phantoms.from, V.phantoms.to);
  if (!at) return null;
  const f = { kind, ...at, age: 0, fade: 0, gone: false, look: Math.random() };
  if (kind === 'forage') { const l = seasonForage(); f.type = l[Math.floor(Math.random() * l.length)]; }
  seen.phantoms.push(f);
  return f;
}

// One frame of visions. Exported for tests.
export function step(dt) {
  seen.t += dt;
  if (!active()) { clear(); return; }
  const st = stage();
  if (st === 'steady') { clear(); seen.whisperIn = seen.phantomIn = seen.glimpseIn = null; return; }
  const p = me();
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
    const at = spotNear(7, 11);
    if (at) seen.glimpse = { ...at, age: 0, fade: 0, gone: false, look: Math.random() };
    seen.glimpseIn = roll(V.glimpse.every);
  }

  // phantoms, Shaken and worse
  const ph = V.phantoms;
  for (const f of seen.phantoms) {
    f.age += dt;
    if (!f.gone && (f.age > ph.lasts || dist(p, f) < ph.kinds[f.kind].near)) { f.gone = true; if (f.age <= ph.lasts) emit('vision:vanished', f); }
    if (f.gone) f.fade += dt;
  }
  for (let i = seen.phantoms.length - 1; i >= 0; i--) if (seen.phantoms[i].fade > 0.5) seen.phantoms.splice(i, 1);
  if (ph.every[st]) {
    if (seen.phantoms.filter((f) => !f.gone).length > ph.most[st]) seen.phantoms.slice(ph.most[st]).forEach((f) => { f.gone = true; });
    seen.phantomIn ??= ph0(st);
    if ((seen.phantomIn -= dt) <= 0) {
      if (seen.phantoms.filter((f) => !f.gone).length < ph.most[st]) spawnPhantom();
      seen.phantomIn = roll(ph.every[st]);
    }
  } else { seen.phantoms.forEach((f) => { f.gone = true; }); seen.phantomIn = null; }

  // footsteps behind you when you stop
  const fs = V.footsteps;
  if (seen.wasMoving && !G.moving && ph.every[st] && Math.random() < fs.chance) {
    const n = Math.round(roll(fs.steps));
    for (let i = 0; i < n; i++) seen.steps.push(fs.after + i * fs.gap);
  }
  seen.wasMoving = !!G.moving;
  for (let i = seen.steps.length - 1; i >= 0; i--) {
    if (G.moving) { seen.steps.length = 0; break; }   // they stop when you move
    if ((seen.steps[i] -= dt) <= 0) { emit('sfx', { id: 'phantomStep', vol: 0.8 }); seen.steps.splice(i, 1); }
  }
}
addUpdater(step);

addLayer(55, (c) => {
  if (!active()) return;
  for (const f of seen.phantoms) {
    const a = Math.max(0, 1 - f.fade / 0.5);
    if (f.kind === 'forage') drawPhantomForage(c, f.tx * T, f.ty * T, f.type, a);
    else drawFigure(c, f.x, f.y + 6, a * 0.9, seen.t + f.look * 10);
  }
  const g = seen.glimpse;
  if (g) drawFigure(c, g.x, g.y + 6, Math.min(1, g.age * 2) * Math.max(0, 1 - g.fade / V.glimpse.fade) * 0.55, seen.t + g.look * 10);
});

addLayer(999, (c) => {
  if (!active()) return;
  const f = fadeOf(G.S.sanity.v);
  if (f > 0.005) drawFade(c, visible(), f);
  const a = vignetteAlpha(stage(), drainRate(G.S) > 0, seen.t);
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

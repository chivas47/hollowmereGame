// Roadmap 138c: shadows (data/sanity.js SHADOWS, docs/sketches/138-sanity.md). Shaken: a watcher stares from the edge
// of sight. Breaking: creepers drift toward you, and under 8 sanity lungers wait and spring. They come only in the dark
// (not where sanity.js lit() is true) and fade when you recover or reach light. Striking one down gives back sanity;
// they drop nothing. Smoke: they pass through walls and are never saved. The Shadows setting (gentle, full, off) is
// G.S.shadows; the menu's Farms page changes it (ui/shadows.js).
import { G } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed } from '../core/events.js';
import { addWorldUpdater, addEntities } from '../core/registry.js';
import { SHADOWS } from '../data/sanity.js';
import { stageOf, lit, mind } from './sanity.js';
import { spotNear } from './visions.js';
import { hurtPlayer } from './health.js';
import { damageOf } from './monsters.js';
import { creatureDamage, creatureHit } from './difficulty.js';
import { burst } from './animation.js';
import { drawShadow } from '../render/shadows.js';

const K = SHADOWS.kinds;
export const shades = [];                 // the shadows on screen: { kind, x, y, hp, state, t, fade, gone, hurt, look }
const timer = { next: null, stage: null };
const RANK = { steady: 3, uneasy: 2, shaken: 1, breaking: 0 };
const roll = ([a, b]) => a + Math.random() * (b - a);

export const shadowSetting = (S = G.S) => (SHADOWS.settings[S?.shadows] ? S.shadows : SHADOWS.setting);
const set = () => SHADOWS.settings[shadowSetting()];
export const harm = (n) => n * set().harm;   // a hit's harm under the setting (gentle: half)

export function setShadows(k) {
  if (!SHADOWS.settings[k]) return;
  G.S.shadows = k;
  if (k === 'off') clearShadows();
  emit('shadows:changed', k); changed();
}

export function clearShadows() { shades.length = 0; timer.next = null; timer.stage = null; }
on('map:changed', clearShadows);
on('game:loaded', clearShadows);
on('day:start', clearShadows);

const stage = () => (G.S?.sanity ? stageOf(G.S.sanity.v).id : 'steady');
// A kind belongs while you are at its stage or worse (and, for the lunger, under its line).
const fits = (kind, st = stage()) => RANK[st] <= RANK[K[kind].stage] && !(K[kind].below && G.S.sanity.v >= K[kind].below);
export const allowed = () => !!(G.S?.profile && G.S.sanity && !G.cut && set().often > 0 && !lit());

// How long until the next one, at this stage and setting (gentle: Breaking ones half as often).
function wait(st) {
  const s = roll(SHADOWS.every[st]);
  return st === 'breaking' ? s / set().often : s;
}

function pick(st) {
  if (st === 'shaken') return 'watcher';
  return fits('lunger') && Math.random() < SHADOWS.lunger ? 'lunger' : 'creeper';
}

export function spawnShadow(kind = pick(stage())) {
  const at = spotNear(SHADOWS.from, SHADOWS.to);
  if (!at) return null;
  const d = K[kind];
  const s = { kind, x: at.x, y: at.y + 6, hp: d.hp || 0, state: kind === 'lunger' ? 'creep' : 'drift',
    t: 0, age: 0, fade: 0, gone: false, hurt: 0, look: Math.random(), dx: 0, dy: 0 };
  shades.push(s);
  emit('sfx', { id: 'whisper', vol: kind === 'watcher' ? 0.5 : 0.9 });
  return s;
}

const me = () => ({ x: G.S.x, y: G.S.y });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const fadeOut = (s) => { s.gone = true; };

// A shadow's touch: HP through the usual hit (armour, block, difficulty), and sanity if it landed.
function touch(s) {
  const d = K[s.kind], S = G.S, was = S.hp;
  hurtPlayer(harm(creatureDamage(d.dmg)), s.x, s.y - 4, { type: 'psychic' });
  if (S.hp < was && d.mind) mind(-harm(d.mind), 'shadow');
}

function move(s, dt) {
  const d = K[s.kind], p = me(), ox = p.x - s.x, oy = p.y - s.y, l = Math.hypot(ox, oy) || 1;
  s.t += dt;
  if (s.kind === 'watcher') return;
  if (s.state === 'drift' || s.state === 'creep') {
    s.x += (ox / l) * d.speed * dt; s.y += (oy / l) * d.speed * dt;
    if (s.kind === 'lunger' && l < d.range) { s.state = 'wait'; s.t = 0; s.until = roll(d.wait); }
  } else if (s.state === 'wait') {
    if (s.t > s.until) { s.state = 'tell'; s.t = 0; }
  } else if (s.state === 'tell') {
    if (s.t > d.tell) { s.state = 'lunge'; s.t = 0; s.dx = ox / l; s.dy = oy / l; emit('sfx', { id: 'whisper', vol: 1 }); }
  } else if (s.state === 'lunge') {
    s.x += s.dx * d.lunge * dt; s.y += s.dy * d.lunge * dt;
    if (s.t > d.lungeFor) { s.state = l < d.range ? 'wait' : 'creep'; s.t = 0; s.until = roll(d.wait); }
  }
  if (dist(p, s) < d.touch) touch(s);
}

// One frame. Exported for tests.
export function step(dt) {
  if (!G.S || G.paused) return;   // a dialog open: they wait with the world
  if (!allowed()) { shades.forEach(fadeOut); }
  const st = stage(), ok = allowed();
  if (timer.stage !== st) { timer.stage = st; timer.next = SHADOWS.every[st] && ok ? wait(st) : null; }
  for (const s of shades) {
    s.age += dt; if (s.hurt > 0) s.hurt -= dt;
    if (!s.gone && !fits(s.kind, st)) s.gone = true;
    if (!s.gone && s.kind === 'watcher' && (dist(me(), s) < K.watcher.near || s.age > K.watcher.lasts)) s.gone = true;
    if (s.gone) s.fade += dt;
    else move(s, dt);
  }
  for (let i = shades.length - 1; i >= 0; i--) if (shades[i].fade > SHADOWS.fade) shades.splice(i, 1);
  if (!ok || !SHADOWS.every[st]) { timer.next = null; return; }
  timer.next ??= wait(st);
  if ((timer.next -= dt) <= 0) {
    if (shades.filter((s) => !s.gone).length < SHADOWS.most[st]) spawnShadow(pick(st));
    timer.next = wait(st);
  }
}
addWorldUpdater(step);

// A swing that reaches a shadow: a watcher is gone at once; the others take the blow, and one struck down gives
// sanity back (you faced it).
export function struck({ map, x, y, reach }) {
  if (!G.S || map !== G.S.map) return 0;
  let n = 0;
  for (const s of shades) {
    if (s.gone || Math.hypot(s.x - x, s.y - 8 - y) > reach + 6) continue;
    n++;
    if (s.kind === 'watcher') { s.gone = true; continue; }
    s.hp -= creatureHit(damageOf()); s.hurt = 0.2;   // the difficulty setting: tougher on hard
    const ox = s.x - G.S.x, oy = s.y - G.S.y, l = Math.hypot(ox, oy) || 1;
    s.x += (ox / l) * 10; s.y += (oy / l) * 10;
    if (s.state === 'lunge' || s.state === 'tell') { s.state = 'wait'; s.t = 0; s.until = roll(K.lunger.wait); }
    if (s.hp <= 0) {
      s.gone = true;
      burst(s.x, s.y - 8, ['#1e1630', '#08060e', '#3a2c58'], 12, { speed: 40, up: 30, size: 2, life: 0.6, shrink: true });
      mind(SHADOWS.faced, 'faced');
      emit('sfx', 'slay'); emit('shadow:faced', s);
    } else emit('sfx', 'hit');
  }
  return n;
}
on('swing', struck);
on('special:blow', struck);   // 138d: the weapon specials (systems/specials.js)

addEntities(() => (G.S ? shades.map((s) => ({ y: s.y, draw: (c) => drawShadow(c, s, Math.max(0, 1 - s.fade / SHADOWS.fade)) })) : []));

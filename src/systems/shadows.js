// Roadmap 138c: shadows (data/sanity.js SHADOWS, docs/sketches/138-sanity.md). Shaken: a watcher stares from the edge
// of sight. Breaking: creepers drift toward you, and under 8 sanity lungers wait and spring. They come only in the dark
// (not where sanity.js lit() is true) and fade when you recover or reach light. Striking one down gives back sanity;
// they drop nothing. Smoke: they pass through walls and are never saved. The Shadows setting (gentle, full, off) is
// G.S.shadows; the menu's Farms page changes it (ui/shadows.js).
// 138g: each farmer has their own, from their own sanity (who: 'you' or 'p2'), seen and struck only by them and drawn
// only in their half of the split screen.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed } from '../core/events.js';
import { addWorldUpdater, addEntities } from '../core/registry.js';
import { SHADOWS } from '../data/sanity.js';
import { stageOf, lit, mind } from './sanity.js';
import { spotNear, farmers, farmer, drawingFor } from './visions.js';
import { hurtPlayer, hurtPartner } from './health.js';
import { asPartnerStats } from './partner.js';
import { mover } from './world.js';
import { damageOf } from './monsters.js';
import { creatureDamage, creatureHit } from './difficulty.js';
import { burst } from './animation.js';
import { drawShadow } from '../render/shadows.js';

const K = SHADOWS.kinds;
export const shades = [];                 // the shadows on screen: { who, map, kind, x, y, hp, state, t, fade, gone, hurt, look }
const timers = { you: { next: null, stage: null }, p2: { next: null, stage: null } };
const RANK = { steady: 3, uneasy: 2, shaken: 1, breaking: 0 };
const roll = ([a, b]) => a + Math.random() * (b - a);

export const shadowSetting = (S = me()) => (SHADOWS.settings[S?.shadows] ? S.shadows : SHADOWS.setting);
const set = () => SHADOWS.settings[shadowSetting()];
export const harm = (n) => n * set().harm;   // a hit's harm under the setting (gentle: half)

export function setShadows(k) {
  if (!SHADOWS.settings[k]) return;
  G.S.shadows = k;
  if (k === 'off') clearShadows();
  emit('shadows:changed', k); changed();
}

export function clearShadows(who) {
  for (const k of who ? [who] : ['you', 'p2']) Object.assign(timers[k], { next: null, stage: null });
  for (let i = shades.length - 1; i >= 0; i--) if (!who || shades[i].who === who) shades.splice(i, 1);
}
on('map:changed', () => clearShadows(mover()));   // 138g: only the farmer who moved
on('game:loaded', () => clearShadows());   // no argument: an event's data is not a farmer
on('day:start', () => clearShadows());

const stage = (f) => (f?.sanity ? stageOf(f.sanity.v).id : 'steady');
// A kind belongs while the farmer is at its stage or worse (and, for the lunger, under its line).
const fits = (kind, f, st = stage(f)) => RANK[st] <= RANK[K[kind].stage] && !(K[kind].below && f.sanity.v >= K[kind].below);
export const allowed = (f = farmer()) => !!(G.S?.profile && f?.sanity && !G.cut && set().often > 0 && !lit(f.S));

// How long until the next one, at this stage and setting (gentle: Breaking ones half as often).
function wait(st) {
  const s = roll(SHADOWS.every[st]);
  return st === 'breaking' ? s / set().often : s;
}

function pick(st, f) {
  if (st === 'shaken') return 'watcher';
  return fits('lunger', f) && Math.random() < SHADOWS.lunger ? 'lunger' : 'creeper';
}

export function spawnShadow(kind, who = 'you') {
  const f = farmer(who);
  kind ??= pick(stage(f), f);
  const at = spotNear(SHADOWS.from, SHADOWS.to, f);
  if (!at) return null;
  const d = K[kind];
  const s = { who: f.who, map: f.map, kind, x: at.x, y: at.y + 6, hp: d.hp || 0, state: kind === 'lunger' ? 'creep' : 'drift',
    t: 0, age: 0, fade: 0, gone: false, hurt: 0, look: Math.random(), dx: 0, dy: 0 };
  shades.push(s);
  emit('sfx', { id: 'whisper', vol: kind === 'watcher' ? 0.5 : 0.9 });
  return s;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const fadeOut = (s) => { s.gone = true; };

// A shadow's touch: HP through the usual hit (armour, block, difficulty), and sanity if it landed. 138g: farmer two's
// through their own hit and their own sanity.
function touch(s) {
  const d = K[s.kind], n = harm(creatureDamage(d.dmg));
  if (s.who === 'p2') {
    const P = G.S.partner, was = P.hp;
    hurtPartner(n, s.x, s.y - 4);
    if (P.hp < was && d.mind) asPartnerStats(() => mind(-harm(d.mind), 'shadow'));
    return;
  }
  const S = me(), was = S.hp;
  hurtPlayer(n, s.x, s.y - 4, { type: 'psychic' });
  if (S.hp < was && d.mind) mind(-harm(d.mind), 'shadow');
}

function move(s, dt, p) {
  const d = K[s.kind], ox = p.x - s.x, oy = p.y - s.y, l = Math.hypot(ox, oy) || 1;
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

// One frame, for each farmer. Exported for tests.
export function step(dt) {
  if (!me() || G.paused) return;   // a dialog open: they wait with the world
  const list = farmers();
  for (let i = shades.length - 1; i >= 0; i--) {
    const f = list.find((o) => o.who === shades[i].who);
    if (!f || f.map !== shades[i].map) shades.splice(i, 1);   // farmer two left, or a new map
  }
  for (const f of list) stepFor(f, dt);
}

function stepFor(f, dt) {
  const timer = timers[f.who], mine = shades.filter((s) => s.who === f.who), p = { x: f.x, y: f.y };
  const st = stage(f), ok = allowed(f);
  if (!ok) mine.forEach(fadeOut);
  if (timer.stage !== st) { timer.stage = st; timer.next = SHADOWS.every[st] && ok ? wait(st) : null; }
  for (const s of mine) {
    s.age += dt; if (s.hurt > 0) s.hurt -= dt;
    if (!s.gone && !fits(s.kind, f, st)) s.gone = true;
    if (!s.gone && s.kind === 'watcher' && (dist(p, s) < K.watcher.near || s.age > K.watcher.lasts)) s.gone = true;
    if (s.gone) s.fade += dt;
    else move(s, dt, p);
  }
  for (let i = shades.length - 1; i >= 0; i--) if (shades[i].who === f.who && shades[i].fade > SHADOWS.fade) shades.splice(i, 1);
  if (!ok || !SHADOWS.every[st]) { timer.next = null; return; }
  timer.next ??= wait(st);
  if ((timer.next -= dt) <= 0) {
    if (shades.filter((s) => s.who === f.who && !s.gone).length < SHADOWS.most[st]) spawnShadow(pick(st, f), f.who);
    timer.next = wait(st);
  }
}
addWorldUpdater(step);

// A swing that reaches a shadow: a watcher is gone at once; the others take the blow, and one struck down gives
// sanity back (you faced it). 138g: only the swinging farmer's own (inside farmer two's Use, G.S is them).
export function struck({ map, x, y, reach }) {
  if (!me() || map !== mapNow()) return 0;
  const who = G.partnerActing && G.P2 ? 'p2' : 'you';
  let n = 0;
  for (const s of shades) {
    if (s.who !== who || s.gone || Math.hypot(s.x - x, s.y - 8 - y) > reach + 6) continue;
    n++;
    if (s.kind === 'watcher') { s.gone = true; continue; }
    s.hp -= creatureHit(damageOf()); s.hurt = 0.2;   // the difficulty setting: tougher on hard
    const ox = s.x - me().x, oy = s.y - me().y, l = Math.hypot(ox, oy) || 1;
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

addEntities(() => (me() ? shades.filter((s) => s.who === drawingFor()).map((s) => ({ y: s.y, draw: (c) => drawShadow(c, s, Math.max(0, 1 - s.fade / SHADOWS.fade)) })) : []));

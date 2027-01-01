// Roadmap 264: how a guardian's room feels (data/lairs.js `mood`): the way it comes in, how it gathers itself as each
// stage of the fight begins, the light it sheds and what floats in the air, both deepening with the stages, and its own
// slow fall, after which the room's light comes back. It listens to systems/lairs.js (boss:enter, boss:stage) and
// monster:slain; it draws and sounds only, so nothing here changes a fight. Never saved.
import { G, mapNow } from '../core/game.js';
import { emit, on } from '../core/events.js';
import { motion } from '../core/motion.js';
import { addEntities, addLayer, addLight, addUpdater, addWorldUpdater } from '../core/registry.js';
import { SHAPES } from '../data/lighting.js';
import { MOTION_LEVELS } from '../data/animation.js';
import { MONSTERS } from '../data/monsters.js';
import { LAIRS, ENTER, TURN, FALL, ROOM } from '../data/lairs.js';
import { visible } from '../render/views.js';
import { drawMonster } from '../render/sprites.js';
import { drawGuardian, guardianPose, headOf } from '../render/guardianArt.js';
import { drawLanding, drawAir } from '../render/lairArt.js';
import { fights, fightOn } from './lairs.js';
import { cry, slimes } from './monsters.js';
import { burst, ring, shake, quake } from './animation.js';

const share = () => MOTION_LEVELS[motion.particles].share;   // the Particles setting thins the air as it does everything
const onScreen = (map) => mapNow() === map;
const ease = (k) => 1 - (1 - k) ** 3;

// ---- the room's mood: how deep it is, easing to what the stage asks and out again once the guardian has fallen ----
export const moods = {};   // map -> { kind, k (0 to 1, how deep), flash (0 to 1, a stage beginning), t }
addUpdater((dt) => {   // 319: in a scene too, where the world is held: the room darkens as it comes in
  for (const F of fights) if (F.came) moods[F.map] ??= { kind: F.kind, k: 0, flash: 0, t: 0 };
  for (const [map, M] of Object.entries(moods)) {
    const F = fightOn(map), to = F ? ROOM.depth[F.stage - 1] : 0;
    if (F) M.kind = F.kind;
    M.t += dt * (F ? 1 + (F.stage - 1) * 0.5 : 1);   // it breathes faster as the fight goes on
    M.k += Math.max(-dt / ROOM.out, Math.min(dt / ROOM.in, to - M.k)); M.flash = Math.max(0, M.flash - dt / 0.7);
    if (!F && M.k <= 0) delete moods[map];
  }
});
const breath = (M) => 0.85 + 0.15 * Math.sin(M.t * 2.2);
addLayer(92, (c) => {
  const M = moods[mapNow()], v = M && visible();
  if (!v) return;
  c.fillStyle = `rgba(${LAIRS[M.kind].mood.rgb},${(ROOM.wash * M.k * breath(M) + (share() === 1 ? 0.14 * M.flash : 0)).toFixed(3)})`;
  c.fillRect(v.x, v.y, v.w, v.h);
});
addLight(({ mapId }) => {
  const F = fightOn(mapId), M = moods[mapId];
  if (!M) return null;
  const { rgb } = LAIRS[M.kind].mood, out = [];
  if (F) { const r = (ROOM.light + 16 * F.stage) * Math.max(0.2, M.k); out.push({ x: F.m.x, y: F.m.y - 14, r, cut: 0.55 * breath(M), shape: SHAPES.soft, glow: { rgb, a: 0.3 * breath(M), r } }); }
  for (const g of falls) if (g.map === mapId) { const k = 1 - g.t / FALL, r = ROOM.light * (1 + (1 - k)); out.push({ x: g.x, y: g.y - 14, r, cut: 0.7 * k, shape: SHAPES.soft, glow: { rgb, a: 0.4 * k, r } }); }   // its last light spreads as it goes
  return out;
});

// ---- the air: what floats about, more of it and quicker at each stage ----
const WAYS = { rise: [0, -16], fall: [0, 26], blow: [30, 6], drift: [5, -4] };
const air = [];
export function updateAir(dt, M = moods[mapNow()], v = visible()) {
  if (!M || !v) { air.length = 0; return air; }
  const { air: A } = LAIRS[M.kind].mood, [vx, vy] = WAYS[A.way], n = Math.round(ROOM.air * M.k * share()), quick = 0.7 + M.k * 0.8;
  if (air.length < n && Math.random() < dt * n) {
    const m = { x: v.x + Math.random() * v.w, y: v.y + Math.random() * v.h, t: 0, life: 1.6 + Math.random() * 1.6, c: A.colors[Math.floor(Math.random() * A.colors.length)], ph: Math.random() * 6.28, size: Math.random() < 0.3 ? 2 : 1, k: 0.6 + Math.random() * 0.8 };
    air.push(m);
  }
  for (let i = air.length - 1; i >= 0; i--) {
    const m = air[i];
    if ((m.t += dt) > m.life) { air.splice(i, 1); continue; }
    m.x += (vx * m.k * quick + Math.sin(m.t * 2 + m.ph) * 6) * dt; m.y += vy * m.k * quick * dt;
  }
  return air;
}
addUpdater((dt) => { if (!G.paused) updateAir(dt); });
on('map:changed', () => { air.length = 0; });
addLayer(96, (c) => { if (moods[mapNow()]) drawAir(c, air); });

// ---- how it comes in: up out of the floor, down from above, or gathered out of the air ----
const COMES = {
  dig(c, m, k, draw) {   // it climbs out: cut off at the floor, shaking as it comes
    c.save(); c.beginPath(); c.rect(m.x - 60, m.y - 120, 120, 122); c.clip();
    c.translate(k < 1 ? Math.round(Math.sin(k * 70)) : 0, Math.round((1 - ease(k)) * headOf(m))); draw(); c.restore();
  },
  drop(c, m, k, draw) {   // a shadow that tightens, then the weight of it
    if (k < LAND) return drawLanding(c, m.x, m.y, k / LAND);
    draw();
  },
  gather(c, m, k, draw) {   // out of the light in the room
    c.save(); c.globalAlpha *= ease(k); c.translate(m.x, m.y); c.scale(1, 0.5 + 0.5 * ease(k)); c.translate(-m.x, -m.y); draw(); c.restore();
  },
};
const LAND = 0.55;   // how far into its coming a dropping guardian is before you see it land
// 319: by a clock of its own, so it comes in while a scene holds the world. F: any named foe's (systems/bossScenes.js meetBoss).
const coming = [];
const roar = ({ m, kind, mood, map }) => cry(mood.cry || `${kind}Roar`, m.x, m.y, map);
on('boss:enter', ({ F }) => {
  const { m, map, mood: L } = F, C = { t: 0, m };
  let landed = L.enter !== 'drop';
  const stand = m.stand = (c, draw) => COMES[L.enter](c, m, Math.min(1, C.t / ENTER), draw);
  C.shows = (dt) => {
    const k = (C.t += dt) / ENTER;
    if (onScreen(map) && L.enter !== 'drop' && Math.random() < dt * 40) {
      const a = Math.random() * Math.PI * 2;
      if (L.enter === 'dig') burst(m.x + Math.cos(a) * 12, m.y, L.stuff, 1, { speed: 30, up: 55, size: 2, life: 0.5, shrink: true });
      else burst(m.x + Math.cos(a) * 34, m.y - 14 + Math.sin(a) * 26, L.stuff, 1, { angle: a + Math.PI, spread: 0.2, speed: 60, up: 0, gravity: 0, size: 2, life: 0.5, shrink: true });
    }
    if (!landed && k >= LAND) { landed = true; land(F); }
    if (k < 1) return true;
    if (m.stand === stand) m.stand = null;
    return false;
  };
  coming.push(C);
  if (L.enter !== 'drop') { roar(F); if (onScreen(map)) shake(1.5, ENTER * 0.8); }
  emit('boss:card', { map, name: MONSTERS[F.kind].name, line: F.title });
});
addUpdater((dt) => { for (const C of [...coming]) if (!slimes.includes(C.m) || !C.shows(dt)) coming.splice(coming.indexOf(C), 1); });
function land(F) {
  const { m, map, mood: L } = F;
  roar(F);
  if (!onScreen(map)) return;
  quake(m.x, m.y, 34); shake(4, 0.35);
  burst(m.x, m.y - 2, L.stuff, 22, { speed: 90, up: 40, size: 2, life: 0.6, shrink: true });
}

// ---- a stage begins: it swells and shudders where it stands, and the room answers ----
on('boss:stage', ({ F, stage }) => {
  const { m, map } = F, L = LAIRS[F.kind].mood, from = F.t;
  if (moods[map]) moods[map].flash = 1;
  cry(`${F.kind}Roar`, m.x, m.y, map);
  if (onScreen(map)) {
    shake(2 + stage, 0.5); ring(m.x, m.y - 10, `rgba(${L.rgb},.9)`, 40 + stage * 12, 0.5);
    burst(m.x, m.y - 14, L.stuff, 14 + stage * 6, { speed: 80, up: 50, size: 2, life: 0.7, shrink: true });
  }
  m.stand = (c, draw) => {
    const k = (F.t - from) / TURN, s = 1 + 0.14 * Math.sin(Math.min(1, k) * Math.PI);
    c.save(); c.translate(m.x + (motion.shake ? Math.round(Math.sin(k * 60) * 1.2) : 0), m.y); c.scale(s, s); c.translate(-m.x, -m.y); draw(); c.restore();
  };
  F.shows = () => { if (F.t - from >= TURN) { m.stand = null; F.shows = null; } };
});

// ---- its fall: it goes its own way, over a few seconds, where it fell ----
const falls = [];
export { falls, air };
on('monster:slain', ({ kind, x, y, map, boss, color, face }) => {
  if (!boss || !LAIRS[kind]) return;
  const L = LAIRS[kind].mood;
  falls.push({ kind, x, y, map, color, face, t: 0, scale: MONSTERS[kind].boss.scale || 1, end: L.end, stuff: L.stuff, rgb: L.rgb, done: false });
  cry('guardianFall', x, y, map);
  if (onScreen(map)) shake(3, 0.9);
  emit('boss:card', { map, name: MONSTERS[kind].name, line: LAIRS[kind].last, fell: true });
});
addWorldUpdater((dt) => {
  for (const F of fights) F.shows?.(dt);
  for (const g of [...falls]) {
    g.t += dt;
    if (g.t >= FALL) { falls.splice(falls.indexOf(g), 1); continue; }
    if (!onScreen(g.map)) continue;
    if (g.end !== 'burst' && Math.random() < dt * 30) burst(g.x + (Math.random() - 0.5) * 30, g.y - (g.end === 'fade' ? Math.random() * 40 : 0), g.stuff, 1, { speed: 14, up: g.end === 'fade' ? 30 : 45, gravity: g.end === 'fade' ? -20 : 160, size: 2, life: 0.8, shrink: true });
    if (g.end === 'burst' && !g.done && g.t > FALL * 0.45) {
      g.done = true; shake(4, 0.4); ring(g.x, g.y - 14, `rgba(${g.rgb},.9)`, 64, 0.6);
      burst(g.x, g.y - 16, g.stuff, 44, { speed: 110, up: 70, size: 3, life: 1, shrink: true });
    }
  }
});
const GOES = {
  sink(c, g, k, draw) { c.beginPath(); c.rect(g.x - 60, g.y - 120, 120, 122); c.clip(); c.translate(Math.round(Math.sin(k * 50)), Math.round(k * k * headOf(g))); draw(false); },
  burst(c, g, k, draw) { if (g.done) return; const s = 1 + k * 0.3; c.translate(g.x, g.y); c.scale(s, s); c.translate(-g.x, -g.y); draw(share() === 1 && Math.floor(k * 14) % 2 === 1); },
  fade(c, g, k, draw) { c.globalAlpha *= 1 - ease(k) * 0.98; c.translate(0, -Math.round(k * 14)); draw(k < 0.1); },
};
addEntities(() => falls.filter((g) => onScreen(g.map)).map((g) => ({ y: g.y, draw: (c) => {
  c.save();
  GOES[g.end](c, g, g.t / FALL, (white) => { if (drawGuardian(c, g.x, g.y, g.kind, { pose: { ...guardianPose({ kind: g.kind }, { open: true }), light: 1 - g.t / FALL }, stage: 3, flip: g.face, flash: white ? 'hit' : null, t: g.t })) return; c.save(); c.translate(g.x, g.y); c.scale(g.scale, g.scale); c.translate(-g.x, -g.y); drawMonster(c, g.x, g.y, g.kind, g.color, white, 0); c.restore(); });
  c.restore();
} })));
on('game:reset', () => { falls.length = air.length = coming.length = 0; for (const k of Object.keys(moods)) delete moods[k]; });

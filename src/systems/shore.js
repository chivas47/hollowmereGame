// 210: what moves on the beach (data/beach.js): Rook's boat riding the swell at her mooring (the island's jetty too),
// as she is before and after G.S.boatFixed; the light on the point turning through the night; the driftwood fire on
// dry evenings. Drawn only, nothing saved. Using the boat is systems/island.js; the words are data/vignettes.js.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addEntities, addLayer, addLight } from '../core/registry.js';
import { today } from '../core/time.js';
import { MOORED, SWELL, LIGHTHOUSE, BONFIRE, SHED_LAMP } from '../data/beach.js';
import { NIGHT_LIGHTS as N } from '../data/atmosphere.js';
import { boatBrush, SHIP } from '../render/boat.js';
import { r } from '../render/pixel.js';
import { lightAt } from './lighting.js';
import { seasonIn } from '../data/weather.js';   // 271

const HOME = 'beach', now = () => performance.now() / 1000;
const night = () => G.S.time >= N.from;
export const fireLit = (time = G.S?.time ?? 0) => time >= N.from && time < BONFIRE.until && !['rain', 'storm', 'snow'].includes(G.S?.weather);

export const shedLit = (time = G.S?.time ?? 0) => time >= N.from && time < SHED_LAMP.until;   // 350: under its roof, whatever the weather

// ---- Rook's boat ----
const stamps = new Map();
function stamp(mended, snow) {
  const k = `${mended}${snow}`;
  if (!stamps.has(k)) {
    const cv = Object.assign(document.createElement('canvas'), { width: SHIP.w, height: SHIP.h });
    boatBrush(mended, snow).paint(cv.getContext('2d'), 0, 0);
    stamps.set(k, cv);
  }
  return stamps.get(k);
}
const mended = () => !!G.S.boatFixed || mapNow() !== HOME;
const ride = () => Math.round(Math.sin((now() / SWELL.secs) * Math.PI * 2) * SWELL.px);
addEntities(() => {
  const at = MOORED[mapNow()];
  if (!at) return [];
  const line = (at.y + 1) * T - 4, X = at.x * T - 12;   // her waterline; her stern to the pier
  return [{ y: line, draw(c) {
    const bob = ride(), t = now();
    r(c, X + 9, line - 1, 50, 4, 'rgba(8,28,58,.34)');
    const cut = SHIP.waterline - Math.max(0, bob);   // down in the swell, that much more of her is under
    c.drawImage(stamp(mended(), seasonIn(mapNow(), today().season) === 'Winter'), 0, 0, SHIP.w, cut, X, line - SHIP.waterline + bob, SHIP.w, cut);
    for (let i = 0; i < 9; i++) { const w = 3 + Math.round((Math.sin(t * 1.3 + i * 2.1) + 1) * 1.5); r(c, X + 11 + i * 5, line - (i % 3 ? 0 : 1), w, 1, 'rgba(230,246,250,.75)'); }
    for (let i = 0; i <= 10; i++) r(c, X + 55 + i, line - 18 + bob + Math.round(i * 0.4 + Math.sin((i / 10) * Math.PI) * 9), 1, 2, i % 3 ? '#e0d0a4' : '#a08c60');   // her line to the pier
  } }];
});

// ---- After dark ----
const lampAt = () => ({ x: LIGHTHOUSE.x * T + LIGHTHOUSE.lamp[0], y: LIGHTHOUSE.y * T + LIGHTHOUSE.lamp[1] });
const heartAt = () => ({ x: BONFIRE.x * T + BONFIRE.heart[0], y: BONFIRE.y * T + BONFIRE.heart[1] });
const shedGlass = () => { const { x, y, glass: [i, j, w, h] } = SHED_LAMP; return [x * T + i, y * T + j, w, h]; };
addLight(({ minute, mapId }) => {
  if (!MOORED[mapId] || !night()) return null;
  const { alpha } = lightAt(minute), out = [], one = (p, L) => out.push({ ...p, r: L.r * T, cut: N.cut, flick: L.flick, rate: L.rate, glow: { rgb: L.rgb, a: N.glow * alpha, r: L.r * T * N.glowR } });
  if (mapId === HOME) { one(lampAt(), LIGHTHOUSE); if (fireLit()) one(heartAt(), BONFIRE); if (shedLit()) { const [x, y, w, h] = shedGlass(); one({ x: x + w / 2, y: y + h / 2 }, N.lantern); } }
  if (mended()) { const at = MOORED[mapId]; one({ x: at.x * T + 45, y: at.y * T - 18 }, N.lantern); }   // her stern lamp
  return out;
});
// The beam goes round over the dark: two arms, wide and faint far out, flattened as the ground is.
addLayer(1001, (c) => {
  if (mapNow() !== HOME || !night()) return;
  const { alpha } = lightAt(G.S.time), { x, y } = lampAt(), L = LIGHTHOUSE, a = (now() / L.turn) * Math.PI;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const s of [1, -1]) {
    const dx = Math.cos(a) * s, dy = Math.sin(a) * s * 0.5, flat = Math.abs(dx) > Math.abs(dy), main = Math.max(Math.abs(dx), Math.abs(dy)), side = Math.sign(flat ? dx : dy);
    for (let i = 3; (i * 2) / main < L.reach; i++) {   // slices two px thick along its longer way, edge to edge
      const d = (i * 2) / main, w = 2 + Math.round((d * L.wide) / main), k = (1 - d / L.reach) * 0.24 * Math.min(1, alpha * 1.4), X = Math.round(x) + (flat ? side * i * 2 : Math.round(dx * d - w / 2)), Y = Math.round(y) + (flat ? Math.round(dy * d - w / 2) : side * i * 2);
      c.fillStyle = `rgba(${L.rgb},${k.toFixed(3)})`;
      if (flat) c.fillRect(X, Y, 2, w); else c.fillRect(X, Y, w, 2);
    }
  }
  c.restore();
  if (shedLit()) r(c, ...shedGlass(), '#ffe9a0');
  r(c, x - 3, y - 4, 6, 8, '#ffe9a0'); r(c, x - 1, y - 3, 3, 6, '#ffffff');
});
addEntities(() => {
  if (mapNow() !== HOME || !fireLit()) return [];
  const { x, y } = heartAt();
  return [{ y: BONFIRE.y * T + 15, draw(c) {
    const t = now();
    for (let i = -6; i <= 6; i++) {
      const h = Math.max(1, Math.round((13 - Math.abs(i) * 1.7) * (0.75 + 0.25 * Math.sin(t * 9 + i * 1.9)) + Math.sin(t * 5 + i) * 1.5));
      r(c, x + i, y + 7 - h, 1, h, '#e0562a'); if (h > 3) r(c, x + i, y + 7 - Math.round(h * 0.7), 1, Math.round(h * 0.7), '#f79a3a'); if (h > 7) r(c, x + i, y + 7 - Math.round(h * 0.4), 1, Math.round(h * 0.4), '#ffe48a');
      if (Math.abs(i) === 5) r(c, x + i, y + 7 - h, 1, 1, '#58c8b0');   // the salt burning green
    }
    for (let i = 0; i < 5; i++) { const f = (t * 0.5 + i / 5) % 1; r(c, Math.round(x + Math.sin(i * 7 + t * 2) * 5), Math.round(y - 4 - f * 24), 1, 1, `rgba(255,190,90,${(1 - f).toFixed(2)})`); }
  } }];
});

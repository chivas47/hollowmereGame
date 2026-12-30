// 206: the great trees at the maps' edges (data/elders.js), standing among everyone, so you walk behind and in front of
// them. Their crowns lean in the wind, and what glows in them breathes: faint by day, bright over the dark at night,
// with a soft light round each (core/registry.js addLight). Drawn only, nothing saved.
import { light } from '../core/pace.js';
import { G, mapNow } from '../core/game.js';
import { addEntities, addLayer, addLight } from '../core/registry.js';
import { motion } from '../core/motion.js';
import { today } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { PAL, DRY_TREES, PALM_TREES } from '../data/seasons.js';
import { ELDER, ELDER_SHINE as SHINE, eldersIn, glowOf } from '../data/elders.js';
import { coveredTiles } from '../render/buildings.js';
import { elderStamp, drawLeaning, drawHalo, LOOKS } from '../render/elders.js';
import { visible, views } from '../render/views.js';
import { lean, shiftOf } from './wind.js';
import { memoGrid, lightAt } from './lighting.js';
import { addStanding } from './castshadows.js';
import { seasonIn } from '../data/weather.js';   // 271

// A map's great trees, kept until its grid changes: { list, on (their tiles), key (the same trees, the same key) }.
export const eldersOf = (mapId) => memoGrid(mapId, 'elders', () => {
  const map = MAPS[mapId], list = eldersIn(mapId, map, new Set((map?.objects || []).flatMap(coveredTiles)));
  const on = new Set(list.map((e) => `${e.x},${e.y}`));
  return { list, on, key: [...on].join(' ') };
});

const inView = () => {
  const v = visible();
  return eldersOf(mapNow()).list.filter((e) => e.fx + 40 > v.x && e.fx - 40 < v.x + v.w && e.fy > v.y - 2 && e.fy - ELDER.grand.h < v.y + v.h);
};
const stampOf = (e) => {
  const map = MAPS[mapNow()];
  return elderStamp(e.size, Math.floor(e.v * 97) % LOOKS, { ...PAL[seasonIn(mapNow(), today().season)], ...(map.palms ? PALM_TREES : {}), ...(map.dry ? DRY_TREES : {}) }, glowOf(mapNow()));
};
const leanOf = (e) => { const l = lean(e.fx); return [shiftOf(l, 2), shiftOf(l, 1)]; };
const clock = () => (performance.now() / 1000) * motion.speed;
const breath = (e) => 0.72 + 0.28 * Math.sin((clock() / SHINE.breath) * 6.283 + e.v * 6.283);
// 0 by day to 1 in the dead of night.
const dark = () => Math.min(1, lightAt(G.S.time).alpha / 0.4);
const shine = (e) => (SHINE.day + (SHINE.night - SHINE.day) * dark()) * breath(e);

// Whether a farmer stands behind it, on the map being drawn: it turns see-through, so nobody is lost in the leaves.
const hides = (e) => views().some(({ map, farmer: f }) => map === mapNow() && f.y < e.fy && f.y > e.fy - ELDER[e.size].h + 4 && Math.abs(f.x - e.fx) < ELDER[e.size].w / 2 + 2);

// 367: Light graphics draw what glows once, not twice: after dark over the dark alone, where it is seen.
const glowsOver = () => light() && dark() > 0.1;
// 367: they never move, so their shadows are the map picture's own (systems/castshadows.js), not laid again each frame.
for (const id of Object.keys(MAPS)) if (!MAPS[id].base && !MAPS[id].plan) {
  addStanding(id, () => eldersOf(id).list.map((e) => ({ x: e.fx, y: e.fy - 1, w: e.size === 'grand' ? 34 : 26, h: ELDER[e.size].h * 0.7, a: 1 })));
}

addEntities(() => inView().map((e) => ({
  y: e.fy,
  draw: (c) => {
    const s = stampOf(e), l = leanOf(e);
    const solid = hides(e) ? ELDER.through : 1;
    c.globalAlpha = solid; drawLeaning(c, s.tree, e.fx, e.fy, l);
    if (!glowsOver()) { c.globalAlpha = shine(e) * solid; drawLeaning(c, s.glow, e.fx, e.fy, l); }
    c.globalAlpha = 1;
  },
})));

// Motes adrift round each crown. At night they and the buds shine over the dark; by day only the motes, faintly.
addLayer(97, (c) => {
  const night = dark(), t = clock(), glow = glowOf(mapNow()), list = inView();
  c.globalCompositeOperation = 'lighter';
  for (const e of list) { const { w, h } = ELDER[e.size]; drawHalo(c, glow.rgb, e.fx, e.fy - Math.round(h * 0.6), w * 0.8, breath(e) * (SHINE.halo.day + (SHINE.halo.night - SHINE.halo.day) * night)); }
  c.globalCompositeOperation = 'source-over';
  if (night > 0.1) for (const e of list) { c.globalAlpha = night * breath(e) * 0.85; drawLeaning(c, stampOf(e).glow, e.fx, e.fy, leanOf(e)); }
  if (!light()) for (const e of list) for (let i = 0; i < SHINE.motes; i++) {
    const ph = e.v * 40 + i * 2.7, a = Math.sin(t * 0.5 + ph) * (0.35 + 0.55 * night);
    if (a <= 0.05) continue;
    const { w, h } = ELDER[e.size], x = Math.round(e.fx + Math.sin(t * 0.23 + ph * 1.3) * w * 0.55), y = Math.round(e.fy - h * 0.45 + Math.sin(t * 0.37 + ph) * h * 0.4);
    c.globalAlpha = a * 0.5; c.fillStyle = glow.mid; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3);
    c.globalAlpha = a; c.fillStyle = glow.core; c.fillRect(x, y, 1, 1);
  }
  c.globalAlpha = 1;
});

addLight(({ mapId, map, minute }) => {
  if (!map || map.base || map.plan) return null;
  const { alpha } = lightAt(minute), { list } = eldersOf(mapId), L = SHINE.light;
  if (alpha < 0.05 || !list.length) return null;
  return list.map((e) => ({ x: e.fx, y: e.fy - ELDER[e.size].h * 0.55, r: L.r, cut: L.cut, flick: 0.3, rate: 1.2, ph: e.v * 6.283, casts: false }));   // its colour is the halo above
});

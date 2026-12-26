// Roadmap 161: what moves in a cave band's air (data/caveMood.js): spores, snow, embers, drips, crystal twinkles,
// blown sand, ash; and the band's light over the floor. Drawn only, never saved. The floor's litter and rocks are
// painted into its background (render/caveDecor.js); the ring of dark takes the band's colour in systems/mine.js.
import { G, mapNow } from '../core/game.js';
import { addLayer, addUpdater } from '../core/registry.js';
import { on } from '../core/events.js';
import { MAPS } from '../data/maps.js';
import { moodOf } from '../data/caveMood.js';
import { ROOM_PICTURES } from '../data/roomPictures.js';
import { visible } from '../render/views.js';

const motes = [];
let look = null, clock = 0, fresh = true;   // fresh: the air is filled at once on arrival, not over the first seconds
const here = () => { const id = mapNow(), m = MAPS[id]; return ROOM_PICTURES[id]?.air || (m?.base === 'cave' ? moodOf(m.theme) : null); };   // 304: a painted room's own
on('map:changed', () => { motes.length = 0; fresh = true; });
on('world:changed', () => { const m = MAPS[mapNow()]; if (m?.theme !== look) { motes.length = 0; look = m?.theme; fresh = true; } });

// A new mote somewhere in view (or just above it, for what falls; just left of it, for what blows).
function spawn(M, v) {
  const [vx, vy] = M.speed, life = M.life[0] + Math.random() * (M.life[1] - M.life[0]);
  const m = { x: v.x + Math.random() * v.w, y: v.y + Math.random() * v.h, vx: vx * (0.6 + Math.random() * 0.8), vy: vy * (0.6 + Math.random() * 0.8), t: 0, life,
    c: M.colors[Math.floor(Math.random() * M.colors.length)], ph: Math.random() * 6.28, size: M.size || (M.kind === 'drift' && Math.random() < 0.35 ? 2 : 1) };
  if (M.kind === 'gust') m.x = v.x - 4 - Math.random() * 30;
  if (M.kind === 'fall') m.stop = m.y + 20 + Math.random() * 40, m.y -= 60;   // a drop falls from above to a spot on the floor, then rings
  return m;
}
export function updateMotes(dt, M = here(), v = visible()) {
  clock += dt;
  if (!M?.motes || !v) { motes.length = 0; return motes; }
  const D = M.motes;
  if (fresh && D.kind !== 'fall') { for (let i = motes.length; i < D.n; i++) { const m = spawn(D, v); m.t = Math.random() * m.life * 0.7; if (D.kind === 'gust') m.x = v.x + Math.random() * v.w; motes.push(m); } }
  fresh = false;
  if (motes.length < D.n && Math.random() < dt * D.n / ((D.life[0] + D.life[1]) / 2) * 1.5) motes.push(spawn(D, v));
  for (let i = motes.length - 1; i >= 0; i--) {
    const m = motes[i];
    m.t += dt;
    if (D.kind === 'fall' && m.ring == null) { m.y += m.vy * dt; if (m.y >= m.stop) m.ring = 0; }
    else if (D.kind === 'fall') m.ring += dt;
    else { m.x += (m.vx + Math.sin(m.t * 1.3 + m.ph) * 3) * dt; m.y += m.vy * dt; }
    const gone = m.t > m.life || (m.ring != null && m.ring > 0.45) || m.x < v.x - 40 || m.x > v.x + v.w + 40 || m.y < v.y - 80 || m.y > v.y + v.h + 20;
    if (gone) motes.splice(i, 1);
  }
  return motes;
}
addUpdater((dt) => { if (mapNow() && !G.paused) updateMotes(dt); });

function drawMotes(c, glow) {
  const M = here();
  if (!M?.motes || !!M.motes.glow !== glow) return;
  const B = M.within;
  for (const m of motes) {
    if (B && (m.x < B[0] || m.y < B[1] || m.x > B[2] || m.y > B[3])) continue;   // 304: none past a painted room's walls
    const fade = Math.min(1, m.t / 0.6, (m.life - m.t) / 0.6);
    if (M.motes.kind === 'twinkle') {   // a point swelling to a small star and back
      const k = Math.sin(Math.PI * m.t / m.life);
      c.globalAlpha = k; c.fillStyle = m.c; c.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
      if (k > 0.6) { c.globalAlpha = (k - 0.6) * 2; c.fillRect(Math.round(m.x) - 1, Math.round(m.y), 3, 1); c.fillRect(Math.round(m.x), Math.round(m.y) - 1, 1, 3); }
    } else if (M.motes.kind === 'fall') {   // a falling drop, then a ring where it lands
      c.fillStyle = m.c;
      if (m.ring == null) { c.globalAlpha = 0.8; c.fillRect(Math.round(m.x), Math.round(m.y), 1, 3); }
      else { const w = 2 + Math.round(m.ring * 12); c.globalAlpha = 0.6 * (1 - m.ring / 0.45); c.fillRect(Math.round(m.x - w / 2), Math.round(m.y + 2), w, 1); }
    } else {
      c.globalAlpha = Math.max(0, fade) * (M.motes.kind === 'rise' ? 0.6 + 0.4 * Math.sin(m.t * 18 + m.ph) : 0.7);
      const a = c.globalAlpha, X = Math.round(m.x), Y = Math.round(m.y);
      c.fillStyle = m.c; c.fillRect(X, Y, m.size, m.size > 2 ? 1 : m.size);
      if (m.size > 2) { c.globalAlpha = a * 0.4; c.fillRect(X - 1, Y + 1, m.size + 2, 1); }   // a wisp of mist
      if (glow) { c.globalAlpha = a * 0.22; c.fillRect(X - 1, Y - 1, m.size + 2, m.size + 2); }   // its own small light
    }
  }
  c.globalAlpha = 1;
}
// The band's light over the floor, swelling slowly where it pulses (heat breathing in the Rifts, crystal light).
function drawWash(c) {
  const W = here()?.wash;
  if (!W) return;
  const k = W.pulse ? 0.7 + 0.3 * Math.sin(clock * 2 * Math.PI / W.pulse) : 1;
  const v = visible();
  c.fillStyle = `rgba(${W.rgb},${(W.a * k).toFixed(3)})`; c.fillRect(v.x, v.y, v.w, v.h);
}
addLayer(64, (c) => drawMotes(c, false));   // dust, snow, drops, sand: over the creatures, under the dark
addLayer(92, drawWash);
addLayer(96, (c) => drawMotes(c, true));    // embers, spores, sparkles: their own light, over the dark
export { motes };

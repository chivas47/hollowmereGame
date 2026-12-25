// Roadmap 266: the guardians, each drawn in its own full-size art (art/guardians/, data/sprites.js GUARDIANS) and not a
// lesser creature's made bigger. Nothing here knows a guardian by name: a frame is picked from how the creature stands
// (guardianPose), its last stage has a body of its own, and what shines on it is a layer that breathes, grows with the
// stages, flares as it gathers itself and gutters while it stands open.
import { GUARDIANS } from '../data/sprites.js';
import { MONSTERS } from '../data/monsters.js';
import { GUARDIAN_ART } from '../data/guardianSheet.js';
import { sheet, ready } from './sheets.js';

const { w: W, h: H, foot: FOOT, frames: AT } = GUARDIANS;
export const hasArt = (kind) => !!GUARDIAN_ART[kind];
export const guardianReady = (kind) => hasArt(kind) && ready(GUARDIANS.sheet);
// px from its feet to its top: what hangs over it (its bar, the stars) goes there. A boss without art: its size's.
export const headOf = (m, open = false) => GUARDIAN_ART[m.kind]?.[open ? 'open' : 'top'] ?? 22 * (m.scale || 1);
// 295: where on its art a blow leaves it (a mouth, a star), on the field, as it is drawn now; null: its art names none, or
// it stands open. From the painting's own recipe (art/guardians/source/<kind>.json from), so it goes with the art.
export function blowFrom(m) {
  const at = GUARDIAN_ART[m.kind]?.from, f = guardianPose(m).frame;
  if (!at || f === AT.open) return null;
  const [x, up] = at[stageOf(m) >= 3 ? 1 : 0][Math.max(0, AT.strike.indexOf(f))];
  return [m.x + (m.face ? -x : x), m.y - up - (m.lift || 0)];
}
// Which stage of its fight it is in (1 to 3), by the health marks it has passed.
export const stageOf = (m) => { if (m.stage) return m.stage;   // 279: one that keeps its own count
   const n = MONSTERS[m.kind]?.boss?.marks.length || 0; return m.marks ? n - m.marks.length + 1 : 1; };

// How it stands now: a frame, and how bright its light is (0 to 1). open: thrown open; cycle: how far through a step it
// is (systems/gait.js pose; null: by the clock); hop: 0 to 1 through a hop, 0 on the ground.
export function guardianPose(m, { open = false, cycle = null, hop = 0 } = {}) {
  const t = m.hop || 0, steps = (k) => AT.step[Math.floor(k * AT.step.length) % AT.step.length], strike = AT.strike[Math.floor(t * 9) % AT.strike.length];
  const calm = [0.6, 0.8, 0.95][stageOf(m) - 1] ?? 0.95;
  if (open || m.cs === 'dazed') return { frame: AT.open, light: 0.2 };
  if (m.leap !== undefined) return { frame: m.leap < GUARDIANS.pushOff ? AT.gather : AT.strike[m.leap < 1 ? 0 : 1], light: 1 };   // 284: a leap: down, up, and flat where it lands
  if (m.lift > 0 || m.cs === 'charge' || (m.still > 0 && m.still <= GUARDIANS.land && !m.stand && MONSTERS[m.kind].move !== 'hop')) return { frame: strike, light: 1 };
  if (m.still > 0 || m.cs === 'windup') return { frame: AT.gather, light: 1 };
  if (MONSTERS[m.kind].move === 'hop') return { frame: AT.step[hop <= 0 ? (t % 1.6 < 0.8 ? 0 : 1) : hop < 0.2 || hop > 0.85 ? 2 : 3], light: calm };
  return { frame: steps(cycle ?? t * 2), light: calm };
}

// A kind's strip in one flat colour, k of the way: a blow's white, a wind-up's red. Kept once made.
const flashes = new Map();
function flashed(kind, colour, k) {
  const key = `${kind}|${colour}`;
  if (!flashes.has(key)) {
    const cv = document.createElement('canvas'), h = H * GUARDIANS.rows; cv.width = W * GUARDIANS.columns; cv.height = h;
    const g = cv.getContext('2d');
    g.drawImage(sheet(GUARDIANS.sheet).img, 0, GUARDIAN_ART[kind].row * H, cv.width, h, 0, 0, cv.width, h);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = k; g.fillStyle = colour; g.fillRect(0, 0, cv.width, h);
    flashes.set(key, cv);
  }
  return flashes.get(key);
}

// Draws it from its feet at px, py. pose: guardianPose()'s; stage 3: its last body; flash: 'hit' or 'warn'. False until
// the sheet has loaded: callers draw the creature it grew from, bigger, as before.
export function drawGuardian(c, px, py, kind, { pose = { frame: 0, light: 0.6 }, stage = 1, flip = false, flash = null, t = 0, rise = 0 } = {}) {
  if (!guardianReady(kind)) return false;
  const x = Math.round(px) - W / 2, y = Math.round(py) - FOOT - Math.round(rise), row = GUARDIAN_ART[kind].row, last = stage >= 3 ? 2 : 0;
  const tint = flash && flashed(kind, ...GUARDIANS.flash[flash]), src = tint || sheet(GUARDIANS.sheet).img, top = tint ? 0 : row * H;
  const layer = (n) => c.drawImage(src, pose.frame * W, top + (last + n) * H, W, H, x, y, W, H);
  c.save();
  if (flip) { c.translate(Math.round(px) * 2, 0); c.scale(-1, 1); }
  layer(0);
  const a = c.globalAlpha, light = Math.max(0, Math.min(1, pose.light * (0.88 + 0.12 * Math.sin(t * (3 + stage)))));
  c.globalAlpha = a * light; layer(1);
  if (last && pose.light > 0.5) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * 0.3 * light; layer(1); }   // in its last stage it burns
  c.restore();
  return true;
}

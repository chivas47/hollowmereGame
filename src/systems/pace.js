// 454: how fast the acting farmer goes, one set of rules for both (systems/player.js, systems/partner.js): the walk, the
// horse, what speeds or slows them (value('moveSpeed'): a meal, a drink, boots, a book, the wind; systems/buffs.js), the
// start from standing and the run. Ask as the farmer who walks (me()).
import { me } from '../core/game.js';
import { MOTION, RUN, WALK } from '../data/animation.js';
import { STABLE } from '../data/upgrades.js';
import { speedMult } from './buffs.js';
import { runStep } from './run.js';

// Pixels a second at a walk, or on the horse.
export const pace = (riding = false) => WALK.speed * (riding ? STABLE.speed : 1) * speedMult();
// One frame on ground. st: the farmer's own { ease, ran }, kept between frames (ease 0 when they stop). Returns their
// speed now and how fast their legs go, and takes what a run costs from their energy.
export function stride(st, dt, { held = false, riding = false } = {}) {
  const S = me();
  st.ease = Math.min(1, (st.ease || 0) + dt / MOTION.accel);
  const run = runStep(st, dt, { held, riding, energy: S.energy });
  if (run.spend) S.energy -= run.spend;
  const running = run.mult > 1;
  return { speed: pace(riding) * run.mult * st.ease, running, legs: running ? RUN.stride : 1 };
}

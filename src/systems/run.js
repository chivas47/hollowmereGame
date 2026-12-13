// 180h: running (data/animation.js RUN). Pure, for tests: the walk's speed multiplier for this frame, and the
// energy it costs, from the seconds run so far (st.ran, kept on st between frames).
import { RUN } from '../data/animation.js';

// st: anything that keeps st.ran. held: the run key; riding: on the horse (it has its own pace); energy: what is left.
export function runStep(st, dt, { held, riding = false, energy = 0 }) {
  if (!held || riding || energy <= 0) return { mult: 1, spend: 0 };
  st.ran = (st.ran || 0) + dt;
  let spend = 0;
  while (st.ran >= RUN.every) { st.ran -= RUN.every; spend++; }
  return { mult: RUN.speed, spend: Math.min(spend, energy) };
}

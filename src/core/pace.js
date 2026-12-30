// 308: how many frames a device is asked for, and how much is drawn in each. The game used to draw every frame a
// screen could show: twice the work on a 120 Hz phone for nothing you would see, and heat that slows it down.
//   steady   60 to 100 frames a second: a faster screen draws every second refresh (or third...), always evenly, as a
//            frame that waits longer than the last is seen as a stutter.
//   steps    when frames still come late, first the small extras go (light() below), then the rate is halved: an even 30
//            reads smoother than a rate that swings between 35 and 55.
// The Graphics setting (kept per browser, like core/motion.js): auto finds the step; full and light hold it.
import { emit } from './events.js';

const KEY = 'hollowmere-graphics', WINDOW = 2000, LATE = 1.3, PATIENCE = 3;   // ms of play judged together; how late is late; windows in a row
export const MODES = ['auto', 'full', 'light'];
export const HALF = 2;   // the last step: 0 everything, 1 light, 2 light at half the rate
const today = () => Math.floor(Date.now() / 864e5);
export const graphics = { mode: 'auto', step: 0, day: 0 };
try { Object.assign(graphics, JSON.parse(globalThis.localStorage?.getItem(KEY) || '{}')); } catch (e) { /* storage unavailable */ }
if (!MODES.includes(graphics.mode)) graphics.mode = 'auto';
graphics.step = Math.max(0, Math.min(HALF, graphics.step | 0));
if (graphics.step && graphics.day !== today()) graphics.step--;   // a phone hot yesterday may do better today
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(graphics)); } catch (e) { /* storage unavailable */ } };

export const step = () => (graphics.mode === 'full' ? 0 : graphics.mode === 'light' ? Math.max(1, graphics.step) : graphics.step);
// Whether what draws small extras leaves them out: reflections, half the rain and ripples, thrown shadows, motes,
// the wind in the farm's grass.
export const light = () => step() > 0;
export function setGraphics(mode) {
  Object.assign(graphics, { mode, step: 0, day: today() });
  keep(); emit('graphics:prefs');
}

// ask(t): called at every refresh in play with its time (ms): whether to draw this one. rested(t): called instead while
// nothing moves (a dialog). Only then does a long gap mean a slow screen (an iPhone saving power shows 30 a second); in
// play it may as well be the game that is slow, so there the screen is only ever found to be faster.
export const shown = { frames: 0, refresh: 1000 / 60 };   // drawn in play so far (tools/perf.mjs); 365: ms between the screen's refreshes
export function pacer({ now = step, slower = stepDown } = {}) {
  let last = 0, drawn = 0, gaps = [], refresh = 1000 / 60, seen = [], late = 0, played = 0, idle = false;
  function measure(gap, idle) {
    if (gap <= 0 || gap >= 250) return;
    seen.push(gap);
    if (seen.length < 40) return;
    const quick = Math.max(4, Math.min(34, seen.sort((a, b) => a - b)[10]));
    seen = [];
    if (idle || quick < refresh) shown.refresh = refresh = quick;
  }
  const every = () => { const goal = now() >= HALF ? 33.4 : 16.7; return Math.max(1, Math.floor(goal / refresh + 0.15)) * refresh; };
  function judge(want) {
    if (gaps.length < 8 || played < WINDOW) return;
    const mid = gaps.sort((a, b) => a - b)[gaps.length >> 1];   // the middle one: a freeze or two on arriving somewhere is no reason
    gaps = []; played = 0;
    late = mid > want * LATE && mid > 1000 / 55 ? late + 1 : 0;
    if (late >= PATIENCE) { late = 0; slower(); }
  }
  return {
    ask(t) {
      const gap = t - last;
      last = t;
      if (idle) { idle = false; seen = []; }
      measure(gap, false);
      const want = every(), since = t - drawn;
      if (since < want - refresh / 2) return false;
      if (drawn && since < 1000) { gaps.push(since); played += since; }
      drawn = t; shown.frames++;
      judge(want);
      return true;
    },
    rested(t) {
      if (!idle) { idle = true; seen = []; }
      measure(t - last, true);
      last = t; drawn = 0; gaps = []; played = 0; late = 0;
    },
    get refresh() { return refresh; },
  };
}
function stepDown() {
  if (graphics.mode === 'full' || graphics.step >= HALF) return;
  graphics.step = step() + 1; graphics.day = today();
  keep(); emit('graphics:prefs');
}

// Roadmap 324: what a guardian's panel leaves out on a phone held upright, where it stands in the clock's place
// (ui/bossCard.js): the time late at night, and on a short phone the hint. No page here, so tests can run it.
import { fmtTime } from '../core/time.js';

// 324: the clock is behind the panel, so from midnight (you fall asleep at 2) the panel tells the time.
const MIDNIGHT = 24 * 60;
export const lateTime = (t) => (t >= MIDNIGHT ? fmtTime(t) : '');

// Which hint a fight still has to show over the field: each once, for LINE_STAY seconds. again() shows the last one anew.
const LINE_STAY = 6;
export function hintLine() {
  let foe = null, seen = new Set(), text = '', left = 0;
  return {
    step(F, dt, wait = false) {   // F: the fight or null; wait: something stands in its way; returns the text to show, or ''
      if (!F) { foe = null; left = 0; return ''; }
      if (F.m !== foe) { foe = F.m; seen = new Set(); left = 0; }
      if (wait) return '';
      if (!seen.has(F.hint)) { seen.add(F.hint); left = LINE_STAY; } else left = Math.max(0, left - dt);
      text = F.hint;
      return left > 0 ? text : '';
    },
    again() { if (foe) left = LINE_STAY; },
  };
}

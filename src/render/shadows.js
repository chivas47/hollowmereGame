// Roadmap 138c: the art of the shadows (systems/shadows.js). Our own: no outline, a dark core with a violet edge,
// smoke that drifts off the sides. The watcher stands tall and still with two pale points for eyes; the creeper is
// low and crawls; the lunger hunches with long arms and shivers before it springs.
import { r } from './pixel.js';

const CORE = '#08060e', EDGE = '#1e1630', GLOW = '#3a2c58', EYE = '#cfc6e8', HURT = '#e8e0ff';

function wisps(c, X, Y, w, t, n = 5) {
  for (let i = 0; i < n; i++) {
    const k = Math.sin(t * 1.9 + i * 1.7), up = Math.round((k + 1) * 1.5);
    r(c, X + Math.round((i + 0.5) * w / n), Y - up, 1, 1 + up, EDGE);
  }
}

// s: { kind, x, y (its feet), t, age, state, hurt, look }; a: how solid (fading out toward 0).
export function drawShadow(c, s, a) {
  if (a <= 0.01) return;
  const t = s.age + s.look * 10, x = Math.round(s.x), y = Math.round(s.y);
  c.save();
  c.globalAlpha = a * Math.min(1, s.age * 1.5);   // it gathers out of the dark
  const core = s.hurt > 0 ? HURT : CORE;
  if (s.kind === 'watcher') {
    const X = x - 5, Y = y - 28;
    r(c, X + 3, Y, 4, 1, EDGE); r(c, X + 2, Y + 1, 6, 6, core);
    r(c, X + 3, Y + 3, 1, 1, EYE); r(c, X + 6, Y + 3, 1, 1, EYE);         // it looks at you
    r(c, X + 4, Y + 7, 2, 1, core);
    r(c, X + 1, Y + 8, 8, 13, core); r(c, X, Y + 9, 1, 10, EDGE); r(c, X + 9, Y + 9, 1, 10, EDGE);
    r(c, X + 2, Y + 21, 6, 4, core);
    wisps(c, X + 1, Y + 28, 8, t, 6);
  } else if (s.kind === 'creeper') {
    const X = x - 8, Y = y - 9, sway = Math.round(Math.sin(t * 3) * 1);
    r(c, X + 3, Y + sway, 10, 2, EDGE); r(c, X + 1, Y + 2 + sway, 14, 5, core); r(c, X, Y + 3 + sway, 1, 3, EDGE); r(c, X + 15, Y + 3 + sway, 1, 3, EDGE);
    for (let i = 0; i < 4; i++) {                                            // legs of smoke, crawling
      const step = Math.round(Math.sin(t * 6 + i * 1.6));
      r(c, X + 2 + i * 4, Y + 7 + sway, 1, 2 + step, core);
    }
    r(c, X + 11, Y + 3 + sway, 1, 1, GLOW); r(c, X + 13, Y + 3 + sway, 1, 1, GLOW);
    wisps(c, X + 1, Y + sway, 14, t, 5);
  } else {
    const shiver = s.state === 'tell' ? (Math.floor(s.t * 30) % 2 ? 1 : -1) : 0, crouch = s.state === 'wait' || s.state === 'tell' ? 2 : 0;
    const X = x - 7 + shiver, Y = y - 20 + crouch;
    r(c, X + 4, Y, 6, 1, EDGE); r(c, X + 3, Y + 1, 8, 5, core);            // the head, low and forward
    r(c, X + 2, Y + 6, 10, 9 - crouch, core); r(c, X + 1, Y + 7, 1, 6, EDGE); r(c, X + 12, Y + 7, 1, 6, EDGE);
    r(c, X - 1, Y + 8, 2, 11 - crouch, core); r(c, X + 13, Y + 8, 2, 11 - crouch, core);   // long arms to the ground
    r(c, X + 3, Y + 15 - crouch, 8, 5, core);
    if (s.state === 'tell') { r(c, X + 4, Y + 2, 2, 1, EYE); r(c, X + 8, Y + 2, 2, 1, EYE); }   // the tell: eyes open
    wisps(c, X + 2, Y + 20, 10, t, 5);
  }
  c.restore();
}

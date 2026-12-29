// Roadmap 138b: the art of a falling mind (systems/visions.js). A darkening at the edges, a faceless figure of smoke,
// forage that shimmers a little wrong. Our own art: no outline, ragged edges that drift, never a face.
import { r } from './pixel.js';
import { drawForageArt } from './sprites.js';

let edges = null;
// The edges of view v darken toward colour [r, g, b] at strength a (0 to 1); the middle stays clear.
export function drawVignette(c, v, a, [cr, cg, cb]) {
  const w = Math.ceil(v.w), h = Math.ceil(v.h), key = `${w}x${h}|${cr},${cg},${cb}`;
  if (edges?.key !== key) {   // 364: painted once at full strength, laid on as strong as it is now
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = cv.getContext('2d');
    const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.hypot(w, h) / 2);   // full strength at the corners
    for (const [at, k] of [[0, 0], [0.5, 0.4], [0.8, 0.8], [1, 1]]) g.addColorStop(at, `rgba(${cr},${cg},${cb},${k})`);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    edges = { key, cv };
  }
  c.save(); c.globalAlpha *= a; c.drawImage(edges.cv, v.x, v.y); c.restore();
}

// The colour going out of the world: a grey laid over with the saturation blend, k (0 to 1) of the way to grey.
export function drawFade(c, v, k) {
  c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = `rgba(128,128,128,${k.toFixed(3)})`;
  c.fillRect(v.x, v.y, v.w, v.h); c.restore();
}

// A figure of smoke standing with its feet at (x, y): about a person's height, no face. t moves its ragged edge.
export function drawFigure(c, x, y, a, t) {
  if (a <= 0.01) return;
  const X = Math.round(x) - 5, Y = Math.round(y) - 24, core = 'rgba(8,6,14,1)', edge = 'rgba(30,22,48,1)';
  c.save(); c.globalAlpha = a;
  r(c, X + 3, Y, 4, 1, edge); r(c, X + 2, Y + 1, 6, 5, core);            // head
  r(c, X + 4, Y + 6, 2, 1, core);                                          // neck
  r(c, X + 1, Y + 7, 8, 10, core); r(c, X, Y + 8, 1, 7, edge); r(c, X + 9, Y + 8, 1, 7, edge);   // body, arms hanging
  r(c, X + 2, Y + 17, 6, 4, core);                                         // the long coat of it
  for (let i = 0; i < 6; i++) {                                            // smoke trailing off the bottom and sides
    const k = Math.sin(t * 1.7 + i * 1.3), wisp = Math.round((k + 1) * 1.5);
    r(c, X + 1 + i, Y + 21 + (i % 2), 1, 1 + wisp, edge);
    if (i < 3) r(c, X - 1 - (wisp > 1 ? 1 : 0), Y + 9 + i * 3, 1, 1, edge);
    else r(c, X + 10 + (wisp > 1 ? 1 : 0), Y + 9 + (i - 3) * 3, 1, 1, edge);
  }
  c.restore();
}

// Forage that is not there: the real art, a little faded, with a slow shimmer instead of the sparkle.
export function drawPhantomForage(c, X, Y, type, a) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha = a * (0.78 + Math.sin(performance.now() / 420) * 0.12);
  drawForageArt(c, X, Y, type);
  c.restore();
}

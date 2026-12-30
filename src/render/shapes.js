// 275: shaded shapes for the brush (render/brush.js), for things that grow or were cut from rock: leaves with a rib and a
// lit side, limbs with bark, rock in facets, cut stone. All light comes from the upper left, as everywhere.
import { rng } from '../core/random.js';

const curve = ([x0, y0], [mx, my], [x1, y1], t) => { const u = 1 - t; return [u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * y0 + 2 * u * t * my + t * t * y1, 2 * u * (mx - x0) + 2 * t * (x1 - mx), 2 * u * (my - y0) + 2 * t * (y1 - my)]; };

// A leaf from a to c, bent through m, `wide` px from rib to edge at its broadest. tones: [shade, dark, mid, light, rib].
// split: every so many steps a cut runs in from the edge (a banana leaf's tears, a fern's leaflets); full: how far along it is broadest.
export function leaf(b, a, m, c, wide, tones, { split = 0, full = 0.45, deep = 0.55 } = {}) {
  const n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(m[0] - a[0], m[1] - a[1])) * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y, dx, dy] = curve(a, m, c, t), len = Math.hypot(dx, dy) || 1, px = -dy / len, py = dx / len;
    const half = wide * (t < full ? Math.sin((t / full) * 1.571) ** 0.8 : Math.cos(((t - full) / (1 - full)) * 1.571) ** 0.7);
    for (const s of [-1, 1]) {
      const up = py * s < 0 || (Math.abs(py) < 0.2 && px * s < 0);   // this half faces the light
      for (let d = 0; d <= half; d += 0.5) {
        if (split && i % split < split * 0.34 && d > half * deep) break;
        b.dot(Math.round(x + px * s * d - (split ? dx / len : 0) * d * 0.4), Math.round(y + py * s * d - (split ? dy / len : 0) * d * 0.4), tones[up ? (d > half * 0.72 ? 2 : 3) : d > half * 0.5 ? 0 : 1]);
      }
    }
  }
  for (let i = 0; i <= n * 0.86; i++) { const [x, y] = curve(a, m, c, i / n); b.dot(Math.round(x), Math.round(y), tones[4]); }
  return b;
}
// A trunk, root or bough through points, w0 px from its middle to its side at the start and w1 at the end. tones dark to light (4).
export function limb(b, pts, w0, w1, tones, seed = 1) {
  const R = rng(seed * 991 + 7), seg = pts.length - 1, grain = Array.from({ length: 9 }, () => R());
  for (let s = 0; s < seg; s++) {
    const [x0, y0] = pts[s], [x1, y1] = pts[s + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) || 1, flat = Math.abs(x1 - x0) > Math.abs(y1 - y0) * 1.4;
    for (let i = 0; i <= n; i++) {
      const k = (s + i / n) / seg, half = w0 + (w1 - w0) * k, x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      for (let d = -half; d <= half; d += 0.5) {
        const e = d / (half || 1), g = grain[Math.floor((e + 1) * 3.9)], line = half > 2 && (i + g * 40) % 11 < 7 && g > 0.62;
        b.dot(Math.round(flat ? x : x + d), Math.round(flat ? y + d : y), tones[line ? Math.max(0, (e < -0.2 ? 2 : 1) - 1) : e < -0.55 ? 2 : e < 0 ? 3 : e < 0.5 ? 1 : 0]);
      }
    }
  }
  return b;
}
// Rock inside a shape (inside(x, y) true), split into facets that each catch the light their own way. tones dark to light (5).
export function facets(b, [x0, y0, x1, y1], inside, tones, { seed = 1, size = 6, bias = 0 } = {}) {
  const R = rng(seed * 577 + 3), pts = [];
  for (let y = y0 - size; y <= y1 + size; y += size) for (let x = x0 - size; x <= x1 + size; x += size) pts.push([x + R() * size, y + R() * size * 0.9, R() - 0.5]);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!inside(x, y)) continue;
    let p = null, d1 = 1e9, d2 = 1e9;
    for (const q of pts) { const d = (q[0] - x) ** 2 + ((q[1] - y) * 1.25) ** 2; if (d < d1) { d2 = d1; d1 = d; p = q; } else if (d < d2) d2 = d; }
    const side = ((x0 + x1) / 2 - x) / (x1 - x0 + 1), high = ((y0 + y1) / 2 - y) / (y1 - y0 + 1), rim = ((p[1] - y) + (p[0] - x) * 0.7) / size;
    const lit = 2 + bias + side * 1.6 + high * 1.8 + p[2] * 1.7 + rim * 0.9, crack = Math.sqrt(d2) - Math.sqrt(d1) < 0.55 && rim < 0.1;
    b.dot(x, y, tones[Math.max(0, Math.min(tones.length - 1, Math.round(lit) - (crack ? 1 : 0)))]);
  }
  return b;
}
// An uneven round outline: inside() for facets.
export const lump = (cx, cy, rx, ry, seed = 1, rough = 0.16) => { const R = rng(seed * 313 + 11), a = R() * 6, c = R() * 6; return (x, y) => { const dx = (x - cx) / rx, dy = (y - cy) / ry, t = Math.atan2(dy, dx); return dx * dx + dy * dy <= (1 + rough * (Math.sin(t * 3 + a) * 0.6 + Math.sin(t * 5 + c) * 0.5)) ** 2; }; };
// Old blocks filling a box, no two courses alike, each lit on top and dark at the foot. tones dark to light (5).
export function blocks(b, x, y, w, h, tones, { seed = 1, course = 6, long = 9 } = {}) {
  const R = rng(seed * 733 + 5);
  b.r(x, y, w, h, tones[0]);
  for (let j = y; j < y + h; j += course) {
    const tall = Math.min(course - 1, y + h - j);
    for (let i = x - Math.floor(R() * long); i < x + w;) {
      const len = Math.round(long * (0.7 + R() * 0.7)), a = Math.max(x, i), e = Math.min(x + w, i + len - 1), k = R() < 0.24 ? 2 : 1;
      if (e > a) {
        b.r(a, j, e - a, tall, tones[k]).r(a, j, e - a, 1, tones[k + 2]).r(a, j, 1, tall, tones[k + 1]);
        if (tall > 3) b.r(a + 1, j + tall - 1, e - a - 1, 1, tones[k - 1]);
        if (R() < 0.35 && e - a > 4) b.dot(a + 2 + Math.floor(R() * (e - a - 3)), j + 2, tones[k - 1]);
        if (R() < 0.2) b.dot(e - 1, j, tones[0]);
      }
      i += len;
    }
  }
  return b;
}

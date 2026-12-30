// 205: a small pixel buffer the town's scenery and sights are drawn with (render/scenery.js, render/curios.js). Shapes
// go into it a pixel at a time, then it can be lit, outlined and snowed on as a whole, so everything made with it
// shares one look: light from the upper left, a darker outline in the thing's own colour. Needs no canvas, so
// tools/sprites/dump_scenery.mjs can turn the same art into the sheet.
import { rng } from '../core/random.js';

const SNOW = '#f2f6f8', SNOW_LOW = '#cfdde6';
const channels = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const darker = (c, k) => '#' + channels(c).map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('');

export class Brush {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Array(w * h).fill(null); }
  at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.px[y * this.w + x]; }
  dot(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; return this; }
  r(x, y, w, h, c) { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) this.dot(x + a, y + b, c); return this; }
  dots(list, c) { for (const [x, y] of list) this.dot(x, y, c); return this; }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.dot(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
    return this;
  }
  // A rounded solid lit from the upper left; tones dark to light.
  ball(cx, cy, rx, ry, tones) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const a = (x - cx) / rx, b = (y - cy) / ry, d = a * a + b * b;
      if (d > 1) continue;
      const lit = 0.55 - 0.35 * a - 0.55 * b - 0.15 * d;
      this.dot(x, y, tones[Math.max(0, Math.min(tones.length - 1, Math.floor(lit * tones.length)))]);
    }
    return this;
  }
  // Clumps of leaves ([cx, cy, r] each, back to front), broken up so the edge and the light are never smooth.
  leaves(clumps, tones, seed = 1) {
    const R = rng(seed * 7919 + 13);
    for (const [cx, cy, rad] of clumps) for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
      const a = (x - cx) / rad, b = (y - cy) / rad, d = a * a + b * b, n = R();
      if (d > 0.82 + n * 0.25) continue;
      const lit = 0.5 - 0.3 * a - 0.5 * b + (n - 0.5) * 0.45;
      this.dot(x, y, tones[Math.max(0, Math.min(tones.length - 1, Math.floor(lit * tones.length)))]);
    }
    return this;
  }
  // A board or box: tones [dark, mid, light], lit along its top and left.
  box(x, y, w, h, [d, m, l]) { this.r(x, y, w, h, m).r(x, y, w, 1, l).r(x, y + h - 1, w, 1, d).r(x + w - 1, y, 1, h, d); return this; }
  // A round-topped blossom.
  bloom(x, y, c, eye = '#fff6d8') { return this.r(x, y, 2, 2, c).dot(x, y, eye); }
  outline(k = 0.45) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.at(x, y)) {
      const n = this.at(x, y + 1) || this.at(x + 1, y) || this.at(x - 1, y) || this.at(x, y - 1);
      if (n) add.push([x, y, darker(n, k)]);
    }
    for (const [x, y, c] of add) this.dot(x, y, c);
    return this;
  }
  // Snow on every top edge: deeper where the edge is wide.
  snow(deep = 2) {
    for (let x = 0; x < this.w; x++) for (let y = 0; y < this.h; y++) if (this.at(x, y)) {
      for (let i = 0; i < deep; i++) if (this.at(x, y + i)) this.dot(x, y + i, i === deep - 1 && deep > 1 ? SNOW_LOW : SNOW);
      break;
    }
    return this;
  }
  // 221: snow lying on the upper side of each clump of leaves ([cx, cy, r]), its lower edge broken and in shadow.
  drift([cx, cy, rad], seed = 1) {
    const R = rng(seed * 6007 + 29);
    for (let x = Math.floor(cx - rad * 0.8); x <= cx + rad * 0.8; x++) {
      const a = (x - cx) / rad, top = cy - rad * Math.sqrt(1 - a * a) * 0.92, deep = rad * 0.62 * (1 - a * a * 0.9) + (R() - 0.5) * 3;
      for (let y = Math.floor(top) - 1; y <= top + deep; y++) if (this.at(x, y)) this.dot(x, y, y > top + deep - 1.6 ? SNOW_LOW : SNOW);
    }
    return this;
  }
  // Paints it with its top left at (X, Y), a run of one colour at a time.
  paint(g, X, Y) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w;) {
      const c = this.at(x, y);
      let n = 1;
      while (x + n < this.w && this.at(x + n, y) === c) n++;
      if (c) { g.fillStyle = c; g.fillRect(X + x, Y + y, n, 1); }
      x += n;
    }
  }
}

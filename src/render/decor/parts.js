// 229: what the pictures of decor share: colours, a small alphabet, skies, trees, frames, paper. Use these before drawing your own.
import { rng } from '../../core/random.js';

export const INK = '#2b211a', CREAM = '#f4ead2', PAPER = '#ece0c0', FADED = '#b79f74', SEPIA = '#7a5c3a', RED = '#b5452f', GOLD = '#e9c46a';
export const HORN = ['#6e5a3c', '#a58c60', '#d2bc8c', '#efe2bd'], IRON = ['#3f4850', '#6a747c', '#97a1a8', '#c9d0d4'];


// ---- A 3 x 5 alphabet for signs, posters and boards ----
const GLYPHS = Object.fromEntries(Object.entries({
  A: '75755', B: '65656', C: '74447', D: '65556', E: '74647', F: '74644', G: '74557', H: '55755', I: '72227', K: '55655', L: '44447', N: '75555', O: '75557', P: '75744', R: '75655', S: '74717', T: '72222', U: '55557', V: '55552', W: '55775', Y: '55222', "'": '22000',
}).map(([k, v]) => [k, [...v].map(Number)]));
const SPAN = (ch) => (ch === 'M' ? 6 : 4);   // an M is five wide, the rest three
export const wide = (s) => [...s].reduce((n, ch) => n + SPAN(ch), -1);
export function text(b, x, y, s, c) {
  for (const ch of s) {
    if (ch === 'M') [17, 27, 21, 17, 17].forEach((bits, j) => { for (let k = 0; k < 5; k++) if (bits & (16 >> k)) b.dot(x + k, y + j, c); });
    else if (GLYPHS[ch]) GLYPHS[ch].forEach((bits, j) => { for (let k = 0; k < 3; k++) if (bits & (4 >> k)) b.dot(x + k, y + j, c); });
    x += SPAN(ch);
  }
  return b;
}
export const centred = (b, w, y, s, c) => text(b, Math.floor((w - wide(s)) / 2), y, s, c);

// ---- Parts that several pictures share ----
export const lay = (to, from, x, y) => { for (let j = 0; j < from.h; j++) for (let i = 0; i < from.w; i++) if (from.at(i, j)) to.dot(x + i, y + j, from.at(i, j)); return to; };
export const tone = (c, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
export const sky = (b, w, h, tones) => { tones.forEach((c, i) => b.r(0, Math.floor((i * h) / tones.length), w, Math.ceil(h / tones.length), c)); return b; };
export const hill = (b, w, h, base, high, at, c) => { for (let x = 0; x < w; x++) { const y = Math.round(base - high * Math.cos(((x - at) / w) * Math.PI) ** 2); b.r(x, y, 1, h - y, c); } return b; };
export const oak = (b, x, y, s, [d, m, l], trunk = '#5a3f28') => b.r(x, y - 2, 1, 3, trunk).ball(x, y - 2 - s, s, s, [d, m, m, l]);
export const pine = (b, x, y, h, c, snow) => { for (let j = 0; j < h; j++) b.r(x - (j >> 1), y - h + j, (j >> 1) * 2 + 1, 1, snow && j % 3 === 0 ? '#ffffff' : c); return b.r(x, y, 1, 1, '#5a3f28'); };
export const sea = (b, w, y, h, [c, l]) => { b.r(0, y, w, h, c); for (let j = y + 1; j < y + h; j += 2) for (let x = (j * 5) % 7; x < w; x += 7) b.r(x, j, 3, 1, l); return b; };
export const cottage = (b, x, y, w, h, wall, roof, lit) => { b.r(x, y - h, w, h, wall); for (let j = 0; j < 3; j++) b.r(x - 1 + j, y - h - 1 - j, w + 2 - j * 2, 1, roof); return b.r(x + (w >> 1), y - 2, 1, 2, '#5a3f28').dot(x + 1, y - h + 1, lit); };
export const boat = (b, x, y, hull, stripe, sail) => { b.r(x, y, 9, 1, hull).r(x + 1, y + 1, 7, 1, stripe).r(x + 2, y + 2, 5, 1, hull).r(x + 4, y - 7, 1, 7, '#5a3f28'); for (let j = 0; j < 5; j++) b.r(x + 5, y - 6 + j, 1 + (j >> 1), 1, sail); return b; };
export const head = (b, x, y, skin, hair) => b.r(x, y, 4, 4, skin).r(x, y - 1, 4, 1, hair).r(x - 1, y, 1, 2, hair).r(x + 4, y, 1, 2, hair).dot(x + 1, y + 1, INK).dot(x + 2, y + 1, INK);
export const rosette = (b, x, y, c, l) => b.r(x + 1, y, 2, 1, c).r(x, y + 1, 4, 2, c).r(x + 1, y + 3, 2, 1, c).r(x + 1, y + 1, 2, 2, l).r(x, y + 4, 1, 3, c).r(x + 3, y + 4, 1, 3, c);
export const writing = (b, x, y, w, rows, c, seed = 1) => { const R = rng(seed); for (let j = 0; j < rows; j++) b.r(x, y + j * 2, Math.max(2, w - ((R() * w * 0.4) | 0)), 1, c); return b; };
export const route = (b, pts, c, gap = 0) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) if (!gap || k % (gap + 1) !== gap) b.dot(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), c); } return b; };
export const sheet = (b, w, h, c = PAPER) => { b.r(0, 0, w, h, c); const R = rng(w * 7 + h); for (let i = 0; i < (w * h) / 60; i++) b.dot((R() * w) | 0, (R() * h) | 0, '#dccda6'); return b; };
export const blue = (b, w, h) => { b.r(0, 0, w, h, '#2f5a80'); for (let x = 3; x < w; x += 4) b.r(x, 0, 1, h, '#386690'); for (let y = 3; y < h; y += 4) b.r(0, y, w, 1, '#386690'); return b; };
export const box = (b, x, y, w, h, c) => b.r(x, y, w, 1, c).r(x, y + h - 1, w, 1, c).r(x, y, 1, h, c).r(x + w - 1, y, 1, h, c);
export const FOREST = { green: ['#2f6a38', '#4c9a48', '#8cc860'], gold: ['#8a3f22', '#d0702c', '#f2b04a'], pale: ['#3f7a3f', '#7ab850', '#c4e48a'] };

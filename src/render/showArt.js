// Roadmap 316: the films at the picture house and the museum's great skeleton. The game shows films.png and bones.png
// (data/showArt.js), which are the ones to paint; this art is what they were made from (tools/sprites/show_art.mjs) and
// what shows until they have loaded.
import { Brush } from './brush.js';
import { limb, leaf } from './shapes.js';
import { rng } from '../core/random.js';
import { ready, sheet } from './sheets.js';
import { stamped } from './stamp.js';
import { FILMS } from '../data/theatre.js';
import { FILM_SHEET as F, BONES_SHEET as B, filmFrame } from '../data/showArt.js';

const W = F.w, H = F.h, INK = '#1c1820';
const ch = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const p = ch(a), q = ch(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };

// ---- What a shot is made of ----
// A sky in bands from the top colour to the last, each edge broken a pixel up and down.
const sky = (b, tones, h = H) => { const n = tones.length; for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) b.dot(x, y, tones[Math.max(0, Math.min(n - 1, Math.floor((y / h) * n + ((x + y * 2) % 4 === 0 ? 0.25 : 0))))]); return b; };
const stars = (b, n, h, seed, c = '#dfe6f4') => { const R = rng(seed * 97 + 5); for (let i = 0; i < n; i++) b.dot((R() * W) | 0, (R() * h) | 0, i % 3 ? mix(c, '#2a3658', 0.45) : c); };
// A ridge: its height at each x, lit along the top.
const ridge = (b, f, c, lit) => { for (let x = 0; x < W; x++) { const y = Math.round(f(x)); b.r(x, y, 1, H - y, c).dot(x, y, lit); } };
// Light laid over what is there, strongest in the middle.
const glow = (b, cx, cy, rx, ry, c, k = 0.6) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2, o = b.at(x, y); if (d < 1 && o) b.dot(x, y, mix(o, c, k * (d < 0.35 ? 1 : d < 0.7 ? 0.6 : 0.3))); } };
const sea = (b, y0, tones, t, seed = 1) => { const R = rng(seed * 31 + 3); b.r(0, y0, W, H - y0, tones[0]).r(0, y0, W, 1, tones[1]); for (let y = y0 + 2; y < H; y += 2) for (let x = 0; x < W; x += 9 + ((R() * 9) | 0)) b.r(x + t * 2 + (y % 5), y, 3 + (y - y0) / 3, 1, tones[(R() * 2 | 0) + 1]); };
const rain = (b, c, t, seed = 1) => { const R = rng(seed * 53 + 11); for (let i = 0; i < 60; i++) { const x = (R() * W) | 0, y = ((R() * H) | 0) + t * 4; b.dot(x, y % H, c).dot(x - 1, (y + 1) % H, c).dot(x - 1, (y + 2) % H, c); } };
// Someone at full height, 13 px, feet at y. step: walking; face: 1 right, -1 left.
function man(b, x, y, { coat, legs = '#3a3444', skin = '#e8b890', hat = null, hair = '#4a2f20', face = 1, step = 0, skirt = false }) {
  const d = mix(coat, INK, 0.35), l = mix(coat, '#ffffff', 0.22);
  if (skirt) b.r(x - 2, y - 5, 6, 4, coat).r(x - 3, y - 2, 8, 1, coat).r(x - 2, y - 5, 1, 4, l).r(x + 3, y - 4, 1, 3, d);
  b.r(x - 1 - step, y - (skirt ? 1 : 3), 2, skirt ? 2 : 4, legs).r(x + 1 + step, y - (skirt ? 1 : 3), 2, skirt ? 2 : 4, mix(legs, INK, 0.3));
  b.r(x - 2, y - 8, 5, 5, coat).r(x - 2, y - 8, 1, 5, l).r(x + 2, y - 8, 1, 5, d);
  b.r(x - 1, y - 12, 4, 4, skin).r(x - 1, y - 13, 4, 2, hair).dot(face > 0 ? x - 1 : x + 2, y - 11, hair).dot(face > 0 ? x + 2 : x - 1, y - 10, INK);
  if (hat) b.r(x - 2, y - 12, 6, 1, hat).r(x - 1, y - 14, 4, 2, hat).r(x - 1, y - 14, 4, 1, mix(hat, '#ffffff', 0.25));
}
// A face filling the screen, looking to a side.
function face(b, cx, cy, { skin = '#e8b890', hair = '#4a2f20', coat = '#5a6a8a', dir = 1, hat = null, shut = false, brow = 0, smile = 0 }) {
  const d = mix(skin, '#7a3a30', 0.35), l = mix(skin, '#ffffff', 0.35), hd = mix(hair, INK, 0.35), hl = mix(hair, '#ffffff', 0.2);
  b.ball(cx, cy + 17, 15, 8, [mix(coat, INK, 0.4), coat, coat, mix(coat, '#ffffff', 0.2)]).r(cx - 3, cy + 6, 6, 5, d);
  b.ball(cx - dir * 1.5, cy - 1, 9.5, 9.5, [hd, hair, hair, hl]).ball(cx + dir, cy + 1, 7.5, 8.5, [d, skin, skin, l]);
  for (let i = 0; i < 8; i++) b.r(cx - 7 + i * 2 - (dir < 0 ? 1 : 0), cy - 8, 2, 3 + ((i * 5) % 3), i % 2 ? hair : hd);
  const ex = cx + dir * 2;
  for (const o of [0, dir * 4]) { if (shut) b.r(ex + o - 1, cy + 1, 3, 1, hd); else b.r(ex + o, cy, 2, 3, INK).dot(ex + o, cy, '#ffffff'); b.r(ex + o - 1, cy - 3 + (o ? brow : 0), 3, 1, hd); }
  b.dot(cx + dir * 5, cy + 4, d).r(cx + dir * 3 - 1, cy + 6, 3, 1, '#9a4a44'); if (smile) b.dot(cx + dir * 3 - 2, cy + 5, '#9a4a44').dot(cx + dir * 3 + 2, cy + 5, '#9a4a44');
  if (hat) b.r(cx - 12, cy - 6, 25, 2, mix(hat, INK, 0.3)).r(cx - 12, cy - 6, 25, 1, hat).r(cx - 8, cy - 11, 17, 5, hat).r(cx - 8, cy - 7, 17, 1, mix(hat, INK, 0.45));
}
function ship(b, x, y, s = 1, sail = '#efe4c8', lean = 0) {   // y: the waterline; s: 1 or 2
  const hull = '#6a4028';
  b.r(x - 7 * s, y - 2 * s, 15 * s, s, mix(hull, '#ffffff', 0.25)).r(x - 6 * s, y - s, 13 * s, s, hull).r(x - 5 * s, y, 11 * s, 1, mix(hull, INK, 0.4)).r(x + 7 * s, y - 3 * s, 3 * s, s, hull);
  for (const [m, h] of [[-3, 8], [3, 9]]) { b.line(x + m * s, y - 2 * s, x + m * s + lean, y - (h + 2) * s, '#3a2418'); for (let j = 0; j < h * s - 1; j++) { const w = 1 + Math.round((j / (h * s)) * 5 * s), o = Math.round(lean * (1 - j / (h * s))); b.r(x + m * s + 1 + o, y - (h + 1) * s + j, w, 1, j % 4 === 3 ? mix(sail, INK, 0.2) : sail).dot(x + m * s + w + o, y - (h + 1) * s + j, mix(sail, INK, 0.3)); } }
}
function umbrella(b, x, y, c) { for (let j = 0; j < 5; j++) { const w = 5 + j * 4; b.r(x - (w >> 1), y + j, w, 1, j ? c : mix(c, '#ffffff', 0.4)); if (j > 1) b.r(x - (w >> 1), y + j, 3, 1, mix(c, '#ffffff', 0.25)).r(x + (w >> 1) - 2, y + j, 3, 1, mix(c, INK, 0.3)); } for (let i = -10; i <= 10; i += 5) b.dot(x + i, y + 5, c); b.r(x, y + 5, 1, 8, '#3a2a20'); }
function mill(b, x, y, t, wall, sail) {   // a windmill, its foot at y
  for (let j = 0; j < 15; j++) { const w = 7 + Math.round(j * 0.4); b.r(x - (w >> 1), y - 15 + j, w, 1, wall).r(x - (w >> 1), y - 15 + j, 2, 1, mix(wall, '#ffffff', 0.18)).r(x + (w >> 1) - 1, y - 15 + j, 2, 1, mix(wall, INK, 0.35)); }
  b.r(x - 4, y - 17, 9, 2, mix(wall, INK, 0.5)).r(x - 2, y - 19, 5, 2, mix(wall, INK, 0.5)).r(x, y - 7, 2, 3, '#f4c45a').r(x - 1, y - 3, 3, 3, INK);
  for (const [dx, dy] of t ? [[8, 0], [-8, 0], [0, 8], [0, -8]] : [[6, 6], [-6, 6], [6, -6], [-6, -6]]) { b.line(x, y - 14, x + dx, y - 14 + dy, sail); b.line(x + Math.sign(dy) , y - 14 + Math.sign(dx), x + dx + Math.sign(dy), y - 14 + dy + Math.sign(dx), mix(sail, INK, 0.3)); }
}
const beetle = (b, x, y, s, t) => {   // s: 1 small, 3 the whole screen's
  glow(b, x, y, 9 * s, 5 * s, '#8af0c0', 0.75);
  b.ball(x, y, 3.2 * s, 2.2 * s, ['#0f4a44', '#1f7a68', '#3fc09a', '#c0ffe4']).ball(x + 3.2 * s, y + 0.3 * s, 1.2 * s, 1.2 * s, ['#0c2a2c', '#1a4a4a']);
  for (const o of [-2, 0, 2]) b.line(x + o * s, y + 2 * s, x + (o + (t ? 1 : -1) * 0.6) * s, y + 3.2 * s, '#0c2a2c');
  if (s > 1) { b.line(x - 3 * s, y - 1, x + 2 * s, y - 1, '#0f4a44'); for (const o of [-6, -2, 2]) b.r(x + o, y - 4, 2, 2, '#e8fff4'); b.line(x + 4 * s, y - 2, x + 5.4 * s, y - 6 - t, '#1a4a4a').line(x + 4 * s, y, x + 6 * s, y - 3 - t, '#1a4a4a').r(x + 3.6 * s, y - 1, 2, 2, '#ffffff'); }
};

// ---- The films: three shots each, fn(b, t) with t 0 or 1 ----
const NIGHT = ['#121a34', '#1a2648', '#26365e', '#3a4c74'], DUSK = ['#3a3460', '#7a4a70', '#c8705e', '#f0a45a'], DAY = ['#6aa8d0', '#8cc0dc', '#b4d8e4', '#dcecdc'], GREY = ['#59687a', '#6c7c8c', '#8292a0'];
const REELS = {
  'The Lantern Keeper': [
    (b, t) => {   // the light over the sea
      sky(b, NIGHT); stars(b, 34, 13, 3); sea(b, 16, ['#142440', '#3a5478', '#24385c'], t);
      for (let x = 0; x < 92; x++) for (let y = 0; y < 16; y++) if (Math.abs(y - 5 - (92 - x) * (t ? 0.02 : 0.07)) < (92 - x) * 0.055 + 0.8) b.dot(x, y, mix(b.at(x, y), '#f8e08a', 0.2 + x / 200));
      ridge(b, (x) => 26 - Math.max(0, 9 - Math.abs(x - 106) * 0.32), '#1c2230', '#3a4660');
      for (let j = 0; j < 13; j++) { const w = 6 + (j >> 2); b.r(97 - (w >> 1), 6 + j, w, 1, Math.floor(j / 3) % 2 ? '#a83a34' : '#e8e0d0').r(97 + (w >> 1) - 2, 6 + j, 2, 1, Math.floor(j / 3) % 2 ? '#6e2428' : '#a8a098'); }
      b.r(93, 5, 9, 1, '#2a2a34').r(94, 2, 7, 3, '#fff0a8').r(95, 1, 5, 1, '#2a2a34').r(97, 0, 1, 1, '#2a2a34'); glow(b, 97, 3, 13, 7, '#ffe79a', 0.5);
      b.r(110, 13, 12, 6, '#4a4438').r(109, 11, 14, 2, '#2e2a2c').r(114, 15, 2, 2, '#f4c45a');
    },
    (b, t) => {   // he writes by the lamp
      sky(b, ['#2c1f1c', '#3a2a22', '#4a3428']); b.r(8, 3, 22, 14, '#1a2648').r(8, 3, 22, 1, '#6a4a30').r(8, 16, 22, 1, '#8a6440').r(8, 3, 1, 14, '#6a4a30').r(29, 3, 1, 14, '#6a4a30').r(18, 3, 1, 14, '#6a4a30'); b.dots([[12, 6], [23, 5], [26, 10], [14, 12]], '#dfe6f4');
      face(b, 62, 10, { skin: '#d8a47c', hair: '#c8c4bc', coat: '#2f4058', dir: 1, shut: true });
      b.r(57, 14, 12, 4, '#d8d4cc').r(59, 18, 8, 2, '#bab6ae').r(62, 15, 3, 1, '#9a4a44');   // a beard
      b.r(40, 21, 92, 4, '#6a4428').r(40, 21, 92, 1, '#a87448').r(78, 18, 18, 4, '#f4ead0').r(78, 18, 18, 1, '#ffffff'); for (let i = 0; i < 3; i++) b.r(80, 19 + i, 8 + ((i * 5) % 7) - (i === 2 ? 4 - t * 3 : 0), 1, i === 1 ? '#f4ead0' : '#5a5466');
      b.line(90 + t * 2, 19, 95 + t * 2, 13, '#f4f0e4').line(91 + t * 2, 19, 96 + t * 2, 13, '#c8c0ac').r(108, 12, 5, 8, '#c8983a').r(107, 19, 7, 2, '#8a6428').r(109, 6 - t, 3, 6 + t, '#ffd46a').r(110, 8, 1, 3, '#fff8d8'); glow(b, 110, 10, 34, 18, '#ffc862', 0.42);
    },
    (b, t) => {   // a ship answers
      sky(b, ['#1a2648', '#2c3a64', '#5a5480', '#a87088', '#e8a878']); sea(b, 15, ['#2a3a60', '#e0a888', '#4a5080'], t, 4); ship(b, 78, 17, 1, '#c8b8b0');
      b.r(86, 11, 2, 2, t ? '#fff0a8' : '#c8904a'); if (t) glow(b, 87, 12, 12, 7, '#ffe79a', 0.8);
      ridge(b, (x) => 27 - Math.max(0, 9 - Math.abs(x - 16) * 0.4), '#1c2230', '#4a4460'); glow(b, 23, 12, 12, 8, '#ffd46a', 0.5); man(b, 18, 18, { coat: '#2f4058', hair: '#c8c4bc', hat: '#20283a' }); b.r(22, 10, 3, 4, '#ffd46a').r(21, 9, 5, 1, '#2a2a34').line(20, 12, 22, 10, '#2f4058'); 
    },
  ],
  'Ninety Days of Rain': [
    (b, t) => {   // one umbrella
      sky(b, GREY); ridge(b, (x) => 14 + Math.sin(x / 17) * 2, '#56745e', '#6c8c70'); b.r(0, 19, W, 6, '#6a5a44'); for (let x = 2; x < W; x += 11) b.r(x, 22 + (x % 2), 6, 1, '#8ca0b0');
      for (let x = 4; x < W; x += 12) if (Math.abs(x - 66) > 18) b.r(x + 2, 17, 1, 3, '#3f6a3a').r(x, 15, 5, 3, '#5a9048').r(x, 15, 3, 1, '#86b864');
      rain(b, '#b8c8d4', t); umbrella(b, 66, 2, '#c8443a'); man(b, 60, 21, { coat: '#4a6a9a', hat: '#d8b45a', face: -1, step: t }); man(b, 71, 21, { coat: '#6a8a3a', hat: '#a8743a', step: 1 - t });
    },
    (b, t) => {   // neither will let go of it
      sky(b, GREY); for (let j = 0; j < 4; j++) b.r(20 - j, j, 92 + j * 2, 1, j === 3 ? '#8a2a2c' : '#c8443a'); rain(b, '#b8c8d4', t, 5); b.r(24, 4, 84, 14, '#7a8a98');
      face(b, 42, 12, { coat: '#4a6a9a', hat: '#d8b45a', dir: 1, brow: 1 }); face(b, 90, 12, { coat: '#6a8a3a', hat: '#a8743a', dir: -1, brow: 1, hair: '#8a3a20' }); b.r(65 + t, 4, 2, 21, '#3a2a20').r(61 + t, 16, 7, 4, '#e8b890').r(64 + t, 20, 7, 4, '#d8a47c').r(61 + t, 19, 7, 1, '#b87a5c').r(64 + t, 23, 7, 1, '#a86a50');
    },
    (b, t) => {   // the ninety-first
      sky(b, DAY); const bow = ['#d8584a', '#f0a04a', '#f4dc6a', '#7ac06a', '#5a9ad0', '#8a6ab8']; bow.forEach((c, i) => { for (let a = 0; a < 3.15; a += 0.006) b.dot(Math.round(84 + Math.cos(a) * (46 - i)), Math.round(25 - Math.sin(a) * (23 - i)), c); });
      b.ball(16, 6, 4, 4, ['#f8d060', '#fff0a8']); if (t) b.dots([[9, 6], [23, 6], [16, 12], [11, 11], [21, 11]], '#f8d060'); ridge(b, (x) => 18 + Math.sin(x / 13), '#5a9a4a', '#9acc68');
      for (let x = 3; x < W; x += 9) b.r(x, 18, 4, 4, '#3f7a3a').r(x, 18, 3, 1, '#a4d470').dot(x + 1, 20, '#e8584a'); man(b, 56, 22 - t, { coat: '#4a6a9a', hat: '#d8b45a' }); man(b, 68, 21 + t, { coat: '#6a8a3a', hat: '#a8743a', face: -1 }); b.r(59, 14 - t, 6, 2, '#e8b890'); umbrella(b, 98, 13, '#c8443a');
    },
  ],
  'Under the Hollow': [
    (b, t) => {   // past the last ladder
      b.r(0, 0, W, H, '#1a1620'); for (const [f, c, l] of [[(x) => 13 + Math.sin(x / 7) * 3 + Math.sin(x / 2.7), '#262030', '#3a3248'], [(x) => 20 + Math.sin(x / 11 + 2) * 2, '#3a3040', '#5e5068']]) ridge(b, f, c, l);
      for (let x = 0; x < W; x += 1) { const d = 3 + Math.round(Math.abs(Math.sin(x / 5.3) * 4 + Math.sin(x / 2.1) * 2)); if (Math.abs(x - 40) > 7) b.r(x, 0, 1, d, '#30283a').dot(x, d, '#4c4058'); }
      b.r(36, 0, 1, 21, '#a47a4c').r(43, 0, 1, 21, '#7a5434'); for (let y = 1; y < 20; y += 3) b.r(37, y, 6, 1, '#c8a070'); glow(b, 45, 8 + t, 26, 13, '#ffd070', 0.42); man(b, 39, 17 + t, { coat: '#8a5a34', hat: '#d8b45a', face: 1 }); b.r(44, 7 + t, 2, 2, '#fff0a8');  beetle(b, 98 + t, 18, 1, t);
    },
    (b, t) => {   // the crystal hall
      b.r(0, 0, W, H, '#16182a'); const R = rng(71);
      for (let i = 0; i < 17; i++) { const x = 4 + i * 8, h = 6 + ((R() * 12) | 0), c = ['#8a6ad0', '#4aa8c8', '#c86aa8'][i % 3], up = i % 4 === 1; for (let j = 0; j < h; j++) { const w = Math.min(4, 1 + (j >> 1)), y = up ? h - j - 1 : H - h + j; b.r(x - (w >> 1), y, w, 1, mix(c, INK, 0.25)).dot(x - (w >> 1), y, mix(c, '#ffffff', 0.5)).dot(x + ((w - 1) >> 1), y, mix(c, INK, 0.6)); } if ((i + t) % 5 === 0) b.dots([[x, H - h - 1], [x - 1, H - h], [x + 1, H - h]], '#ffffff'); }
      b.r(0, 22, W, 3, '#2a2a44').r(0, 22, W, 1, '#5a5a88'); glow(b, 50, 14, 18, 11, '#ffd070', 0.4); man(b, 46, 21, { coat: '#8a5a34', hat: '#d8b45a', step: t }); b.r(50, 13, 2, 3, '#fff0a8');  beetle(b, 84 + t * 2, 18, 1, t);
    },
    (b, t) => {   // the beetle, close
      b.r(0, 0, W, H, '#12161e'); ridge(b, (x) => 21 + Math.sin(x / 9), '#2a2632', '#4a4456'); beetle(b, 62, 12, 3, t); const R = rng(9); for (let i = 0; i < 12; i++) b.dot((R() * W) | 0, ((R() * 20) | 0) - t, '#8af0c0');
      b.r(114, 9, 18, 7, '#e8b890').r(110, 10, 6, 2, '#e8b890').r(109, 13, 7, 2, '#d8a47c').r(114, 16, 18, 1, '#a86a50').r(124, 7, 8, 11, '#8a5a34').r(124, 7, 1, 11, '#a87448');   // a hand held out to it
    },
  ],
  'The Frost Waltz': [
    (b, t) => {   // the pond by the mill
      sky(b, ['#8ea8cc', '#a8bedc', '#ccd8ea', '#ecdce0']); ridge(b, (x) => 11 + Math.sin(x / 15) * 2, '#c4d2e4', '#f4f8fc'); for (const x of [6, 14, 118, 126]) for (let j = 0; j < 9; j++) b.r(x - (j >> 1), 6 + j, 1 + j, 1, j % 3 === 0 ? '#f4f8fc' : '#3f6a62');
      mill(b, 98, 18, t, '#a88a74', '#6a4a34'); b.r(0, 17, W, 8, '#eef4f8'); b.ball(52, 21, 46, 3.6, ['#7aa4c4', '#94bcd6', '#b4d4e6']); for (const [x, w] of [[22, 12], [58, 18], [40, 8]]) b.r(x, 20 + (x % 3), w, 1, '#e4f2f8');
      man(b, 40 + t * 3, 21, { coat: '#c8445a', legs: '#4a3a50', hair: '#6a3a20', step: 1, skirt: true }); b.r(44 + t * 3, 13, 4, 1, '#c8445a').r(34 + t * 3, 14, 4, 1, '#f0a0a8'); man(b, 82, 20, { coat: '#4a5a6a', hat: '#2a2a34', face: -1 });
    },
    (b, t) => {   // the waltz
      sky(b, ['#1e2a50', '#2c3c68', '#465a88']); stars(b, 30, 12, 8, '#ffffff'); b.ball(108, 7, 5, 5, ['#e8e0c0', '#fff8e0']); b.r(0, 16, W, 9, '#5a7eaa').r(0, 16, W, 1, '#c4d8ea'); for (let i = 0; i < 9; i++) b.r((i * 31 + t * 3) % W, 18 + (i % 4) * 2, 8, 1, '#8ab0d0'); b.ball(108, 20, 7, 2, ['#8ab0d0', '#e8e8d8']);
      const x = 62 + t * 4; man(b, x, 21, { coat: '#c8445a', legs: '#3a2a40', hair: '#6a3a20', skirt: true }); man(b, x + 7, 21, { coat: '#4a5a6a', face: -1, hair: '#2a2024', step: t }); b.r(x + 2, 14, 5, 1, '#e8b890').r(x - 5 + t, 17, 3, 1, '#c8445a'); for (let a = 0; a < 5; a += 0.12) b.dot(Math.round(x + 3 + Math.cos(a + t) * 22), Math.round(21 + Math.sin(a + t) * 3), '#e4f2f8');
      const R = rng(4); for (let i = 0; i < 26; i++) b.dot((R() * W) | 0, (((R() * H) | 0) + t * 2) % H, '#ffffff');
    },
    (b, t) => {   // by the mended stove
      sky(b, ['#3a2420', '#4c2e26', '#5e3a2c']); b.r(56, 4, 20, 21, '#2a2830').r(56, 4, 20, 1, '#5a5866').r(56, 4, 1, 21, '#5a5866').r(63, 0, 6, 4, '#3a3842').r(59, 9, 14, 9, '#1a1218').r(60, 12 - t, 12, 6 + t, '#e8702a').r(62, 13 + t, 8, 5 - t, '#ffc04a').r(64, 15, 4, 3, '#fff0a8').r(59, 20, 14, 1, '#5a5866');
      face(b, 34, 12, { coat: '#c8445a', hair: '#6a3a20', dir: 1, shut: true, smile: 1 }); face(b, 98, 12, { coat: '#4a5a6a', hair: '#2a2024', dir: -1, smile: 1 }); glow(b, 66, 14, 50, 22, '#ff9a4a', 0.36);
    },
  ],
  Seedlings: [
    (b, t) => {   // the first shoot
      sky(b, ['#a8cce0', '#c4dce0', '#e4ecc8']); ridge(b, (x) => 12 + Math.sin(x / 19) * 2, '#a4c48c', '#c4dc9c'); b.r(0, 18, W, 7, '#5a4030').r(0, 18, W, 1, '#8a6444'); const R = rng(15); for (let i = 0; i < 40; i++) b.r((R() * W) | 0, 19 + ((R() * 6) | 0), 2, 1, i % 2 ? '#744e38' : '#432e24');
      limb(b, [[66, 19], [65, 13], [67, 8]], 1.4, 1, ['#3f7a34', '#5a9a44', '#7aba58', '#a4d878'], 2); leaf(b, [67, 9], [76, 2 + t], [84, 7 + t], 3.4, ['#3f7a34', '#4f8a3c', '#7aba58', '#b0e084', '#dcf4b0']); leaf(b, [66, 9], [58, 1 + t], [50, 6 + t], 3.2, ['#3f7a34', '#4f8a3c', '#7aba58', '#b0e084', '#dcf4b0']);
      b.r(80, 9 + t, 2, 2, '#ffffff').dot(81, 10 + t, '#a4d4ec'); for (const x of [22, 38, 101, 118]) b.r(x, 16, 1, 3, '#5a9a44').r(x - 1, 15, 3, 1, '#8aca64');
    },
    (b, t) => {   // midsummer
      sky(b, DAY); b.ball(24, 5, 9, 3, ['#ffffff']).ball(32, 6, 7, 2, ['#eef6f8']); ridge(b, (x) => 11 + Math.sin(x / 21) * 2, '#7ab464', '#a8d47c'); ridge(b, (x) => 17 + Math.sin(x / 9), '#4f8e44', '#7ab85a'); const R = rng(22), C = ['#e8584a', '#f4c84a', '#b87ad0', '#ffffff', '#5a8ad8'];
      for (let i = 0; i < 26; i++) { const x = 2 + i * 5, y = 12 + ((R() * 6) | 0), c = C[(R() * 5) | 0], s = (i + t) % 3 === 0 ? 1 : 0; b.r(x + 1, y + 2, 1, H - y, '#3a7434').r(x + s, y, 3, 1, c).r(x + 1 + s, y - 1, 1, 3, c).dot(x + 1 + s, y, c === '#f4c84a' ? '#a8642a' : '#f8dc7a'); }
      for (const [x, y, c] of [[52, 5, '#f0883a'], [96, 7, '#ffffff']]) b.r(x - 2 + t, y - (t ? 1 : 0), 2, 3, c).r(x + 2 - t, y - (t ? 1 : 0), 2, 3, mix(c, INK, 0.2)).r(x + 1, y, 1, 3, INK);
    },
    (b, t) => {   // the last seed
      sky(b, ['#7a6a98', '#c08a90', '#eab888', '#f8dca0']); b.ball(104, 14, 7, 7, ['#f8c868', '#fff0b8']); ridge(b, (x) => 19 + Math.sin(x / 17) * 2, '#6a5a3c', '#a08850'); for (let x = 2; x < W; x += 4) b.line(x, 21, x + 2 + t, 15 + (x % 3), '#8a7444');
      limb(b, [[26, 24], [27, 12]], 0.8, 0.8, ['#5a7a3a', '#5a7a3a', '#7a9a4a', '#9aba5a'], 2); for (let a = 0; a < 6.28; a += 0.4) if (a > 1 || a < 0.1) b.line(27, 8, Math.round(27 + Math.cos(a) * 6), Math.round(8 + Math.sin(a) * 6), '#efe8dc').dot(Math.round(27 + Math.cos(a) * 6), Math.round(8 + Math.sin(a) * 6), '#ffffff'); b.r(26, 7, 3, 3, '#8a6a4a');
      for (const [x, y] of [[42, 7], [53, 12], [62, 4], [76, 9], [88, 5], [99, 11], [117, 6]]) { const X = x + t * 3, Y = y - t; b.r(X - 1, Y, 3, 1, '#ffffff').dot(X - 2, Y - 1, '#ffffff').dot(X + 2, Y - 1, '#ffffff').dot(X, Y - 1, '#efe8dc').r(X, Y + 1, 1, 2, '#6a4a34'); }
    },
  ],
  'The Clockwork Thief': [
    (b, t) => {   // noon, and it stays noon
      sky(b, ['#8a7a5a', '#b09a6a', '#d8c08a', '#ecdcae']); for (const [x, y, w, c] of [[2, 13, 15, '#8a5a44'], [18, 9, 13, '#a87a54'], [32, 14, 16, '#7a5a5a'], [84, 12, 14, '#a06a4a'], [99, 8, 14, '#7a6050'], [114, 13, 17, '#9a6a4e']]) { b.r(x, y, w, H - y, c).r(x, y, 1, H - y, mix(c, '#ffffff', 0.25)).r(x + w - 2, y, 2, H - y, mix(c, INK, 0.3)); for (let j = 0; j < 4; j++) b.r(x + j - 1, y - j, w + 2 - j * 2, 1, j ? '#6a3a34' : '#4a2a2a'); for (let k = x + 3; k < x + w - 3; k += 5) b.r(k, y + 4, 2, 3, '#f4dc8a').dot(k + 1, y + 4, '#a88a4a'); }
      b.r(56, 6, 20, 19, '#8a8078').r(56, 6, 2, 19, '#b4aaa0').r(73, 6, 3, 19, '#5e5650'); for (let j = 0; j < 6; j++) b.r(55 + j * 2, 5 - j, 22 - j * 4, 1, j % 2 ? '#4a5a6a' : '#5a6c7c'); b.ball(66, 14, 7, 7, ['#c8b888', '#f4ecd0', '#fffaf0']); for (let a = 0; a < 12; a++) b.dot(Math.round(66 + Math.sin(a * 0.5236) * 6), Math.round(14 - Math.cos(a * 0.5236) * 6), INK); b.r(66, 9, 1, 6, INK).r(65, 10, 1, 5, '#5a4a4a'); if (t) for (const [x, y] of [[40, 4], [45, 6], [90, 3]]) b.dots([[x - 1, y - 1], [x, y], [x + 1, y - 1]], INK); else for (const [x, y] of [[41, 4], [46, 5], [89, 4]]) b.r(x - 1, y, 3, 1, INK);
    },
    (b, t) => {   // inside the clock
      b.r(0, 0, W, H, '#241c20'); for (const [cx, cy, R, c, s] of [[20, 6, 13, '#8a5a2c', 0], [47, 18, 11, '#c8983a', 1], [72, 5, 10, '#6e6a72', 0], [104, 17, 15, '#a87432', 1], [126, 3, 9, '#7a7680', 0]]) { for (let y = -R - 2; y <= R + 2; y++) for (let x = -R - 2; x <= R + 2; x++) { const d = Math.hypot(x, y), a = Math.atan2(y, x) + (t ? 0.13 : 0) * (s ? 1 : -1), tooth = Math.sin(a * R * 1.05) > 0; if (d > R + (tooth ? 1.6 : -0.6) || (d > R * 0.42 && d < R * 0.72 && Math.abs(Math.sin(a * 2)) > 0.32)) continue; b.dot(cx + x, cy + y, d < 1.8 ? INK : d > R - 1.4 ? (x + y < 0 ? mix(c, '#ffffff', 0.4) : mix(c, INK, 0.35)) : c); } }
      glow(b, 81, 17, 24, 14, '#ffd070', 0.4); man(b, 76, 24, { coat: '#3f5a4a', hat: '#5a3a2a', step: 0 }); b.r(80, 15, 3, 4, '#fff0a8').r(80, 14, 3, 1, INK); 
    },
    (b, t) => {   // over the rooftops with the hours in a sack
      sky(b, NIGHT); stars(b, 26, 14, 21); b.ball(92, 9, 8, 8, ['#d8d0a8', '#f4ecc8', '#fffae0']); for (const [x, y, w] of [[-4, 18, 34], [32, 20, 30], [64, 19, 34], [102, 17, 34]]) { for (let j = 0; j < 7; j++) b.r(x + 6 - j, y + j, w - 12 + j * 2, 1, j ? '#2a2438' : '#5a5274'); b.r(x + 8, y - 4, 4, 5, '#2a2438').r(x + 7, y - 4, 6, 1, '#5a5274'); }
      man(b, 88 + t * 2, 19 - t, { coat: INK, legs: INK, skin: '#4a4258', hair: INK, hat: INK, step: 1 }); b.ball(82 + t * 2, 9 - t, 5, 4.5, ['#3a2c20', '#5a4430', '#7a6044']).dots([[80 + t * 2, 9 - t], [84 + t * 2, 7 - t]], '#f8dc7a'); glow(b, 45 + t * 2, 13, 9, 7, '#ffd070', 0.5); man(b, 40 + t * 2, 19, { coat: '#3f5a4a', hat: '#5a3a2a', step: 1 - t }); b.r(44 + t * 2, 12, 2, 3, '#ffe08a'); 
    },
  ],
  'Night at the Old Mill': [
    (b, t) => {   // the bet
      sky(b, ['#161a2c', '#20283c', '#2e3a4a']); b.ball(100, 7, 6, 6, ['#b8c0a8', '#dce4c8']); b.r(90, 8, 14, 1, '#20283c').r(98, 5, 12, 1, '#2e3a4a'); ridge(b, (x) => 20 - Math.max(0, 6 - Math.abs(x - 66) * 0.16), '#141a1c', '#3a4a40'); mill(b, 66, 16, t, '#3a3a48', '#6a6878'); for (const x of [18, 118]) { limb(b, [[x, 22], [x + 1, 12], [x - 3, 4]], 1, 0.6, ['#0c0e14', '#0c0e14', '#1a1e28', '#242a36'], 2); b.line(x, 13, x + 7, 7, '#0c0e14').line(x, 10, x - 7, 9, '#0c0e14'); }
      glow(b, 50, 17, 16, 8, '#ffd070', 0.4); [['#8a4a3a', 36], ['#4a6a8a', 42], ['#7a8a4a', 48]].forEach(([coat, x], i) => man(b, x, 23, { coat, step: (t + i) % 2 })); b.r(52, 15, 2, 2, '#fff0a8'); 
    },
    (b, t) => {   // something is behind them
      b.r(0, 0, W, H, '#141018'); for (let y = 0; y < H; y += 5) b.r(0, y, W, 1, '#221a22'); face(b, 34, 13, { coat: '#8a4a3a', dir: 1, brow: -1 }); face(b, 64, 14, { coat: '#4a6a8a', hair: '#c8843a', dir: 1, brow: -1 }); face(b, 94, 13, { coat: '#7a8a4a', hair: '#2a2024', dir: -1, brow: -1 });
      b.r(78, 18, 3, 7, '#f4ead0').r(79, 14 - t, 2, 4 + t, '#ffd46a'); glow(b, 79, 15, 56, 24, '#e89a4a', 0.3); for (const x of [8, 14, 118, 124]) if (t || x > 100) b.r(x, 5 + (x % 4), 3, 2, '#e84a3a').dot(x + 1, 5 + (x % 4), '#ffd46a');
    },
    (b, t) => {   // the millstone has other plans
      b.r(0, 0, W, H, '#241c20'); for (let x = 0; x < W; x += 13) b.r(x, 0, 2, 21, '#3a2c28').r(x, 0, 1, 21, '#54403a'); b.r(0, 21, W, 4, '#5a4030').r(0, 21, W, 1, '#8a6444'); b.ball(28 + t * 3, 11, 10.5, 10.5, ['#4a4848', '#6a6864', '#8e8a82', '#b4b0a4']).ball(28 + t * 3, 11, 3, 3, ['#1c1820']); for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * 0.5; b.line(Math.round(28 + t * 3 + Math.cos(a) * 4), Math.round(11 + Math.sin(a) * 4), Math.round(28 + t * 3 + Math.cos(a + 0.2) * 9), Math.round(11 + Math.sin(a + 0.2) * 9), '#4a4848'); } for (const y of [6, 12, 17]) b.r(8 - t * 2, y, 7, 1, '#6a5a50');
      [['#8a4a3a', 72, '#4a2f20'], ['#4a6a8a', 90, '#c8843a'], ['#7a8a4a', 106, '#2a2024']].forEach(([coat, x, hair], i) => { const X = x + t * 3; man(b, X, 21 - ((i + t) % 2), { coat, hair, step: 1 + ((i + t) % 2) }); b.line(X - 2, 14, X - 5, 10, coat).line(X + 3, 14, X + 6, 10, coat); }); b.dots([[50, 20], [53, 18], [57, 20], [46, 19]], '#b4b0a4');
    },
  ],
  'Salt and Sails': [
    (b, t) => {   // the wreck
      sky(b, DAY); sea(b, 13, ['#3f86a4', '#e4f4f4', '#6ab0c0'], t, 2); ridge(b, (x) => (x < 96 ? 17 + Math.sin(x / 12) : 17 + (x - 96) * 0.24), '#d8b87e', '#f4e0ac'); limb(b, [[34, 20], [58, 21], [84, 18]], 2.6, 1.6, ['#4a2c1c', '#6a4028', '#8a5a38', '#b07c50'], 3); for (let i = 0; i < 7; i++) { const x = 38 + i * 7; b.line(x, 19, x - 2, 10 + (i % 2), '#6a4028').line(x + 1, 19, x - 1, 10 + (i % 2), '#8a5a38'); } b.r(40, 14, 28, 2, '#a47048').r(40, 14, 28, 1, '#d0a070').line(76, 18, 82, 3, '#5a3824').line(77, 18, 83, 3, '#7a5034');
      man(b, 63, 20, { coat: '#c8584a', legs: '#3a4a6a', hair: '#2a2024', face: -1 }); b.line(59, 13, 57, t ? 12 : 9, '#6a4a34').r(55, t ? 12 : 8, 3, 2, '#8e8a92'); for (const [x, y] of [[14, 6], [22, 4]]) b.dots(t ? [[x, y], [x + 1, y + 1], [x + 2, y + 1], [x + 3, y + 1], [x + 4, y]] : [[x, y + 1], [x + 1, y], [x + 2, y + 1], [x + 3, y], [x + 4, y + 1]], '#ffffff');
    },
    (b, t) => {   // the storm
      sky(b, ['#1c2230', '#2a3240', '#3c4854']); if (t) { b.line(104, 0, 98, 6, '#fff8d8').line(98, 6, 103, 7, '#fff8d8').line(103, 7, 96, 15, '#fff8d8'); glow(b, 100, 7, 26, 14, '#c8d8f0', 0.5); } ridge(b, (x) => 15 + Math.sin(x / 8 + t) * 3, '#24485a', '#5a8a98'); ship(b, 58, 17 - t, 1, '#e8dcc0', t ? 3 : -2); ridge(b, (x) => 20 + Math.sin(x / 11 + 2 - t * 0.7) * 3.4, '#1c3a4c', '#a4c8d0'); for (let i = 0; i < 9; i++) b.r((i * 17 + t * 5) % W, 17 + ((i * 7) % 6), 3, 1, '#e4f4f4'); rain(b, '#7a90a0', t, 8);
    },
    (b, t) => {   // round the cape
      sky(b, DUSK, 17); b.ball(40, 15, 9, 9, ['#f8c060', '#ffe48a', '#fff4c0']); sea(b, 16, ['#5a4470', '#f8c070', '#c8705e'], t, 6); for (let y = 17; y < H; y++) b.r(40 - 7 + ((y * 3 + t * 2) % 5), y, 12 - (y % 3) * 2, 1, y % 2 ? '#ffe48a' : '#f0a45a'); for (let x = 92; x < W; x++) { const y = 17 - Math.round(Math.min(14, (x - 92) * 0.6 + Math.sin(x / 3))); b.r(x, y, 1, 18 - y, '#3a2c4a').dot(x, y, '#a8607a'); }
      ship(b, 66, 19 + t, 1, '#fff0d0'); for (const [x, y] of [[82, 6], [88, 9], [77, 4]]) b.dots([[x - 1, y - t], [x, y], [x + 1, y - t]], '#3a2c4a');
    },
  ],
};
// One frame of a film, by its row and column on the sheet.
export function filmBrush(row, col) { const b = new Brush(W, H); REELS[FILMS[row].name][Math.floor(col / F.frames)](b, col % F.frames); return b; }
export function drawFilm(c, X, Y, row, col) {
  if (ready(F.sheet)) c.drawImage(sheet(F.sheet).img, col * W, row * H, W, H, X, Y, W, H);
  else stamped(c, `film|${row}|${col}`, X, Y, W, H, (g, x, y) => filmBrush(row, col).paint(g, x, y));
}
// 317: the w x h px of a film that its poster shows, from its first frame of that shot.
export function drawPoster(c, X, Y, row, w, h) {
  const [shot, px, py] = FILMS[row].poster, col = shot * F.frames;
  if (ready(F.sheet)) c.drawImage(sheet(F.sheet).img, col * W + px, row * H + py, w, h, X, Y, w, h);
  else { c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip(); drawFilm(c, X - px, Y - py, row, col); c.restore(); }
}
export const drawScreen = (c, X, Y, row) => drawFilm(c, X, Y, row, filmFrame(performance.now()));

// ---- The great skeleton ----
const BONE = ['#8a7a5c', '#b8a884', '#ded2b0', '#f6f0dc'], FAR = ['#6a5c46', '#84745a', '#988868', '#a89878'], OAK = ['#3a2418', '#5c3a24', '#8a5a32', '#b07a48'], BRASS = '#c9a35a';
// The beast of the dig site, whole and on its feet: a horned skull on a raised neck, a cage of ribs, a long tail.
export function bonesBrush() {
  const b = new Brush(B.w, B.h);
  const back = (x) => (x < 26 ? 21 - (26 - x) * 0.95 : 21 - Math.sin(((x - 26) / 30) * 3.1) * 4 + Math.max(0, x - 56) * 0.62);
  const leg = (pts, tones) => { limb(b, pts, 1.7, 1, tones, 4); for (const [x, y] of pts.slice(1, -1)) b.r(x - 1, y - 1, 4, 3, tones[2]).r(x - 1, y - 1, 3, 1, tones[3]); const [x, y] = pts.at(-1); b.r(x - 4, y, 7, 2, tones[2]).r(x - 4, y, 7, 1, tones[3]).dot(x - 4, y + 1, tones[0]).dot(x - 2, y + 1, tones[0]); };
  leg([[33, 24], [36, 33], [33, 41], [35, 49]], FAR); leg([[56, 23], [61, 32], [56, 40], [59, 49]], FAR);
  for (let i = 0; i < 5; i++) {   // the ribs: hung from the back, bowed out, in again at the breastbone
    const x = 34 + i * 4.6, y = back(x) + 2, h = 17 - Math.abs(i - 1) * 0.9;
    for (let j = 0; j < h; j++) { const k = j / h, X = Math.round(x + Math.sin(k * 3.1) * 2.2 - k * 2.5); b.dot(X, Math.round(y + j), BONE[k < 0.55 ? 3 : 2]).dot(X + 1, Math.round(y + j), BONE[1]); }
  }
  b.line(30, 37, 48, 35, BONE[2]).line(30, 38, 48, 36, BONE[0]);
  for (let x = 74; x >= 17; x -= x > 60 ? 3 : 4) {   // the backbone, tail to neck, a spine on each
    const y = Math.round(back(x)), big = x < 58 ? 1 : 0;
    b.r(x, y, 3 + big, 2 + big, BONE[1]).r(x, y, 2 + big, 1 + big, BONE[2]).r(x, y, 2 + big, 1, BONE[3]).dot(x + 2 + big, y + 1, BONE[0]);
    if (x < 66) b.r(x + 1, y - 2 - big, 1 + big, 2 + big, BONE[2]).dot(x + 1, y - 2 - big, BONE[3]);
  }
  b.ball(55, 22, 5, 4, BONE).ball(55, 22, 1.6, 1.4, [FAR[0]]).ball(32, 24, 3.4, 4.6, BONE);   // hip and shoulder
  leg([[31, 26], [27, 34], [31, 41], [29, 51]], BONE); leg([[55, 24], [51, 34], [57, 41], [54, 51]], BONE);
  limb(b, [[17, 15], [11, 18], [5, 18]], 1.5, 1.1, BONE, 6);   // the jaw, open
  b.ball(15, 9, 6.4, 5.6, BONE); limb(b, [[12, 11], [4, 12]], 3.2, 2, BONE, 5); b.dot(3, 11, FAR[0]).dot(4, 11, FAR[0]);
  b.ball(14, 8, 2.2, 2, ['#33261a', '#4a3826']).ball(19, 10, 1, 1.6, ['#5a4630']).line(17, 4, 25, 2, BONE[3]).line(17, 5, 25, 3, BONE[1]);
  for (let x = 4; x < 12; x += 2) b.r(x, 14, 1, 2, '#fffdf4').dot(x + 1, 16, '#fffdf4');
  b.outline(0.42);
  for (const [x, y] of [[41, 21], [66, 30]]) b.r(x, y, 1, 54 - y, BRASS).dot(x, y, '#f4d27a');   // the rods that hold it up
  b.r(6, 53, 68, 1, OAK[3]).r(5, 54, 70, 4, OAK[2]).r(5, 55, 70, 1, OAK[1]).r(5, 58, 70, 2, OAK[0]).r(5, 54, 1, 4, OAK[3]).r(74, 54, 1, 5, OAK[0]); b.r(33, 55, 14, 3, BRASS).r(33, 55, 14, 1, '#f4d27a').r(35, 56, 9, 1, '#6a5028');
  return b;
}
export function drawBones(c, X, Y) {
  if (ready(B.sheet)) c.drawImage(sheet(B.sheet).img, 0, 0, B.w, B.h, X, Y, B.w, B.h);
  else stamped(c, 'bones', X, Y, B.w, B.h, (g, x, y) => bonesBrush().paint(g, x, y));
}

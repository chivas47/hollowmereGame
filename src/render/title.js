// v271 (roadmap 89b): the title screen's living valley at dawn, in the season of the farm you last played. 436: the land
// (hills, wood, farmhouse, field) is one picture painted from the game's own sheets by tools/title_art.mjs; the sky, the
// clouds, the birds, the smoke and what falls through the air move, and are drawn here. Only light imports: the title
// shows before the game has loaded.
import { r } from './pixel.js';
import { TITLE_ART } from '../data/titleArt.js';

const SKY = ['#26365c', '#34456c', '#47587e', '#63698f', '#85759a', '#a97f95', '#cb8c84', '#e6a079', '#f4b878', '#fbd08c'];
const AIR = { Spring: '#f6c4d2', Summer: '#fff3a0', Autumn: '#e0702a', Winter: '#ffffff' };
const CLOUDS = [[20, .07, 46], [150, .17, 34], [270, .05, 58], [390, .13, 40]];   // x, how far down the sky, width
const BIRDS = [[0, .24, 1], [9, .27, 1], [140, .15, .8], [260, .3, 1.15]];
const PUFF = [[0, .34, .5], [.2, .7, .8], [.42, 1, 1], [.66, .62, .75], [.86, .36, .45]];   // a cloud's bumps: across, how high, how wide

// The screen in scene pixels: whole steps of zoom, so a pixel is a square wherever it is. Taller than wide: the farmhouse
// in the middle with the buttons above it; else it stands right of them. horizon: px from the top.
export function titleLayout(w, h) {
  const shape = w <= h ? 'tall' : 'wide', art = TITLE_ART.shapes[shape];
  const zoom = Math.max(2, Math.round(h / (shape === 'tall' ? 290 : 255)), Math.ceil(w / art.w)), W = Math.ceil(w / zoom), H = Math.ceil(h / zoom);
  return { shape, zoom, w: W, h: H, horizon: Math.max(H - art.down, Math.round(H * (shape === 'tall' ? 0.62 : 0.53))) };
}

const pictures = {};
function picture(season, shape) {
  const name = `title-${season.toLowerCase()}-${shape}`;
  if (!pictures[name]) { const img = pictures[name] = new Image(); img.src = `${new URL('../../assets/sprites/', import.meta.url).href}${name}.png?v=${TITLE_ART.rev}`; }
  return pictures[name];
}
// A cloud as rows of pixels: round bumps on a flat foot, lit from the low sun.
function cloud(c, x, y, w) {
  const tall = w * 0.24;
  for (let i = 0; i < w; i++) {
    let up = 0;
    for (const [at, high, wide] of PUFF) { const d = (i / w - at - 0.07) / (wide * 0.24); if (d * d < 1) up = Math.max(up, Math.sqrt(1 - d * d) * high * tall); }
    const n = Math.round(up); if (n < 1) continue;
    r(c, x + i, y - n, 1, n, '#e9c3bd'); r(c, x + i, y - n, 1, Math.ceil(n * 0.45), '#fbe6d6'); r(c, x + i, y - 1, 1, 1, '#c69aa8');
  }
}

// t: seconds since the screen opened; L: titleLayout().
export function drawTitleScene(c, t, season, L) {
  const art = TITLE_ART.shapes[L.shape], mid = Math.round(L.w / 2), base = L.horizon - 34, band = base / SKY.length;
  // dawn in bands, each stepping into the next in a checker, and the sun coming up behind the hills
  SKY.forEach((col, i) => r(c, 0, Math.floor(i * band), L.w, i === SKY.length - 1 ? L.h : Math.ceil(band) + 1, col));
  for (let i = 1; i < SKY.length; i++) { const y = Math.floor(i * band); for (let x = 0; x < L.w; x += 2) { r(c, x, y - 1, 1, 1, SKY[i]); r(c, x + 1, y, 1, 1, SKY[i - 1]); } }
  const sx = mid + Math.round(L.w * (L.shape === 'tall' ? 0.26 : 0.3)), sy = L.horizon - 66 - Math.round(Math.min(1, t / 40) * 18);
  for (const [rad, col] of [[20, 'rgba(255,222,150,.14)'], [15, 'rgba(255,226,160,.22)'], [10, '#ffe7a6']]) for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y)); r(c, sx - w, sy + y, w * 2, 1, col); }
  for (const [x0, y, w] of CLOUDS) cloud(c, Math.round(((x0 + t * 3) % (L.w + 70)) - 65), Math.round(12 + y * base), w);
  for (const [x0, y, v] of BIRDS) {
    const x = Math.round(((x0 + t * 14 * v) % (L.w + 20)) - 10), Y = Math.round(y * base), up = Math.floor(t * 6 + x0) % 2;
    r(c, x - 2, Y + up, 2, 1, '#2a2430'); r(c, x, Y + 1 - up, 1, 1, '#2a2430'); r(c, x + 1, Y + up, 2, 1, '#2a2430');
  }
  // the land; a screen taller than it is painted goes on in its last row
  const img = picture(season, L.shape), top = L.horizon - art.up, left = mid - art.w / 2;
  if (!img.complete || !img.naturalWidth) return;
  c.drawImage(img, left, top);
  const [hx, hy] = art.smoke;
  for (let i = 0; i < 7; i++) {
    const k = (t * 0.22 + i / 7) % 1, s = 2 + Math.round(k * 3);
    r(c, Math.round(mid + hx + Math.sin(k * 6 + i) * 2 + k * 10 - s / 2), Math.round(L.horizon + hy - 2 - k * 34), s, s, `rgba(232,226,230,${(0.6 * (1 - k)).toFixed(2)})`);
  }
  // the season in the air: petals, fireflies, leaves, snow
  const many = Math.round(L.w / (season === 'Winter' ? 5 : 11)), col = AIR[season];
  for (let i = 0; i < many; i++) {
    const snow = season === 'Winter', x = Math.round((i * 53.7 + Math.sin(t + i) * 6 + t * (snow ? 2 : 8)) % L.w), y = Math.round((i * 91.3 + t * (snow ? 11 : 7)) % L.h);
    if (season === 'Summer') { if (y > L.horizon) r(c, x, y, 1, 1, Math.floor(t * 3 + i) % 3 ? col : 'rgba(255,243,160,.35)'); }
    else if (snow) r(c, x, y, 1, 1, col);
    else { const turn = Math.floor(t * 3 + i) % 2; r(c, x, y, turn ? 2 : 1, turn ? 1 : 2, col); }
  }
}

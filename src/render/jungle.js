// 275: what grows between the island's great palms, on isle.png with the rest of its art (render/isle.js): real plants of
// many sizes, each larger than its tile, so the jungle is one thick mass and never a row of copies. growthOf() says
// which stands on a tile: tall ones deep in, low ones where you walk past, palms and scrub out on the sand.
import { leaf, limb } from './shapes.js';
import { rng } from '../core/random.js';
import { TILE } from '../data/tiles.js';

const DEEP = ['#0f3226', '#174633', '#1f5a3a', '#2b6d42', '#3b7f4a'], GREEN = ['#174633', '#1f6038', '#2f8044', '#4aa152', '#86c968'], WARM = ['#24542e', '#3a7434', '#5a963e', '#83b850', '#c0dc7c'];
const DRY = ['#4e4a2a', '#6e6636', '#948744', '#b5a65a', '#dccf8a'], BARK = ['#3a2a1c', '#5e4630', '#86684a', '#ac8c66'], STALK = ['#24542e', '#4a7a3a', '#7ba452', '#a8c870'];
// name: [w, h, tones to draw it in, drawing]. Its foot is the middle of its last row but one.
const fern = (n, reach, seed, tones) => (b) => {
  const cx = b.w / 2, y = b.h - 3, R = rng(seed), dark = [DEEP[0], DEEP[0], DEEP[1], DEEP[2], DEEP[3]], at = Array.from({ length: n }, (_, i) => (i / (n - 1)) * 2 - 1);
  for (const [i, k] of [...at.entries()].sort(([a], [c]) => (c % 2) - (a % 2))) {   // every other frond behind, in shade
    const up = Math.sqrt(1 - k * k * 0.75), tip = y - (b.h - 7) * (up - 0.42 * Math.abs(k)) - R() * 2;
    leaf(b, [cx + k, y], [cx + k * reach * 0.62, y - (b.h - 3) * up * 1.05], [cx + k * reach + (k ? 0 : R() * 4 - 2), tip], 2.1, i % 2 ? dark : tones, { split: 4, deep: 0.1, full: 0.4 });
  }
};
export const PLANTS = {
  fern1: [34, 23, fern(7, 15, 3, GREEN)], fern2: [38, 28, fern(9, 17, 8, WARM)], fern3: [30, 19, fern(7, 13, 5, WARM)],
  banana1: [38, 44, (b) => {
    limb(b, [[20, 41], [19, 28], [20, 18]], 2.6, 1.6, STALK, 3);
    leaf(b, [20, 22], [30, 10], [36, 24], 4.6, DEEP, { split: 9, deep: 0.5 }); leaf(b, [19, 22], [8, 12], [2, 27], 4.6, DEEP, { split: 9, deep: 0.5 });
    leaf(b, [19, 20], [12, 4], [2, 13], 5, GREEN, { split: 11, deep: 0.5 }); leaf(b, [20, 20], [28, 2], [36, 11], 5, GREEN, { split: 10, deep: 0.55 }); leaf(b, [20, 20], [17, 8], [22, 1], 4.4, WARM, { split: 13, deep: 0.6 });
    b.ball(24, 27, 2.6, 4, ['#6e7a2a', '#a8a83a', '#d8d05a', '#f0ec8c']).dot(24, 32, '#7a2a44').dot(24, 33, '#a83a58');
  }],
  banana2: [36, 38, (b) => {
    limb(b, [[17, 35], [18, 20]], 2.4, 1.6, STALK, 5); limb(b, [[23, 35], [24, 25]], 1.8, 1, STALK, 6);
    leaf(b, [18, 22], [8, 14], [2, 25], 4.4, DEEP, { split: 9 }); leaf(b, [24, 26], [31, 18], [34, 30], 3.8, DEEP, { split: 9 });
    leaf(b, [18, 21], [26, 4], [34, 13], 4.8, GREEN, { split: 11 }); leaf(b, [18, 21], [10, 2], [3, 9], 4.6, WARM, { split: 12 }); leaf(b, [18, 20], [19, 8], [15, 1], 3.8, GREEN, { split: 12 });
  }],
  ears: [32, 28, (b) => {
    const at = [[6, 13, 4.6, DEEP], [26, 12, 4.8, DEEP], [16, 7, 5.4, GREEN], [8, 20, 4.4, GREEN], [25, 20, 4.6, WARM], [16, 16, 4.4, WARM]];
    for (const [x, y] of at) b.line(16, 25, x, y, STALK[1]);
    for (const [x, y, w, t] of at) leaf(b, [x - 1, y - w], [x, y], [x + (x < 16 ? -3 : 3), y + w + 1], w, t, { full: 0.32 });
  }],
  monstera: [32, 27, (b) => {
    const at = [[7, 12, 5, DEEP, -5], [25, 11, 5, DEEP, 5], [16, 8, 5.4, GREEN, 0], [7, 20, 4.4, WARM, -4], [25, 20, 4.6, GREEN, 4]];
    for (const [x, y] of at) b.line(16, 24, x, y, STALK[0]);
    for (const [x, y, w, t, s] of at) leaf(b, [x - s * 0.4, y - w], [x, y], [x + s * 0.7, y + w], w, t, { split: 7, deep: 0.45, full: 0.35 });
  }],
  fan: [32, 30, (b) => {
    for (const [x, y, t] of [[9, 15, DEEP], [24, 13, DEEP], [16, 10, GREEN], [23, 21, WARM], [9, 22, GREEN]]) {
      b.line(16, 27, x, y, STALK[1]);
      for (let i = 0; i < 7; i++) { const a = -2.9 + i * 0.44, l = 8 - Math.abs(i - 3) * 0.5; leaf(b, [x, y], [x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.7], [x + Math.cos(a) * l, y + Math.sin(a) * l + 1], 1, t); }
    }
  }],
  torch: [28, 34, (b) => {   // tall red flowers over paddle leaves
    for (const [x, y, m, t] of [[4, 17, 6, DEEP], [24, 16, 22, DEEP], [8, 8, 9, GREEN], [21, 9, 19, WARM]]) leaf(b, [14, 31], [m, y - 1], [x, y], 3.4, t, { split: 14, deep: 0.65 });
    for (const [x, y] of [[11, 3], [18, 6], [24, 12]]) { b.line(14, 30, x, y + 6, STALK[2]); for (let i = 0; i < 4; i++) b.r(x - 2 + (i % 2) * 2, y + i * 2, 3, 2, i % 2 ? '#b02a34' : '#e04a3e').dot(x - 2 + (i % 2) * 4, y + i * 2, '#f8c04a'); }
  }],
  bloom: [30, 24, (b) => {
    b.leaves([[8, 15, 6.6], [22, 15, 6.6], [15, 9, 7.6], [15, 17, 6]], [DEEP[0], DEEP[1], GREEN[1], GREEN[2], GREEN[3]], 21);
    for (const [x, y] of [[6, 12], [12, 5], [20, 8], [25, 14], [15, 14], [9, 19], [20, 18]]) b.r(x - 1, y, 3, 1, '#e4588c').r(x, y - 1, 1, 3, '#f486ae').dot(x, y, '#ffe07a');
  }],
  thicket: [30, 28, (b) => {
    b.leaves([[8, 17, 7], [22, 18, 6.6], [15, 10, 8.4], [11, 20, 5], [20, 13, 6]], [DEEP[0], DEEP[1], DEEP[2], GREEN[1], GREEN[2]], 37);
    leaf(b, [15, 25], [9, 16], [4, 21], 2, WARM, { split: 5, deep: 0.2 }); leaf(b, [15, 25], [21, 15], [27, 21], 2, WARM, { split: 5, deep: 0.2 });
    b.line(6, 14, 4, 23, GREEN[3]).line(24, 12, 26, 22, GREEN[2]);
  }],
  beachpalm1: [46, 50, (b) => palm(b, [[25, 47], [22, 36], [17, 24], [18, 15]], GREEN, 3)], beachpalm2: [44, 42, (b) => palm(b, [[18, 39], [20, 30], [25, 21], [24, 14]], WARM, 6)],
  seagrape: [28, 19, (b) => {
    b.leaves([[8, 12, 5], [20, 12, 5], [14, 8, 6]], [GREEN[0], GREEN[1], WARM[1], WARM[2], WARM[3]], 13);
    b.dots([[7, 13], [8, 14], [7, 15], [19, 13], [20, 14], [19, 15]], '#7a3a6a').dots([[7, 12], [19, 12]], '#a85a90');
  }],
  drypalm1: [46, 50, (b) => palm(b, [[25, 47], [22, 36], [17, 24], [18, 15]], DRY, 9)], drypalm2: [44, 42, (b) => palm(b, [[18, 39], [20, 30], [25, 21], [24, 14]], DRY, 12)],
  scrub: [28, 20, (b) => {
    for (const [x, y] of [[3, 9], [8, 4], [14, 2], [20, 4], [25, 9], [6, 14], [22, 14]]) b.line(14, 17, x, y, BARK[1]).line(15, 17, x + 1, y, BARK[2]);
    b.leaves([[5, 9, 3.2], [10, 5, 3.4], [17, 4, 3.4], [23, 9, 3.2], [14, 10, 4]], [DRY[0], DRY[1], DRY[2], DRY[3]], 7);
  }],
};
// A palm by itself: a ringed trunk that leans, a full head of fronds, nuts at the heart of it.
function palm(b, pts, t, seed) {
  limb(b, pts, 2.6, 1.6, BARK, seed);
  const [cx, cy] = pts.at(-1), dark = [t[0], t[0], t[1], t[2], t[2]];
  for (let y = Math.ceil(cy) + 3; y < b.h - 3; y += 3) { const s = pts.length - 1, k = Math.max(0, Math.min(s - 0.01, ((pts[0][1] - y) / (pts[0][1] - cy)) * s)), i = Math.floor(k), x = Math.round(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * (k - i)); b.r(x - 1, y, 3, 1, BARK[0]); }
  const w = 17, F = { split: 5, deep: 0.25, full: 0.4 };
  for (const [a, h, m] of [[-0.95, 14, -4], [0.95, 14, -4], [-0.5, 16, 0], [0.55, 17, 0]]) leaf(b, [cx, cy], [cx + a * w * 0.7, cy + m], [cx + a * w, cy + h], 3, dark, F);
  for (const [a, h, m] of [[-1.02, 5, -11], [1.05, 5, -11], [-0.62, -9, -13], [0.7, -10, -13], [0.05, -13, -7]]) leaf(b, [cx, cy], [cx + a * w * 0.55, cy + m], [cx + a * w, cy + h], 3.2, t, F);
  b.ball(cx - 2, cy + 3, 2.2, 2.4, ['#4e3018', '#7a4e28', '#a87440']).ball(cx + 2, cy + 4, 2.2, 2.4, ['#4e3018', '#7a4e28', '#a87440']);
}
const LOW = ['fern1', 'fern2', 'ears', 'fern3', 'monstera', 'bloom', 'fan', 'torch', 'fern2'], TALL = ['banana1', 'thicket', 'fan', 'banana2', 'ears', 'torch', 'thicket', 'monstera'], CLUMP = ['fern1', 'fern3', 'bloom'];   // CLUMP: out on the grass
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]], green = (t) => t === undefined || t === TILE.tree || t === TILE.fallsCliff;
// Standing by itself (a palm on the beach, a clump in a clearing): sorted among everyone alone, with its own shadow.
export const lone = (map, x, y) => !!map.dry || AROUND.filter(([a, b]) => green(map.grid[y + b]?.[x + a])).length < 2;
// The plant on a tree tile of a warm map: { name, dx, flip }. Low where somebody can stand behind it, so nobody is lost
// in the leaves; tall further in.
export function growthOf(map, x, y) {
  const R = rng(x * 7919 + y * 104729 + 17), at = (a, b) => map.grid[y + b]?.[x + a], sand = AROUND.filter(([a, b]) => at(a, b) === TILE.sand).length;
  R(); R();
  const pick = (l) => l[(Math.floor(R() * l.length) + x * 3 + y * 5) % l.length], open = !green(at(0, -1));
  const name = map.dry ? pick(['drypalm1', 'scrub', 'drypalm2']) : lone(map, x, y) ? (sand > 1 ? pick(['beachpalm1', 'beachpalm2', 'seagrape', 'beachpalm1']) : pick(CLUMP)) : sand > 1 ? pick(['seagrape', 'fern1', 'fan', 'bloom']) : open ? pick(LOW) : pick(TALL);
  return { name, dx: Math.floor(R() * 5) - 2, flip: R() < 0.5 };
}

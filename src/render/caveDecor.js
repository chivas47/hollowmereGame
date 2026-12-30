// Roadmap 161: the small things that make each cave band its own place (data/caveMood.js says which go where).
// Painted once into the floor's cached background (render/renderer.js paint), so they cost nothing a frame:
//   FLOOR  lying on a plain floor tile (roots, puddles, bones, crystals...)
//   HANG   hanging from the rock face into the top of the floor tile under a wall (roots, icicles, cobwebs...)
//   drawTallRock  a mined rock washed with the band's colour and given its touch (moss, rime, glowing cracks...)
// Each piece is placed by the tile's own seed, so a tile repainted in place draws the same piece again.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { rng } from '../core/random.js';
import { FLOOR_PATCH, patchAt, tileShade } from '../data/caveFloor.js';   // roadmap 166
import { moodOf, rockOf, decorAt, tileRoll } from '../data/caveMood.js';
import { ROCKS } from '../data/minerals.js';
import { ROCK_SIZE, ROCK_BODY, WALL_FACE } from '../data/caveHeight.js';   // roadmap 190
import { TILE } from '../data/tiles.js';

const px = (g, X, Y, pts, c) => { for (const [a, b] of pts) r(g, X + a, Y + b, 1, 1, c); };
// A wandering line of pixels from (x, y), steps chosen by R.
function wander(g, X, Y, R, x, y, n, c, dx = [1, 1, 0], dy = [0, 0, 1, -1]) {
  for (let i = 0; i < n; i++) { r(g, X + x, Y + y, 1, 1, c); x = Math.max(0, Math.min(15, x + dx[Math.floor(R() * dx.length)])); y = Math.max(0, Math.min(15, y + dy[Math.floor(R() * dy.length)])); }
  return [x, y];
}

export const FLOOR = {
  rootlet(g, X, Y, R) {   // a thin root across the soil, a lit knot and a side shoot
    const [ex, ey] = wander(g, X, Y, R, 1 + (R() * 4 | 0), 4 + (R() * 8 | 0), 9 + (R() * 4 | 0), '#7a5430');
    r(g, X + ex, Y + ey, 1, 1, '#b08450');
    wander(g, X, Y, R, 6 + (R() * 4 | 0), 6 + (R() * 4 | 0), 4, '#6a4828', [0, 1], [1, 1, 0]);
  },
  mushroom(g, X, Y, R) {   // two or three pale caps with glowing gills
    const n = 2 + (R() < 0.5), cap = R() < 0.5 ? ['#d8c8a0', '#a8e0c8'] : ['#e8a060', '#ffd8a0'];
    for (let i = 0; i < n; i++) {
      const x = 3 + (R() * 9 | 0), y = 6 + (R() * 6 | 0), h = 2 + (R() * 2 | 0);
      r(g, X + x, Y + y + 1, 3, 1, 'rgba(0,0,0,.3)'); r(g, X + x + 1, Y + y - h + 1, 1, h, '#e8e0d0');
      r(g, X + x, Y + y - h, 3, 1, cap[0]); r(g, X + x + 1, Y + y - h - 1, 1, 1, cap[0]); r(g, X + x, Y + y - h + 1, 3, 1, cap[1]);
    }
  },
  leaves(g, X, Y, R) {   // dry leaves blown down a shaft
    for (let i = 0; i < 4; i++) { const x = 1 + (R() * 12 | 0), y = 2 + (R() * 12 | 0), c = ['#8a5a28', '#a06a30', '#6a4a24'][i % 3]; r(g, X + x, Y + y, 2, 1, c); r(g, X + x + 1, Y + y + 1, 1, 1, c); }
  },
  pebbles(g, X, Y, R) {
    for (let i = 0; i < 3; i++) { const x = 2 + (R() * 11 | 0), y = 3 + (R() * 10 | 0); r(g, X + x, Y + y, 2, 1, 'rgba(255,255,255,.22)'); r(g, X + x, Y + y + 1, 2, 1, 'rgba(0,0,0,.4)'); }
  },
  puddle(g, X, Y, R) {   // still water in a dip, a cold glint
    const x = 2 + (R() * 3 | 0), y = 4 + (R() * 5 | 0), w = 8 + (R() * 3 | 0);
    r(g, X + x + 1, Y + y, w - 2, 1, '#1a2c30'); r(g, X + x, Y + y + 1, w, 3, '#1e3438'); r(g, X + x + 1, Y + y + 4, w - 2, 1, '#1a2c30');
    r(g, X + x + 1, Y + y + 1, w - 2, 1, '#2c4c52'); r(g, X + x + 2, Y + y + 2, 2, 1, '#8ab8c0'); r(g, X + x + w - 3, Y + y + 3, 1, 1, '#4a7078');
  },
  glowalgae(g, X, Y, R) {   // roadmap 168: a slick of algae that glows blue-green in the dark
    const cx = 4 + (R() * 7 | 0), cy = 4 + (R() * 7 | 0);
    for (let i = 0; i < 10; i++) r(g, X + cx + (R() * 7 | 0) - 3, Y + cy + (R() * 4 | 0) - 1, 2, 1, i % 3 ? '#1e4a48' : '#2e6a64');
    for (let i = 0; i < 4; i++) r(g, X + cx + (R() * 6 | 0) - 2, Y + cy + (R() * 3 | 0) - 1, 1, 1, i % 2 ? '#7ae8d8' : '#b8fff0');
  },
  sunshaft(g, X, Y, R) {   // roadmap 168: daylight through a crack far above, a pale pool on the sand, dust in it
    r(g, X + 3, Y + 5, 10, 7, 'rgba(255,236,190,.10)'); r(g, X + 2, Y + 7, 12, 3, 'rgba(255,236,190,.08)'); r(g, X + 5, Y + 6, 6, 5, 'rgba(255,244,214,.14)');
    for (let i = 0; i < 3; i++) r(g, X + 4 + (R() * 8 | 0), Y + 5 + (R() * 6 | 0), 1, 1, 'rgba(255,250,230,.5)');
  },
  algae(g, X, Y, R) {   // a slick of green slime
    const cx = 4 + (R() * 7 | 0), cy = 4 + (R() * 7 | 0);
    for (let i = 0; i < 9; i++) r(g, X + cx + (R() * 6 | 0) - 2, Y + cy + (R() * 4 | 0) - 1, 2, 1, i % 3 ? '#3a5a30' : '#5a8040');
    r(g, X + cx, Y + cy, 1, 1, '#88b060');
  },
  shells(g, X, Y, R) {   // pale snail shells on the wet stone
    for (let i = 0; i < 2; i++) { const x = 2 + (R() * 11 | 0), y = 3 + (R() * 10 | 0); r(g, X + x, Y + y, 3, 2, '#c8b8a0'); r(g, X + x + 1, Y + y, 1, 1, '#8a7a68'); r(g, X + x, Y + y + 2, 3, 1, 'rgba(0,0,0,.3)'); }
  },
  rimeflower(g, X, Y, R) {   // a star of rime on the stone
    const x = 3 + (R() * 9 | 0), y = 3 + (R() * 9 | 0);
    px(g, X, Y, [[x, y], [x - 2, y], [x + 2, y], [x, y - 2], [x, y + 2], [x - 1, y - 1], [x + 1, y + 1], [x + 1, y - 1], [x - 1, y + 1]], '#d8ecf8');
    r(g, X + x, Y + y, 1, 1, '#ffffff');
  },
  snowdrift(g, X, Y, R) {   // snow blown into a heap against nothing
    const x = 2 + (R() * 5 | 0), y = 7 + (R() * 4 | 0);
    r(g, X + x + 2, Y + y, 5, 1, '#e8f2fa'); r(g, X + x, Y + y + 1, 9, 2, '#d0e2f0'); r(g, X + x + 1, Y + y + 3, 7, 1, '#a8c0d4');
    r(g, X + x + 3, Y + y, 2, 1, '#ffffff');
  },
  iceshard(g, X, Y, R) {   // a chunk of fallen ice
    const x = 4 + (R() * 7 | 0), y = 6 + (R() * 5 | 0);
    r(g, X + x, Y + y + 3, 5, 1, 'rgba(0,0,0,.3)'); r(g, X + x, Y + y, 4, 3, '#9ac0d8'); r(g, X + x + 1, Y + y - 1, 2, 1, '#c8e0f0'); r(g, X + x + 1, Y + y, 1, 1, '#ffffff'); r(g, X + x + 3, Y + y + 1, 1, 2, '#6a90a8');
  },
  bones(g, X, Y, R) {   // a long bone and a rib or two
    const x = 2 + (R() * 6 | 0), y = 4 + (R() * 8 | 0);
    r(g, X + x, Y + y + 1, 7, 1, 'rgba(0,0,0,.3)'); r(g, X + x + 1, Y + y, 5, 1, '#d8d0bc'); px(g, X, Y, [[x, y - 1], [x, y + 1], [x + 6, y - 1], [x + 6, y + 1]], '#e8e2d0');
    const a = 3 + (R() * 9 | 0), b = 2 + (R() * 4 | 0);
    px(g, X, Y, [[a, b], [a + 1, b + 1], [a + 2, b + 1], [a + 3, b]], '#c8c0aa');
  },
  skull(g, X, Y, R) {
    const x = 4 + (R() * 7 | 0), y = 5 + (R() * 6 | 0);
    r(g, X + x, Y + y + 5, 6, 1, 'rgba(0,0,0,.35)'); r(g, X + x, Y + y, 6, 4, '#ddd6c2'); r(g, X + x + 1, Y + y - 1, 4, 1, '#ece6d4'); r(g, X + x + 1, Y + y + 4, 4, 1, '#c0b8a2');
    r(g, X + x + 1, Y + y + 1, 1, 2, '#2a2420'); r(g, X + x + 4, Y + y + 1, 1, 2, '#2a2420'); r(g, X + x + 2, Y + y + 3, 2, 1, '#6a6052');
  },
  urn(g, X, Y, R) {   // a broken clay urn, its shards round it
    const x = 4 + (R() * 6 | 0), y = 4 + (R() * 5 | 0);
    r(g, X + x, Y + y + 7, 7, 1, 'rgba(0,0,0,.35)'); r(g, X + x + 1, Y + y + 2, 5, 5, '#8a5a3a'); r(g, X + x + 2, Y + y, 3, 2, '#7a4e32'); r(g, X + x + 1, Y + y + 2, 1, 5, '#a8704a');
    r(g, X + x + 3, Y + y + 3, 2, 2, '#3a2418'); px(g, X, Y, [[x - 2, y + 6], [x + 8, y + 5], [x + 7, y + 7]], '#8a5a3a');
  },
  candle(g, X, Y, R) {   // a burnt-down candle in a pool of old wax
    const x = 5 + (R() * 6 | 0), y = 6 + (R() * 5 | 0);
    r(g, X + x - 1, Y + y + 4, 5, 1, '#c8c0a8'); r(g, X + x, Y + y, 3, 4, '#e8e0c8'); r(g, X + x, Y + y, 1, 4, '#fff8e8'); r(g, X + x + 1, Y + y - 1, 1, 1, '#2a2420');
  },
  emberCrack(g, X, Y, R) {   // a crack with heat glowing up through it
    let x = 1 + (R() * 5 | 0), y = 3 + (R() * 9 | 0);
    for (let i = 0; i < 10; i++) {
      r(g, X + x, Y + y, 1, 1, i % 4 === 2 ? '#ffd060' : '#e05a18'); r(g, X + x, Y + y + 1, 1, 1, 'rgba(255,120,30,.25)');
      x = Math.min(15, x + 1); y = Math.max(1, Math.min(14, y + [0, 0, 1, -1][R() * 4 | 0]));
    }
  },
  obsidian(g, X, Y, R) {   // a black glassy shard, a hard glint
    const x = 4 + (R() * 7 | 0), y = 5 + (R() * 6 | 0);
    r(g, X + x, Y + y + 3, 5, 1, 'rgba(0,0,0,.35)'); r(g, X + x, Y + y + 1, 4, 2, '#141018'); r(g, X + x + 1, Y + y, 2, 1, '#1e1a26'); r(g, X + x + 1, Y + y + 1, 1, 1, '#8a80a8');
  },
  cinders(g, X, Y, R) {
    for (let i = 0; i < 5; i++) { const x = 1 + (R() * 14 | 0), y = 2 + (R() * 12 | 0); r(g, X + x, Y + y, 1, 1, i < 2 ? '#e86a20' : '#2a1e1a'); }
  },
  crystals(g, X, Y, R) {   // a cluster of crystal points
    const x = 4 + (R() * 6 | 0), y = 9 + (R() * 3 | 0), [c, l, d] = R() < 0.6 ? ['#9a7ae0', '#d8c8ff', '#5a3ea8'] : ['#5ab8d8', '#c8f0ff', '#2a6a88'];
    r(g, X + x - 1, Y + y + 1, 8, 1, 'rgba(0,0,0,.35)');
    [[0, 4], [2, 6], [4, 3], [5, 2]].forEach(([dx, h]) => { r(g, X + x + dx, Y + y - h, 2, h, c); r(g, X + x + dx, Y + y - h, 1, h, l); r(g, X + x + dx + 1, Y + y - 1, 1, 1, d); });
    r(g, X + x + 2, Y + y - 6, 1, 1, '#ffffff');
  },
  geode(g, X, Y, R) {   // a split geode, its hollow lined with points
    const x = 4 + (R() * 6 | 0), y = 6 + (R() * 5 | 0);
    r(g, X + x, Y + y + 5, 7, 1, 'rgba(0,0,0,.35)'); r(g, X + x, Y + y, 7, 5, '#6a6278'); r(g, X + x + 1, Y + y + 1, 5, 3, '#3a2a5a');
    px(g, X, Y, [[x + 2, y + 1], [x + 4, y + 2], [x + 3, y + 3]], '#c8a8ff'); r(g, X + x, Y + y, 7, 1, '#8a8298');
  },
  glitter(g, X, Y, R) {   // crystal grit catching the light
    for (let i = 0; i < 6; i++) r(g, X + 1 + (R() * 14 | 0), Y + 1 + (R() * 14 | 0), 1, 1, ['#c8b0ff', '#a8e8ff', '#ffffff'][i % 3]);
  },
  sandripple(g, X, Y, R) {   // wind ripples across a drift of sand
    const y0 = 3 + (R() * 6 | 0);
    for (let k = 0; k < 2; k++) for (let x = 1; x < 15; x++) { const y = y0 + k * 5 + ((x >> 2) % 2); r(g, X + x, Y + y, 1, 1, '#a88a5a'); r(g, X + x, Y + y + 1, 1, 1, 'rgba(255,230,180,.25)'); }
  },
  bleached(g, X, Y, R) {   // a sun-bleached horned skull half sunk in sand
    const x = 3 + (R() * 6 | 0), y = 6 + (R() * 5 | 0);
    r(g, X + x, Y + y + 4, 8, 1, '#8a6a44'); r(g, X + x + 2, Y + y, 4, 4, '#f0e8d4'); px(g, X, Y, [[x, y - 1], [x + 1, y], [x + 7, y - 1], [x + 6, y]], '#e0d8c4');
    r(g, X + x + 2, Y + y + 1, 1, 1, '#3a2a1a'); r(g, X + x + 5, Y + y + 1, 1, 1, '#3a2a1a');
  },
  shards(g, X, Y, R) {   // painted pottery shards
    for (let i = 0; i < 3; i++) { const x = 2 + (R() * 11 | 0), y = 3 + (R() * 10 | 0); r(g, X + x, Y + y, 3, 2, '#a8603a'); r(g, X + x, Y + y, 3, 1, '#d8a870'); r(g, X + x + 1, Y + y + 1, 1, 1, '#3a5a6a'); r(g, X + x, Y + y + 2, 3, 1, 'rgba(0,0,0,.3)'); }
  },
  brokenTile(g, X, Y, R) {   // a paving slab cracked and lifted
    const x = 2 + (R() * 4 | 0), y = 3 + (R() * 4 | 0);
    r(g, X + x, Y + y, 9, 7, 'rgba(255,230,180,.12)'); r(g, X + x, Y + y + 7, 9, 1, 'rgba(0,0,0,.4)'); r(g, X + x + 9, Y + y, 1, 8, 'rgba(0,0,0,.3)');
    wander(g, X, Y, R, x + 2, y, 7, 'rgba(0,0,0,.5)', [0, 1], [1]);
  },
  veinline(g, X, Y, R) {   // a seam of umbrite, glowing violet
    let x = 1 + (R() * 3 | 0), y = 2 + (R() * 11 | 0);
    for (let i = 0; i < 12; i++) {
      r(g, X + x, Y + y, 1, 1, i % 3 ? '#8a5ad8' : '#d0b0ff'); if (i % 2) r(g, X + x, Y + y - 1, 1, 1, 'rgba(160,110,255,.25)');
      x = Math.min(15, x + 1); y = Math.max(1, Math.min(14, y + [0, 1, -1][R() * 3 | 0]));
    }
  },
  glowcap(g, X, Y, R) {   // a glowing violet fungus
    const x = 5 + (R() * 6 | 0), y = 7 + (R() * 5 | 0);
    r(g, X + x - 1, Y + y - 3, 5, 4, 'rgba(160,110,255,.15)'); r(g, X + x + 1, Y + y - 1, 1, 3, '#c8b8e0'); r(g, X + x, Y + y - 2, 3, 1, '#b890ff'); r(g, X + x + 1, Y + y - 3, 1, 1, '#e0c8ff');
  },
  masonry(g, X, Y, R) {   // a toppled block of carved stone, moss on top
    const x = 2 + (R() * 5 | 0), y = 4 + (R() * 5 | 0);
    r(g, X + x, Y + y + 6, 9, 1, 'rgba(0,0,0,.4)'); r(g, X + x, Y + y, 8, 6, '#5a6058'); r(g, X + x, Y + y, 8, 1, '#7a8078'); r(g, X + x + 7, Y + y, 1, 6, '#40463e');
    r(g, X + x + 2, Y + y + 2, 4, 2, '#4a5048'); r(g, X + x + 1, Y + y, 3, 1, '#4a7048');
  },
  dust(g, X, Y, R) {   // 204: grave dust swept into a drift, a dropped coin in some
    const x = 1 + (R() * 6 | 0), y = 6 + (R() * 6 | 0);
    r(g, X + x + 1, Y + y, 7, 1, 'rgba(200,190,165,.22)'); r(g, X + x, Y + y + 1, 9, 2, 'rgba(200,190,165,.3)'); if (R() < 0.3) r(g, X + x + 4, Y + y, 2, 1, '#c9a43a');
  },
  petals(g, X, Y, R) {   // 204: a bunch of flowers, long dry
    const x = 3 + (R() * 6 | 0), y = 5 + (R() * 6 | 0);
    for (let i = 0; i < 5; i++) r(g, X + x + i, Y + y + 4 - i, 1, 1, '#5a5a38'); r(g, X + x + 1, Y + y + 4, 3, 1, '#4a4a30');
    for (let i = 0; i < 4; i++) r(g, X + x + 4 + (R() * 4 | 0), Y + y - 1 + (R() * 3 | 0), 1, 1, i % 2 ? '#7a4a4e' : '#a07a72');
  },
  waxpool(g, X, Y, R) {   // 204: three stubs of candle in a pool of their own wax, one alight
    const x = 4 + (R() * 5 | 0), y = 6 + (R() * 4 | 0);
    r(g, X + x - 1, Y + y + 4, 9, 2, '#b8ad8c'); r(g, X + x, Y + y + 4, 6, 1, '#e4dcc0');
    for (const [a, h] of [[0, 3], [3, 5], [6, 2]]) { r(g, X + x + a, Y + y + 5 - h, 2, h, '#d8cfae'); r(g, X + x + a, Y + y + 5 - h, 1, h, '#f2ecd6'); }
    r(g, X + x + 3, Y + y - 2, 1, 2, '#ffd25a'); r(g, X + x + 3, Y + y - 3, 1, 1, '#fff1b8');
  },
  slaglump(g, X, Y, R) {   // a lump of black slag, a warm seam in it
    const x = 3 + (R() * 7 | 0), y = 5 + (R() * 6 | 0);
    r(g, X + x, Y + y + 4, 6, 1, 'rgba(0,0,0,.4)'); r(g, X + x, Y + y, 6, 4, '#1e1612'); r(g, X + x + 1, Y + y - 1, 3, 1, '#2e2420'); r(g, X + x + 2, Y + y + 2, 3, 1, '#d8601e');
  },
  scrap(g, X, Y, R) {   // a dropped brass gear or rivet plate
    const x = 4 + (R() * 7 | 0), y = 5 + (R() * 6 | 0);
    r(g, X + x, Y + y + 5, 6, 1, 'rgba(0,0,0,.35)'); r(g, X + x + 1, Y + y, 4, 5, '#a8803a'); r(g, X + x, Y + y + 1, 6, 3, '#a8803a');
    r(g, X + x + 2, Y + y + 2, 2, 1, '#3a2a18'); r(g, X + x + 1, Y + y, 2, 1, '#e8c070');
  },
  ashpile(g, X, Y, R) {   // soft grey ash heaped by the wind
    const x = 2 + (R() * 5 | 0), y = 7 + (R() * 4 | 0);
    r(g, X + x + 2, Y + y, 5, 1, '#a8a49c'); r(g, X + x, Y + y + 1, 9, 2, '#8a867e'); r(g, X + x + 1, Y + y + 3, 7, 1, '#6a665e'); r(g, X + x + 3, Y + y, 2, 1, '#c8c4bc');
  },
  sulphur(g, X, Y, R) {   // a crust of yellow sulphur round a vent hole
    const x = 4 + (R() * 7 | 0), y = 5 + (R() * 6 | 0);
    for (let i = 0; i < 7; i++) r(g, X + x + (R() * 5 | 0) - 1, Y + y + (R() * 4 | 0), 2, 1, i % 2 ? '#d8c040' : '#a89028');
    r(g, X + x + 1, Y + y + 1, 2, 1, '#1a1410');
  },
};

export const HANG = {
  roots(g, X, Y, R) {   // roots hanging out of the rock face
    for (let k = 0; k < 3; k++) { const x = 1 + (R() * 14 | 0), n = 3 + (R() * 7 | 0); for (let i = 0; i < n; i++) r(g, X + x + (i > 4 && R() < 0.3 ? 1 : 0), Y + i, 1, 1, i === n - 1 ? '#b08450' : i % 3 ? '#6e4c2a' : '#8a6238'); }
  },
  glowroot(g, X, Y, R) {   // roadmap 168: a root out of the face, beaded with glowing pale-green nodes
    const x = 3 + (R() * 10 | 0), n = 6 + (R() * 5 | 0);
    for (let i = 0; i < n; i++) r(g, X + x + (i > 3 && i % 3 === 0 ? 1 : 0), Y + i, 1, 1, i % 2 ? '#5a4a2a' : '#6e5a32');
    for (let i = 2; i < n; i += 3) { r(g, X + x - 1 + (i > 3 && i % 3 === 0 ? 1 : 0), Y + i, 2, 1, '#a8f0a0'); r(g, X + x + (i > 3 && i % 3 === 0 ? 1 : 0), Y + i, 1, 1, '#e8ffd8'); }
  },
  vine(g, X, Y, R) {   // a pale vine with leaves
    const x = 3 + (R() * 10 | 0), n = 6 + (R() * 5 | 0);
    for (let i = 0; i < n; i++) { r(g, X + x + (i % 4 === 3 ? 1 : 0), Y + i, 1, 1, '#4a6a30'); if (i % 3 === 1) r(g, X + x + (i % 2 ? -1 : 1), Y + i, 1, 1, '#7a9a48'); }
  },
  stalactite(g, X, Y, R) {   // stone teeth down from the ceiling
    for (let k = 0; k < 2; k++) { const x = 2 + (R() * 11 | 0), h = 3 + (R() * 4 | 0); for (let i = 0; i < h; i++) r(g, X + x, Y + i, Math.max(1, 3 - Math.floor(i * 3 / h)), 1, i === 0 ? 'rgba(255,255,255,.25)' : i === 1 ? 'rgba(160,150,140,.5)' : 'rgba(110,100,95,.6)'); }
  },
  drip(g, X, Y, R) {   // a wet streak down the face and a drop forming
    const x = 3 + (R() * 10 | 0), h = 3 + (R() * 3 | 0);
    r(g, X + x, Y, 1, h, 'rgba(150,210,220,.5)'); r(g, X + x, Y + h, 1, 2, '#9fd0d8'); r(g, X + x, Y + h, 1, 1, '#e0f8fc');
  },
  icicles(g, X, Y, R) {   // a fringe of icicles
    for (let x = 1 + (R() * 2 | 0); x < 15; x += 2 + (R() * 2 | 0)) { const h = 2 + (R() * 6 | 0); r(g, X + x, Y, 1, h, '#b8d8ec'); r(g, X + x, Y, 1, Math.ceil(h / 2), '#e8f6ff'); r(g, X + x, Y + h - 1, 1, 1, '#ffffff'); }
  },
  icicle(g, X, Y, R) {   // one long icicle
    const x = 4 + (R() * 8 | 0), h = 7 + (R() * 3 | 0);
    for (let i = 0; i < h; i++) r(g, X + x, Y + i, i < h / 2 ? 2 : 1, 1, i < 2 ? '#e8f6ff' : '#a8cce4');
    r(g, X + x, Y + 1, 1, h - 3, '#ffffff');
  },
  cobweb(g, X, Y, R) {   // a web in the corner of the face
    const left = R() < 0.5, at = (a) => (left ? a : 15 - a), c = 'rgba(225,225,235,.6)';
    for (let i = 0; i < 7; i++) { r(g, X + at(i), Y, 1, 1, c); r(g, X + at(0), Y + i, 1, 1, c); r(g, X + at(i), Y + Math.floor(i * 0.8), 1, 1, c); }
    for (let i = 1; i < 5; i++) { r(g, X + at(i * 1.2 | 0), Y + 3, 1, 1, c); r(g, X + at(3), Y + (i * 1.3 | 0), 1, 1, c); }
  },
  chain(g, X, Y, R) {   // an old chain hanging from an iron staple
    const x = 4 + (R() * 8 | 0), n = 7 + (R() * 3 | 0);
    r(g, X + x - 1, Y, 3, 1, '#3a3438');
    for (let i = 1; i < n; i++) r(g, X + x + (i % 2 ? 0 : 1), Y + i, 1, 1, i % 2 ? '#6a6268' : '#8a8288');
  },
  glowdrip(g, X, Y, R) {   // molten rock oozing out of the face
    const x = 3 + (R() * 10 | 0), h = 3 + (R() * 4 | 0);
    r(g, X + x - 1, Y, 3, 1, '#a8301a'); r(g, X + x, Y, 1, h, '#e86a20'); r(g, X + x, Y + h, 1, 1, '#ffd060'); r(g, X + x + 1, Y + 1, 1, 1, 'rgba(255,120,30,.4)');
  },
  soot(g, X, Y, R) {   // smoke-blackened rock, streaked down
    for (let i = 0; i < 4; i++) { const x = 1 + (R() * 13 | 0), h = 2 + (R() * 4 | 0); r(g, X + x, Y, 2, h, 'rgba(0,0,0,.35)'); }
  },
  crystalspike(g, X, Y, R) {   // crystal points grown down out of the rock
    for (let k = 0; k < 3; k++) {
      const x = 1 + (R() * 13 | 0), h = 3 + (R() * 5 | 0), [c, l] = R() < 0.6 ? ['#9a7ae0', '#d8c8ff'] : ['#5ab8d8', '#c8f0ff'];
      for (let i = 0; i < h; i++) r(g, X + x, Y + i, i < h - 2 ? 2 : 1, 1, c);
      r(g, X + x, Y, 1, h - 1, l);
    }
  },
  glowvein(g, X, Y, R) {   // a glowing seam running down out of the face
    let x = 2 + (R() * 12 | 0);
    for (let y = 0; y < 5 + (R() * 3 | 0); y++) { r(g, X + x, Y + y, 1, 1, y % 2 ? '#8a5ad8' : '#c8a8ff'); x = Math.max(0, Math.min(15, x + [0, 1, -1][R() * 3 | 0])); }
  },
  sandfall(g, X, Y, R) {   // sand trickling from a crack
    const x = 4 + (R() * 8 | 0), h = 6 + (R() * 4 | 0);
    r(g, X + x - 1, Y, 3, 1, '#2a1e12');
    for (let i = 1; i < h; i++) if ((i + x) % 3) r(g, X + x, Y + i, 1, 1, '#d8b47a');
    r(g, X + x - 1, Y + h, 3, 1, '#c8a46a'); r(g, X + x - 2, Y + h + 1, 5, 1, '#b8945a');
  },
  lintel(g, X, Y, R) {   // the carved edge of a buried doorway
    r(g, X, Y, T, 2, '#8a7656'); r(g, X, Y + 2, T, 1, 'rgba(0,0,0,.4)');
    for (let x = 1; x < 15; x += 4) r(g, X + x, Y, 2, 1, '#a89070');
  },
  mosscurtain(g, X, Y, R) {   // moss hanging in a ragged fringe
    for (let x = 0; x < 16; x++) { const h = 1 + (R() * 4 | 0); r(g, X + x, Y, 1, h, x % 3 ? '#3a5a40' : '#4a7050'); }
  },
  sulphurcrust(g, X, Y, R) {   // yellow crust at the foot of the face
    for (let i = 0; i < 8; i++) r(g, X + (R() * 15 | 0), Y + (R() * 3 | 0), 2, 1, i % 2 ? '#d8c040' : '#a89028');
  },
};

// Roadmap 166: floor tile (x, y)'s own shade, then the band's patch over it (data/caveFloor.js) in 4 px cells: solid
// deep in the patch, a checker dither on its ragged edge, dotted with its speck colour. Under a rock too, so a carpet
// of moss has no square holes where rocks sit.
export function drawFloorPatch(g, x, y, look) {
  const P = FLOOR_PATCH[look];
  if (!P) return;
  const X = x * T, Y = y * T, sh = tileShade(look, x, y), R = rng(x * 2531 + y * 4337 + 5);
  if (sh) r(g, X, Y, T, T, sh < 0 ? `rgba(0,0,0,${(-sh).toFixed(3)})` : `rgba(255,255,255,${sh.toFixed(3)})`);
  g.save(); g.globalAlpha = P.a; g.fillStyle = P.ink;
  const under = [];   // 308: each cell's noise asked once, not again for its specks
  for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {
    const k = patchAt(look, x, y, cx, cy);
    under.push(k);
    if (k === 2) g.fillRect(X + cx * 4, Y + cy * 4, 4, 4);
    else if (k === 1) for (let j = 0; j < 4; j++) for (let i = (j + cx + cy) % 2; i < 4; i += 2) g.fillRect(X + cx * 4 + i, Y + cy * 4 + j, 1, 1);
  }
  g.globalAlpha = 1; g.fillStyle = P.speck[0];
  for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {
    if (under[cy * 4 + cx] !== 2) continue;
    for (let i = 0; i < 16; i++) if (R() < P.speck[1]) g.fillRect(X + cx * 4 + (i % 4), Y + cy * 4 + (i >> 2), 1, 1);
  }
  g.restore();
}

const HANG_UP = 9;   // roadmap 190: hangings start up the wall's face, over its foot
// The decor of floor tile (x, y), drawn on g: something hanging from the face above (when the tile above is
// rock), then something lying on the floor. above: the tile above's character.
export function drawCaveDecor(g, x, y, look, above) {
  const X = x * T, Y = y * T;
  drawFloorPatch(g, x, y, look);   // roadmap 166: under the litter
  const hang = above === TILE.caveWall ? decorAt(look, x, y, 'hang') : null;
  if (hang) HANG[hang]?.(g, X, Y - HANG_UP, rng(x * 7919 + y * 104729 + 17));
  const lie = decorAt(look, x, y, 'decor');
  if (lie && !(hang && y > 0)) FLOOR[lie]?.(g, X, Y, rng(x * 3571 + y * 7727 + 29));   // one piece a tile: hangings win under a wall
}

// Roadmap 165: a mined rock drawn for its band. Before, every band's rocks were the one soft grey blob from the props
// sheet washed in the band's colour, with no outline or shadow: the most repeated thing on a floor read as smudges.
// Now each band's rocks take two or three of these outlines (data/caveMood.js rock.shapes, picked and mirrored by the
// tile), outlined, lit from above, with a shadow cast under them; ore flecks in the ore's colour, then the band's
// dress. 16 x 16, '#' is rock; a gap inside an outline splits it into stones (the heap). The bottom two rows are the
// shadow's.
const M = (...rows) => [...rows, '', ''].slice(0, 16).map((r) => r.padEnd(16, '.'));
export const ROCK_SHAPES = {
  boulder: M('', '', '', '.....######', '...##########', '..############', '..############', '.##############', '.##############', '.##############', '.##############', '..############', '..############', '...##########'),
  wide: M('', '', '', '', '......####', '...##########', '..############', '.##############', '################', '################', '################', '.##############', '.##############', '..############'),
  twin: M('', '', '', '..####', '.######..####', '.######.######', '##############', '###############', '###############', '################', '################', '################', '.##############', '..############'),
  slab: M('', '', '', '', '..###########', '.#############', '.##############', '.##############', '.##############', '.##############', '.##############', '.##############', '.##############', '..############'),
  heap: M('', '', '', '', '......###', '.....#####', '..##.#####.##', '.####.###.####', '.#####...######', '.#####.#.######', '..###.###.####', '.####.####.###', '.####.####.####', '..##...##...##'),
  angular: M('', '', '', '......#', '.....####', '....#######', '...##########', '..#############', '.##############', '.##############', '###############', '.##############', '.#############', '...##########'),
  shard: M('', '.......##', '.......##', '......####..#', '..#...####.###', '.###..####.###', '.###..####.###', '.###.######.##', '.####.####.###', '.####.####.####', '..###.####.###', '.##############', '.##############', '..############'),
};
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (h, to, k) => { const a = hexRgb(h); return `rgb(${a.map((v) => Math.round(v + (to - v) * k)).join(',')})`; };
// The outline, shade, body, light and highlight of a stone of colour base.
export const rockInks = (base) => ({ out: mix(base, 0, 0.72), dark: mix(base, 0, 0.32), mid: mix(base, 0, 0), lit: mix(base, 255, 0.22), hi: mix(base, 255, 0.5) });
// Which ink each pixel of a shape takes: 'out' on its edge, light along its top and left, shade along its bottom and
// right, else the body; null outside. Mirrored when flip.
export function rockPixels(shape, flip = false) {
  const S = ROCK_SHAPES[shape], at = (x, y) => (x >= 0 && x < 16 && y >= 0 && y < 16 && S[y][flip ? 15 - x : x] === '#');
  return inked(16, 16, at);
}
// The same rock at the size it stands in a cave (roadmap 190, data/caveHeight.js): its outline grown first and inked
// after, so its edges stay one pixel, with a flat lit top over a darker front. Worked out once a shape (308): every rock
// of a floor asked for it again as you arrived, a stall of up to a tenth of a second on a phone. Shared: never change it.
const tall = new Map();
export function tallPixels(shape, flip = false) {
  const key = `${shape}|${flip}`;
  if (!tall.has(key)) tall.set(key, growPixels(shape, flip));
  return tall.get(key);
}
function growPixels(shape, flip) {
  const S = ROCK_SHAPES[shape], { w, h, foot } = ROCK_SIZE, B = ROCK_BODY;
  const bottom = 13, at = (x, y) => {   // the outline's bottom row (13) stands on the canvas' foot line
    const up = (h - foot - y) / h, lean = up * (flip ? -2.5 : 2.5), wide = B.w * (1.06 - up * 0.3);   // broad at its foot, its top off to one side
    const sx = Math.floor((x + 0.5 - w / 2 + lean) / wide + 8), sy = Math.floor(bottom + 1 - (h - foot - y - 0.5) / B.h);
    return x >= 0 && y >= 0 && x < w && y < h - foot && sx >= 0 && sx < 16 && sy >= 0 && S[sy]?.[flip ? 15 - sx : sx] === '#';
  };
  const px = inked(w, h, at), top = {};
  for (const [x, y] of px) top[x] = Math.min(top[x] ?? h, y);
  const lit = [6, 6, 5, 4, 4, 5, 7, 8, 8, 7, 5, 5], low = [7, 6, 6, 5, 4, 4, 5, 7, 8, 9, 8, 8];   // where the lit top breaks and the shade at its foot begins, by column
  return px.map(([x, y, k]) => {
    if (k !== 'mid') return [x, y, k];
    const n = (flip ? w - 1 - x : x) >> 1;
    return [x, y, y - top[x] < lit[n] ? 'lit' : h - foot - y <= low[n] || (flip ? w - 1 - x : x) > 17 + (y >> 3) ? 'dark' : 'mid'];
  });
}
function inked(w, h, at) {
  const run = (x, y, dx, dy) => { let n = 0; while (at(x + dx * (n + 1), y + dy * (n + 1))) n++; return n + 1; };   // pixels of rock this way, counting this one
  const px = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!at(x, y)) continue;
    const edge = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
    const up = run(x, y, 0, -1), down = run(x, y, 0, 1), left = run(x, y, -1, 0), right = run(x, y, 1, 0);
    px.push([x, y, edge ? 'out' : up === 2 ? 'hi' : up === 3 || left === 2 ? 'lit' : down <= 3 || right === 2 ? 'dark' : 'mid']);
  }
  return px;
}
// The body of a rock in a band's inks: a few hundred dots, painted once a shape and copied for every rock of it (308).
const bodies = new Map();
function rockBody(base, shape, flip) {
  const key = `${base}|${shape}|${flip}`;
  let cv = bodies.get(key);
  if (cv) return cv;
  cv = Object.assign(document.createElement('canvas'), { width: ROCK_SIZE.w, height: ROCK_SIZE.h });
  const g = cv.getContext('2d'), ink = rockInks(base);
  for (const [a, b, k] of tallPixels(shape, flip)) { g.fillStyle = ink[k]; g.fillRect(a, b, 1, 1); }
  bodies.set(key, cv);
  return cv;
}
// The rock's own art on c (a ROCK_SIZE canvas at 0, 0): the band's shape and inks, a crack, ore flecks.
function bandRock(c, m, x, y, ore) {
  const R = rng(x * 4271 + y * 6151 + 3), shape = m.shapes[Math.floor(tileRoll(x, y, 31) * m.shapes.length)], flip = tileRoll(x, y, 37) < 0.5;
  const ink = rockInks(m.base), px = tallPixels(shape, flip), inner = px.filter((p) => p[2] === 'mid' || (p[2] === 'lit' && p[1] > 8));
  c.drawImage(rockBody(m.base, shape, flip), 0, 0);
  if (inner.length) {   // a crack or two
    c.fillStyle = ink.dark;
    for (let n = 0; n < 3; n++) { let [a, b] = inner[Math.floor(R() * inner.length)]; for (let i = 0; i < 5; i++) { c.fillRect(a, b, 1, 1); a += R() < 0.5 ? 1 : 0; b += 1; } }
  }
  if (ore && inner.length) for (let n = 0; n < 5; n++) {   // flecks of ore, each with a glint
    const [a, b] = inner[Math.floor(R() * inner.length)];
    c.fillStyle = ore; c.fillRect(a, b, 2 + (n === 0), 1 + (n !== 1)); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(a, b, 1, 1);
  }
}
export const DRESS = {
  moss(c, R) { for (let i = 0; i < 6; i++) c.fillRect(2 + (R() * 11 | 0), 3 + (R() * 3 | 0), 2, 1); c.fillStyle = '#7aa050'; c.fillRect(4 + (R() * 6 | 0), 4, 2, 1); },
  wetline(c, R) { c.fillRect(0, 11, 16, 3); c.fillStyle = 'rgba(200,240,255,.5)'; c.fillRect(4 + (R() * 6 | 0), 6, 1, 1); },
  rime(c, R) { c.fillRect(0, 0, 16, 6); c.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) c.fillRect(3 + (R() * 10 | 0), 4 + (R() * 2 | 0), 1, 1); },
  cracked(c, R) { let x = 4 + (R() * 6 | 0); for (let y = 4; y < 13; y++) { c.fillRect(x, y, 1, 1); x += [0, 1, -1][R() * 3 | 0]; } },
  embers(c, R) { let x = 3 + (R() * 8 | 0); for (let y = 6; y < 13; y++) { c.fillRect(x, y, 1, 1); x += [0, 1, 1, -1][R() * 4 | 0]; } c.fillStyle = '#ffd060'; c.fillRect(x, 12, 1, 1); },
  shards(c, R) { const x = 3 + (R() * 8 | 0); c.fillRect(x, 2, 2, 4); c.fillRect(x + 3, 3, 1, 3); c.fillStyle = '#ffffff'; c.fillRect(x, 2, 1, 1); },
  sandcap(c, R) { c.fillRect(0, 0, 16, 6); c.fillStyle = 'rgba(255,240,200,.5)'; c.fillRect(5 + (R() * 4 | 0), 4, 3, 1); },
  vein(c, R) { let x = 3 + (R() * 8 | 0); for (let y = 5; y < 13; y++) { c.fillRect(x, y, 1, 1); x += [0, 1, -1][R() * 3 | 0]; } },
  ashcap(c, R) { c.fillRect(0, 0, 16, 6); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(5 + (R() * 4 | 0), 4, 2, 1); },
  drilled(c, R) {   // 315: the half of each hole a mason drilled to split it, down its face
    const x = 4 + (R() * 3 | 0);
    if (R() < 0.45) return;   // most came away without
    for (let n = 0; n < 2 + (R() * 2 | 0); n++) { c.fillStyle = 'rgba(40,36,32,.6)'; c.fillRect(x + n * 3, 7, 1, 5); c.fillStyle = 'rgba(255,250,235,.4)'; c.fillRect(x + n * 3, 7, 1, 1); }
  },
  snowcap(c, R) { c.fillRect(0, 0, 16, 7); for (let i = 0; i < 4; i++) c.fillRect(1 + (R() * 13 | 0), 7, 2, 1); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(4 + (R() * 4 | 0), 5, 4, 1); },
  sulphur(c, R) { for (let i = 0; i < 4; i++) c.fillRect(2 + (R() * 11 | 0), 4 + (R() * 8 | 0), 2, 1); },
};
const DRESS_INK = {
  moss: 'rgba(70,110,50,.85)', wetline: 'rgba(30,60,60,.45)', rime: 'rgba(230,245,255,.55)', cracked: 'rgba(20,16,12,.6)',
  embers: '#e8601e', shards: '#c8b0ff', sandcap: 'rgba(230,200,140,.6)', vein: '#b890ff', ashcap: 'rgba(200,196,188,.6)', drilled: 'rgba(40,36,32,.6)', snowcap: 'rgba(233,240,246,.66)', sulphur: '#d8c040',
};
// Roadmap 190: a look with its own rocks draws them standing (systems/caveHeight.js), taller than their tile.
export const hasTallRock = (look) => !!rockOf(look)?.shapes && typeof document !== 'undefined';
const { w: RW, h: RH, foot: FOOT } = ROCK_SIZE;
// The rock of tile (x, y) for this look, its character t (its ore; null none), standing on its tile.
export function drawTallRock(g, x, y, look, t) { g.drawImage(paintRock(look, x, y, t), x * T + (T - RW) / 2, y * T + T - RH); }
// A sleeping mimic among the rocks (systems/monsters.js): its band's rock as tile (x, y) would draw it, ore-less, its
// foot on (px, py). Before, every mimic slept as the one plain grey rock while the rocks round it took their band's
// shapes and dress (roadmap 165), so they stood out. False for a look without its own rocks.
export function drawBandRockAt(g, px, py, look, x, y) {
  if (!hasTallRock(look)) return false;
  g.drawImage(paintRock(look, x, y, null), Math.round(px) - RW / 2, Math.round(py) + 4 - RH);   // on the tile as a rock there would stand (spawned at its foot, y*T+12)
  return true;
}
// Rocks are drawn every frame, so each is painted once and kept (the oldest let go past KEEP).
const kept = new Map(), KEEP = 600;
export function paintRock(look, x, y, t) {
  const key = `${look}|${x}|${y}|${t}`;
  let cv = kept.get(key);
  if (cv) return cv;
  const m = rockOf(look);
  cv = Object.assign(document.createElement('canvas'), { width: RW, height: RH });
  const c = cv.getContext('2d');
  bandRock(c, m, x, y, ROCKS[t]?.ore);
  c.globalCompositeOperation = 'source-atop';
  if (m.tint) { c.globalAlpha = m.tint[1]; c.fillStyle = m.tint[0]; c.fillRect(0, 0, RW, RH); c.globalAlpha = 1; }
  if (m.dress && DRESS[m.dress]) { const d = grown(c); d.fillStyle = DRESS_INK[m.dress]; DRESS[m.dress](d, rng(x * 4271 + y * 6151 + 3)); }
  if (kept.size >= KEEP) kept.delete(kept.keys().next().value);
  kept.set(key, cv);
  return cv;
}
// A stand-in for c that takes a dress' 16 px rects and lays them on the grown rock, on whole pixels.
function grown(c) {
  const X = (x) => Math.round((x - 8) * ROCK_BODY.w + RW / 2), Y = (y) => Math.round(RH - FOOT - (14 - y) * ROCK_BODY.h);
  return {
    set fillStyle(v) { c.fillStyle = v; },
    fillRect(x, y, w, h) { const a = X(x), b = Y(y); c.fillRect(a, b, w === 1 ? 1 : X(x + w) - a, h === 1 && w > 1 ? 1 : Y(y + h) - b); },
  };
}

// Roadmap 190: the face of a cave wall: where floor lies south of rock, the rock rises over it, taller than the farmer.
// Painted on the wall's own tiles (up to two), so nobody is ever hidden by it. wall(x, y): whether that tile is rock.
// built: laid in courses (the crypts and buried streets), else rough rock. Slabs, their cracks and their broken top line come from the column, so the two tiles of a face agree.
export function drawWallFace(g, x, y, base, wall, built = false) {
  let up = 0;   // tiles between this one and the foot of its face
  if (!wall(x, y + 1)) up = 0; else if (!wall(x, y + 2)) up = 1; else return;
  const foot = y + up, tall = wall(x, foot - 1) ? WALL_FACE.tall : WALL_FACE.thin, from = up * T;
  const X = x * T, bottom = (foot + 1) * T, R = rng(x * 1931 + foot * 7451 + 11);
  const tone = (k) => mix(base, 0, k);
  const put = (a, v, w, h, c) => {   // v: px above the floor of the rect's top row; clipped to this tile
    const lo = Math.max(from, v - h + 1), hi = Math.min(from + T - 1, v);
    if (hi >= lo) r(g, X + a, bottom - 1 - hi, w, hi - lo + 1, c);
  };
  const cuts = [0, 4 + (R() * 3 | 0), 9 + (R() * 4 | 0), T];
  for (let s = 0; s < 3; s++) {
    const a = cuts[s], w = cuts[s + 1] - a, top = tall - 1 - (R() * 3 | 0), k = 0.36 + R() * 0.14;
    put(a, top, w, top + 1, tone(k));
    put(a, top, w, 1, tone(0.02)); put(a, top - 1, w, 1, tone(0.2));   // the lit brink
    put(a, top - 2, 1, built ? top - 2 : 5 + (R() * 5 | 0), tone(k - 0.12)); if (built) put(a + w - 1, top - 2, 1, top - 1, tone(0.68));   // each slab lit from the left
    if (built) for (let v = top - 5 - (R() * 4 | 0); v > 5; v -= 6 + (R() * 5 | 0)) { put(a, v, w - 1, 1, tone(0.66)); put(a, v - 1, w - 1, 1, tone(k - 0.1)); }   // courses
    else {
      for (let v = top - 2, d = 0; v > 3; v -= 3) { d = Math.max(0, Math.min(w - 2, d + (R() * 5 | 0) - 2)); put(a + w - 1 - d, v, d + 1, 3, tone(k + 0.1)); put(a + w - 1 - d, v, 1, 2, tone(0.6)); if (d) put(a + w - 1 - d, v + 1, 2, 1, tone(k - 0.1)); }   // a ragged split between slabs
      for (let v = top - 5 - (R() * 6 | 0); v > 6; v -= 8 + (R() * 6 | 0)) { const q = R() * 2 | 0; put(a + q, v, 2, 1, tone(k - 0.14)); put(a + q + 1, v - 1, 2, 1, tone(k - 0.14)); put(a + q, v - 2, 3, 1, tone(k + 0.18)); }   // chips catching the light
    }
    put(a, 5, w, 3, tone(k + 0.16)); put(a, 2, w, 3, tone(0.74));   // into shade at its foot
  }
  if (!wall(x - 1, foot)) put(0, tall - 2, 1, tall - 1, tone(0.74));
  if (!wall(x + 1, foot)) put(T - 1, tall - 2, 1, tall - 1, tone(0.8));
}

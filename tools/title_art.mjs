// Roadmap 436: paints the title screen's valley (assets/sprites/title-<season>-<shape>.png) with the game's own drawing:
// its ground, farmhouse, trees, soil and crops, from the same sheets. The title shows before the game has loaded, so it
// needs one picture, not the sheets; tests/title.test.mjs fails when a sheet it was painted from has changed since.
//   node tools/title_art.mjs                 paint the pictures again and write src/data/titleArt.js
//   node tools/title_art.mjs --out polish/t  into a folder instead, to look at
// path: its row of tiles. Places are in px from the middle of the horizon, x to the right and y down (negative: up into the sky).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const SOURCES = ['buildings', 'buildings-winter', 'buildings-night', 'woods', 'soil', 'crops', 'debris', 'terrain-spring', 'terrain-summer', 'terrain-autumn', 'terrain-winter'];
export const hashOf = (name) => createHash('sha256').update(readFileSync(join(ROOT, 'assets/sprites', `${name}.png`))).digest('hex').slice(0, 12);

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const CROPS = { Spring: ['cardoon', 'lettuce', 'turnip'], Summer: ['corn', 'tomato', 'melon'], Autumn: ['pumpkin', 'redcabbage', 'wheat'], Winter: [] };
// up: px of hills and trees above the horizon; field: its rows of soil in tiles [x0, y0, x1, y1]; trees: [name, x, foot].
export const SHAPES = {
  wide: { w: 560, up: 96, down: 160, house: [72, 12], path: 4, field: [-12, 6, -3, 9],
    trees: [['oak', -262, 60], ['birch', -226, 50], ['hazel', -196, 58], ['maple', 52, 44], ['holly', 188, 56], ['birch', 206, 46], ['oak', 236, 62], ['thorn', 262, 52], ['hazel', 196, 126], ['maple', 226, 140], ['bracken', 150, 150], ['bracken', -236, 138], ['beech', -262, 156], ['bracken', 24, 142]],
    litter: [['stump', 84, 122], ['stone', 118, 136], ['stone', -214, 110]] },
  tall: { w: 256, up: 96, down: 160, house: [-40, 12], path: 4, field: [-4, 6, 3, 8],
    trees: [['maple', -62, 44], ['birch', -88, 54], ['oak', -116, 60], ['hazel', 66, 52], ['birch', 84, 46], ['oak', 112, 60], ['bracken', -90, 128], ['bracken', 86, 136], ['maple', 110, 150], ['beech', -116, 156]],
    litter: [] },
};

async function paint(out) {
  const { chromium, serve, intoGame } = await import('./browser.mjs');
  const site = await serve(), browser = await chromium.launch(), page = await browser.newPage();
  await page.goto(site.base); await intoGame(page);
  const marks = {};
  for (const [shape, L] of Object.entries(SHAPES)) for (const season of SEASONS) {
    const got = await page.evaluate(async ({ L, season, crops }) => {
      const at = (p) => import(`/src/${p}.js`);
      const [{ sheet, ready }, S, { drawTerrain, drawFlowers }, { standCell }, { PAL }, B, { drawStillCrop }, { CROPS }, { rng }] = await Promise.all(
        ['render/sheets', 'data/sprites', 'render/tiles', 'render/woods', 'data/seasons', 'render/buildings', 'render/sprites', 'data/crops', 'core/random'].map(at));
      const T = 16, p = PAL[season], names = [S.DEBRIS_SHEET.sheet, S.BUILDING_SHEETS.summer, S.BUILDING_SHEETS.winter, S.BUILDING_SHEETS.night, 'woods', 'soil', 'crops', S.TERRAIN_SHEET.sheet(season)];
      for (let i = 0; i < 200 && !names.every(ready); i++) await new Promise((ok) => setTimeout(ok, 50));
      if (!names.every(ready)) throw new Error(`not loaded: ${names.filter((n) => !ready(n))}`);
      const cv = document.createElement('canvas'); cv.width = L.w; cv.height = L.up + L.down;
      const c = cv.getContext('2d'), mid = L.w / 2, rect = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
      c.imageSmoothingEnabled = false; c.translate(mid, L.up);
      const R = rng(436);
      // the hills, far to near: each a ridge with a lit rim, its foot lost in haze
      const ridges = { Spring: ['#77729a', '#5d6f86', '#4d7a63'], Summer: ['#77729a', '#587186', '#43735a'], Autumn: ['#82709a', '#7d6a7c', '#8a6a4e'], Winter: ['#9aa6c6', '#aebcd2', '#c6d3e0'] }[season];
      ridges.forEach((col, n) => {
        const base = [-66, -50, -36][n], high = [13, 10, 7][n], a = [61, 43, 31][n];
        for (let x = -mid; x < mid; x++) {
          const y = Math.round(base - high * (Math.sin(x / a + n * 2) * 0.6 + Math.sin(x / (a * 0.37) + n * 5) * 0.3 + Math.sin(x / 5 + n) * 0.06));
          rect(x, y, 1, -y, col); rect(x, y, 1, 1, 'rgba(255,214,170,.38)');
        }
      });
      // the ground
      const g = document.createElement('canvas'); g.width = L.w; g.height = L.down; const gc = g.getContext('2d'); gc.imageSmoothingEnabled = false;
      const cols = L.w / T, rows = L.down / T, half = cols / 2, path = (x, y) => y === L.path;
      drawTerrain(gc, sheet(S.TERRAIN_SHEET.sheet(season)).img, S.TERRAIN_SHEET, (x, y) => (path(x - half, y) ? 'path' : 'grass'), 'grass', cols, rows, (x, y) => { if (!path(x - half, y)) drawFlowers(gc, x, y, p, 7); });
      const [fx, fy, tx, ty] = L.field, soil = (x, y) => x >= fx && x <= tx && y >= fy && y <= ty, img = sheet('soil').img;
      for (let y = fy; y <= ty + 1; y++) for (let x = fx; x <= tx + 1; x++) {
        const n = soil(x - 1, y - 1) + soil(x, y - 1) * 2 + soil(x - 1, y) * 4 + soil(x, y) * 8; if (!n) continue;
        const v = n === 15 ? (x * 7 + y * 13 + 999) % 5 : -1, t = v < 0 ? n : v === 4 ? 15 : 16 + v;
        gc.drawImage(img, (season === 'Winter' ? 0 : 64) + (t % 4) * T, Math.floor(t / 4) * T, T, T, (x + half) * T - 8, y * T - 8, T, T);
      }
      c.drawImage(g, -mid, 0);
      // everything that stands, back to front: two ranks of wood along the horizon, then what is placed
      const W = S.WOODS_SHEET, row = S.SEASON_ROWS[season], things = [];
      const tree = (name, x, foot) => things.push([foot, () => standCell(c, W, W.names.indexOf(name), row, Math.round(x - 8), foot - 13)]);
      for (let x = -mid - 8, i = 0; x < mid + 24; x += 17, i++) tree(['oak', 'beech', 'fir', 'maple', 'birch', 'fir2'][(R() * 6) | 0], x + R() * 6, 5 + (i % 2) * 3);
      for (let x = -mid, i = 0; x < mid + 24; x += 23, i++) tree(['oak', 'birch', 'maple', 'thorn', 'hazel'][(R() * 5) | 0], x + R() * 9, 15 + (i % 3) * 4);
      for (const [name, x, foot] of L.trees) tree(name, x, foot);
      const D = S.DEBRIS_SHEET;
      for (const [kind, x, foot] of L.litter) { const n = D.order.indexOf(kind); things.push([foot, () => c.drawImage(sheet(D.sheet).img, n * 16, (season === 'Winter' ? D.winter : 0) * 16, 16, 16, x - 8, foot - 15, 16, 16)]); }
      const house = { art: 'house', x: L.house[0] / T, y: L.house[1] / T };
      things.push([L.house[1] + 49, () => { B.drawBuilding(c, p, house); B.drawLit(c, house); }]);
      if (crops.length) for (let y = fy; y <= ty; y++) for (let x = fx; x <= tx; x++) {
        const type = crops[(y - fy) % crops.length]; things.push([y * T + 14, () => drawStillCrop(c, x * T, y * T, { type, age: CROPS[type].days })]);
      }
      things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
      c.globalCompositeOperation = 'source-atop'; rect(-mid, -L.up, L.w, L.up + L.down, 'rgba(255,176,120,.07)');   // dawn on all of it
      const smoke = B.marksOf(house).smoke;
      return { url: cv.toDataURL('image/png'), smoke: smoke && [L.house[0] + smoke[0], L.house[1] + smoke[1]] };
    }, { L, season, crops: CROPS[season] });
    marks[shape] = got.smoke;
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, `title-${season.toLowerCase()}-${shape}.png`), Buffer.from(got.url.split(',')[1], 'base64'));
  }
  await browser.close(); site.close();
  return marks;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--out'), art = join(ROOT, 'assets/sprites'), marks = await paint(i > 0 ? resolve(process.argv[i + 1]) : art);
  if (i < 0) {
    const files = Object.keys(SHAPES).flatMap((s) => SEASONS.map((n) => `title-${n.toLowerCase()}-${s}`)), rev = createHash('sha256').update(files.map(hashOf).join()).digest('hex').slice(0, 8);
    writeFileSync(join(ROOT, 'src/data/titleArt.js'), `// Generated by tools/title_art.mjs, do not edit: the title screen's pictures (assets/sprites/title-<season>-<shape>.png).
// up, down: px above and below the horizon; smoke: the chimney's top, from the middle of the horizon; from: the sheets
// they were painted from, as they were then (tests/title.test.mjs).
export const TITLE_ART = {
  rev: '${rev}',
  shapes: {
${Object.entries(SHAPES).map(([k, L]) => `    ${k}: { w: ${L.w}, up: ${L.up}, down: ${L.down}, smoke: ${JSON.stringify(marks[k])} },`).join('\n')}
  },
  from: {
${SOURCES.map((n) => `    '${n}': '${hashOf(n)}',`).join('\n')}
  },
};
`);
  }
}

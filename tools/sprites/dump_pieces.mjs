// Writes tools/sprites/pieces.py, the letter grids of pieces.png, from the game's own code art (render/tiles.js
// PROP_ART), so the sheet and its fallback look the same: node tools/sprites/dump_pieces.mjs (from the repo root;
// Playwright, files served from disk, no server needed). Then: python3 tools/sprites/pieces.py assets/sprites/pieces.png
// Every name in PIECES_SHEET.names (src/data/sprites.js) needs a recipe here: a prop drawn at a place, on a map grid
// that joins it on every side or leaves one side open, and for an overlay only what it adds over another drawing.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(`${process.cwd()}/x.js`)('playwright');
const ROOT = process.cwd();
const TYPES = { js: 'text/javascript', html: 'text/html', css: 'text/css', png: 'image/png', json: 'application/json' };
const b = await chromium.launch(), page = await b.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.route('http://game.local/**', (r) => {
  const path = new URL(r.request().url()).pathname;
  if (path.startsWith('/assets/sprites/')) return r.fulfill({ status: 404 });   // always the code art
  try { r.fulfill({ body: readFileSync(ROOT + decodeURIComponent(path === '/' ? '/index.html' : path)), contentType: TYPES[path.split('.').pop()] || 'application/octet-stream' }); } catch { r.fulfill({ status: 404 }); }
});
await page.goto('http://game.local/index.html');
await page.waitForTimeout(1500);
const out = await page.evaluate(async () => {
  const { PROP_ART } = await import('/src/render/tiles.js');
  const { PIECES_SHEET } = await import('/src/data/sprites.js');
  const { WATER, BRIDGE_H, BRIDGE_V } = await import('/src/data/hollow.js');
  const { POOL } = await import('/src/data/floors.js');
  const { SAND, SINKING, SINKHOLE, FLOOD } = await import('/src/data/sunken.js');
  const { COOLED, LEDGE } = await import('/src/data/climbs.js');
  const { TILE } = await import('/src/data/tiles.js');
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const g = cv.getContext('2d', { willReadFrequently: true });
  // A 40x40 map of one tile, with one side of (x, y) open if asked.
  const grid = (ch, x, y, open) => {
    const m = Array.from({ length: 40 }, () => Array(40).fill(ch));
    const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[open] || [9, 9];
    if (open) m[y + dy][x + dx] = '.';
    return m;
  };
  const draw = (t, x, y, ch = t, open = null) => paint(t, x, y, grid(ch, x, y, open));
  const paint = (t, x, y, m) => {
    g.clearRect(0, 0, 16, 16); g.save(); g.translate(-x * 16, -y * 16);
    PROP_ART[t](g, x, y, { season: 'Summer', snow: false, grid: m, theme: t === TILE.sister ? 'vault' : undefined });
    g.restore();
    return Array.from(g.getImageData(0, 0, 16, 16).data);
  };
  // An overlay: what a prop adds over another drawing. The runtime lays it over any of the variants, so it is worked
  // out at four places: a pixel belongs to it if it differs from what is under it at any of them, and it must then be
  // the same at all four, or the overlay would depend on the variant under it.
  const SPOTS = [[5, 5], [8, 6], [11, 7], [14, 8]];
  const over = (name, top, under) => {
    const tops = SPOTS.map(([x, y]) => top(x, y)), unders = SPOTS.map(([x, y]) => under(x, y)), out = Array(1024).fill(0);
    for (let k = 0; k < 1024; k += 4) {
      const px = (a) => a.slice(k, k + 4).join(','), mine = tops.filter((t, s) => px(t) !== px(unders[s]));
      if (!mine.length) continue;
      if (mine.some((t) => px(t) !== px(mine[0]))) throw new Error(`${name}: pixel ${k / 4 % 16},${Math.floor(k / 64)} changes with the variant under it`);
      for (let c = 0; c < 4; c++) out[k + c] = mine[0][k + c];
    }
    return out;
  };
  const at = (v) => [2 + v * 3, 4 + v];   // four places far enough apart to differ
  const side = (n) => n.match(/(Up|Down|Left|Right)$/)[1].toLowerCase();
  const recipe = (n) => {
    let m;
    if (n === 'ħ') return draw(n, 5, 5, '.');
    if (n === 'hedgeBoth') return draw('ħ', 5, 5);
    if (n === 'hedgeUp') return draw('ħ', 5, 5, 'ħ', 'down');
    if (n === 'hedgeDown') return draw('ħ', 5, 5, 'ħ', 'up');
    if (PROP_ART[n]) return draw(n, 5, 5);
    if ((m = n.match(/^water(\d)(e?)$/))) { const [x, y] = at(+m[1]); return draw(WATER, x, y, WATER, m[2] ? 'up' : null); }
    if ((m = n.match(/^flood(\d)(e?)$/))) { const [x, y] = at(+m[1]); return draw(FLOOD, x, y, FLOOD, m[2] ? 'up' : null); }
    if (n === 'bridgeH') return over(n, (x, y) => draw(BRIDGE_H, x, y, WATER), (x, y) => draw(WATER, x, y));
    if (n === 'bridgeV') return over(n, (x, y) => draw(BRIDGE_V, x, y, WATER), (x, y) => draw(WATER, x, y));
    if (n === 'bubbles') return over(n, (x, y) => draw(POOL, x, y, WATER), (x, y) => draw(WATER, x, y));
    if ((m = n.match(/^sand(\d)$/))) return draw(SAND, 5, 8 + +m[1]);
    if (/^sand[A-Z]/.test(n)) return over(n, (x, y) => draw(SAND, x, y, SAND, side(n)), (x, y) => draw(SAND, x, y));
    if (n === 'giving') return over(n, (x, y) => draw(SINKING, x, y, SAND), (x, y) => draw(SAND, x, y));
    if (n === 'sinkhole') return over(n, (x, y) => draw(SINKHOLE, x, y, SAND), (x, y) => draw(SAND, x, y));
    if ((m = n.match(/^slag(\d)$/))) return draw(COOLED, ...at(+m[1]));
    if ((m = n.match(/^tussock(\d)$/))) return draw('ᛒ', ...at(+m[1]));
    if ((m = n.match(/^mound(\d)$/))) return draw('ᛗ', ...at(+m[1]));
    if ((m = n.match(/^flags(\d)$/))) return draw('ᛜ', ...at(+m[1]));
    if ((m = n.match(/^crumble(\d)$/))) return draw('ʱ', ...at(+m[1]));
    if ((m = n.match(/^bones(\d)$/))) return draw('ʷ', ...at(+m[1]));
    if ((m = n.match(/^ledge(\d)$/))) return draw(LEDGE, 4 + +m[1], 5);   // x % 4 picks it
    if ((m = n.match(/^pit(\d)(\d)$/))) return draw('ʲ', 6 + +m[1], 6 + +m[2]);   // the dot moves with x % 3 and y % 2
    if ((m = n.match(/^ridge(Top|Face)(\d)$/))) {   // 271: the rock alone, its lit and shaded sides laid over
      const [x, y] = at(+m[2]);
      return draw(TILE.sandstone, x, y, TILE.sandstone, m[1] === 'Face' ? 'down' : null);
    }
    if (/^ridge[A-Z]/.test(n)) return over(n, (x, y) => draw(TILE.sandstone, x, y, TILE.sandstone, side(n)), (x, y) => draw(TILE.sandstone, x, y));
    if ((m = n.match(/^ruin(\d)$/))) return draw(TILE.duneRuin, ...at(+m[1]));   // its courses move with y % 2
    if ((m = n.match(/^palm(\d)$/))) return draw(TILE.palm, 6 + +m[1], 5);   // it leans with x % 2
    throw new Error(`no recipe for ${n}`);
  };
  return { names: PIECES_SHEET.names, frames: PIECES_SHEET.names.map(recipe) };
});
await b.close();
if (errors.length) throw new Error(errors.join('\n'));

const CHARS = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+=?!<>~^:;', ...Array.from({ length: 400 }, (_, i) => String.fromCodePoint(0x100 + i))].filter((c) => c !== '.' && c !== "'" && c !== '\\');
const pal = new Map(), tok = (px) => { if (!px[3]) return '.'; const k = px.join(','); if (!pal.has(k)) pal.set(k, CHARS[pal.size]); return pal.get(k); };
const grids = out.frames.map((f) => Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => tok(f.slice((y * 16 + x) * 4, (y * 16 + x) * 4 + 4))).join('')));
if (pal.size > CHARS.length) throw new Error(`too many colours: ${pal.size}`);
const py = `# Builds assets/sprites/pieces.png: python3 tools/sprites/pieces.py assets/sprites/pieces.png [preview.png]
# Written by tools/sprites/dump_pieces.mjs from the code art in render/tiles.js (do not edit by hand: change the code art
# and run the dump again). 16x16 frames, one row, in the order of PIECES_SHEET.names (src/data/sprites.js). Original art.
import sys
from PIL import Image
from artsrc import save_sheet

S = 16
PAL = {
${[...pal].map(([k, c]) => `  ${JSON.stringify(c)}: (${k}),`).join('\n')}
}
ART = [
${out.names.map((n, i) => `  (${JSON.stringify(n)}, [\n${grids[i].map((r) => `    ${JSON.stringify(r)},`).join('\n')}\n  ]),`).join('\n')}
]

def build(path, preview=None):
    img = Image.new('RGBA', (S * len(ART), S), (0, 0, 0, 0))
    for i, (name, rows) in enumerate(ART):
        assert len(rows) == S and all(len(r) == S for r in rows), name
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch != '.': img.putpixel((i * S + x, y), PAL[ch])
    save_sheet(img, path)
    if preview: img.resize((img.width * 4, img.height * 4), Image.NEAREST).save(preview)

if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
`;
writeFileSync(`${ROOT}/tools/sprites/pieces.py`, py);
console.log(`pieces.py: ${out.names.length} frames, ${pal.size} colours`);

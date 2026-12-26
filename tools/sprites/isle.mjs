// 274: writes assets/sprites/isle.png from the island's code art (render/isle.js ISLE_FRAMES), and the place of each
// picture into data/sprites.js ISLE_SHEET:  node tools/sprites/isle.mjs   then   python3 tools/sprites/build_art.py --resized
// The PNG is the art the game shows and may be painted over, so this never writes over one that is there unless told:
//   --rebuild (every picture drawn anew from code: loses anything painted by hand)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ISLE_FRAMES } from '../../src/render/isle.js';
import { writeSheet } from './png.mjs';

const PNG = new URL('../../assets/sprites/isle.png', import.meta.url), DATA = new URL('../../src/data/sprites.js', import.meta.url);
if (existsSync(PNG) && !process.argv.includes('--rebuild')) { console.error('isle.png is there and may be painted by hand: pass --rebuild to draw it anew from code.'); process.exit(1); }
// Shelves, tallest first.
const W = 256, frames = {};
let x = 0, y = 0, shelf = 0;
for (const [k, { w, h }] of Object.entries(ISLE_FRAMES).sort(([, a], [, b]) => b.h - a.h)) {
  if (x + w > W) { x = 0; y += shelf + 1; shelf = 0; }
  frames[k] = [x, y]; x += w + 1; shelf = Math.max(shelf, h);
}
const H = y + shelf;
writeSheet(PNG, W, H, Object.entries(frames).map(([k, [fx, fy]]) => [ISLE_FRAMES[k].brush(), fx, fy]));
const list = Object.entries(frames).map(([k, [a, b]]) => `${k}: [${a}, ${b}]`).join(', ');
writeFileSync(DATA, readFileSync(DATA, 'utf8').replace(/(export const ISLE_SHEET = \{ sheet: 'isle', frames: \{)[^}]*(\} \};)/, `$1 ${list} $2`));
console.log(`isle.png ${W} x ${H}, ${Object.keys(frames).length} pictures`);

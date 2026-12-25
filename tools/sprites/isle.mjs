// 271: writes assets/sprites/isle.png from the island's code art (render/isle.js ISLE_FRAMES), and the place of each
// picture into data/sprites.js ISLE_SHEET:  node tools/sprites/isle.mjs   then   python3 tools/sprites/build_art.py --resized
// The PNG is the art the game shows and may be painted over, so this never writes over one that is there unless told:
//   --rebuild (every picture drawn anew from code: loses anything painted by hand)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { ISLE_FRAMES } from '../../src/render/isle.js';

const PNG = new URL('../../assets/sprites/isle.png', import.meta.url), DATA = new URL('../../src/data/sprites.js', import.meta.url);
if (existsSync(PNG) && !process.argv.includes('--rebuild')) { console.error('isle.png is there and may be painted by hand: pass --rebuild to draw it anew from code.'); process.exit(1); }
// Shelves, tallest first.
const W = 256, frames = {};
let x = 0, y = 0, shelf = 0;
for (const [k, { w, h }] of Object.entries(ISLE_FRAMES).sort(([, a], [, b]) => b.h - a.h)) {
  if (x + w > W) { x = 0; y += shelf + 1; shelf = 0; }
  frames[k] = [x, y]; x += w + 1; shelf = Math.max(shelf, h);
}
const H = y + shelf, raw = Buffer.alloc((W * 4 + 1) * H);
const rgba = (c) => (c[0] === '#' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(255) : c.match(/[\d.]+/g).map(Number).map((v, i) => (i === 3 ? Math.round(v * 255) : v)));
for (const [k, [fx, fy]] of Object.entries(frames)) {
  const b = ISLE_FRAMES[k].brush();
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (b.at(i, j)) raw.set(rgba(b.at(i, j)), (fy + j) * (W * 4 + 1) + 1 + (fx + i) * 4);
}
const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(t.length + 8); out.writeUInt32BE(data.length, 0); t.copy(out, 4); out.writeUInt32BE(crc32(t), t.length + 4); return out; };
const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
writeFileSync(PNG, Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
const list = Object.entries(frames).map(([k, [a, b]]) => `${k}: [${a}, ${b}]`).join(', ');
writeFileSync(DATA, readFileSync(DATA, 'utf8').replace(/(export const ISLE_SHEET = \{ sheet: 'isle', frames: \{)[^}]*(\} \};)/, `$1 ${list} $2`));
console.log(`isle.png ${W} x ${H}, ${Object.keys(frames).length} pictures`);

// Writes the scenery props of render/scenery.js into tools/sprites/scenery.py as letter grids (its PAL, ART and ORDER):
//   node tools/sprites/dump_scenery.mjs && python3 tools/sprites/scenery.py assets/sprites/scenery.png [preview.png]
// The art is plain rectangles, so a stand-in for the canvas is enough: no browser.
import { readFileSync, writeFileSync } from 'node:fs';
import { SCENERY_ART } from '../../src/render/scenery.js';
import { SCENERY_SHEET } from '../../src/data/sprites.js';

const S = 16, FILE = new URL('./scenery.py', import.meta.url), LETTERS = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+-=<>?/~^!;:_|()[]{}'];
for (let c = 0xa1; LETTERS.length < 400; c++) if (c !== 0xad) LETTERS.push(String.fromCharCode(c));
const rgba = (c) => (c[0] === '#' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(255) : c.match(/[\d.]+/g).map(Number).map((v, i) => (i === 3 ? Math.round(v * 255) : v)));
const pal = new Map();
const letter = (px) => { const k = px.join(', '); if (!pal.has(k)) { if (pal.size === LETTERS.length) throw new Error('more colours than letters'); pal.set(k, LETTERS[pal.size]); } return pal.get(k); };
function grid(t, season) {
  const px = Array.from({ length: S * S }, () => null);
  const g = { fillStyle: '#000000', fillRect(x, y, w, h) {
    const c = rgba(this.fillStyle);
    for (let b = Math.max(0, y); b < Math.min(S, y + h); b++) for (let a = Math.max(0, x); a < Math.min(S, x + w); a++) {
      const o = px[b * S + a], k = c[3] / 255;
      if (c[3] === 255 || !o) { px[b * S + a] = c; continue; }
      const al = c[3] + o[3] * (1 - k);
      px[b * S + a] = [0, 1, 2].map((i) => Math.round((c[i] * c[3] + o[i] * o[3] * (1 - k)) / al)).concat(Math.round(al));
    }
  } };
  SCENERY_ART[t](g, 0, 0, { season, snow: season === 'Winter' });
  return Array.from({ length: S }, (_, y) => Array.from({ length: S }, (_, x) => (px[y * S + x] ? letter(px[y * S + x]) : '.')).join(''));
}
const art = SCENERY_SHEET.order.map((t) => `  # ${SCENERY_ART[t].name || 'prop'}\n  '${t}': [\n${SCENERY_SHEET.rows.map((s) => `    [  # ${s.toLowerCase()}\n${grid(t, s).map((row) => `      '${row}',\n`).join('')}    ],\n`).join('')}  ],\n`).join('');
const src = readFileSync(FILE, 'utf8'), from = src.indexOf('PAL = {'), to = src.indexOf('def build(');
writeFileSync(FILE, `${src.slice(0, from)}PAL = {\n${[...pal].map(([k, l]) => `  '${l}': (${k}),\n`).join('')}}\nSEASONS = [${SCENERY_SHEET.rows.map((s) => `'${s}'`).join(', ')}]\nART = {\n${art}}\nORDER = [${SCENERY_SHEET.order.map((t) => `'${t}'`).join(', ')}]\n\n${src.slice(to)}`);
console.log(`${SCENERY_SHEET.order.length} props, ${pal.size} colours`);

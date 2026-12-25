// Puts buildings on buildings.png and buildings-winter.png, and writes src/data/buildings.js: draws every building's
// code art (render/tiles.js, render/houses.js) in a browser, in summer and in winter, and has tools/sprites/outline.py
// pack them. A building already on the sheets stays as it is there, since some were touched up by hand. Nothing to serve:
//   node tools/sprites/buildings.mjs                      adds the new ones, drops those no longer in the game
//   node tools/sprites/buildings.mjs --redraw cottage     also takes these from the code art again (names or the start of
//                                                         one: cottage.ines,barn), over any hand work on them
//   node tools/sprites/buildings.mjs --out dir            a trial run: the three files go to dir instead
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ROOT, arg, chromium, serve } from '../browser.mjs';

const { base, close } = await serve(), b = await chromium.launch(), p = await b.newPage();
await p.goto(`${base}sheet`);   // no such page: an empty one, with no game running and no sheet loaded, so it is always the code art
const art = await p.evaluate(async () => {
  const [{ OBJECT_ART, FRONT, buildingKey }, { MAPS }, { PAL }, { SITES }] = await Promise.all(['/src/render/tiles.js', '/src/data/maps.js', '/src/data/seasons.js', '/src/systems/sites.js'].map((f) => import(f)));
  // Every one in the game (on any map, every farm site built and under construction, every shop front), drawn alone at
  // its full size in both seasons. Each comes back cropped, with its offset from its tile.
  const list = new Map();
  const add = (o) => { const k = buildingKey(o); if (OBJECT_ART[o.art] && !list.has(k)) list.set(k, o); };   // the boat is drawn afloat (systems/shore.js)
  Object.values(MAPS).forEach((m) => (m.objects || []).forEach(add));
  Object.entries(SITES).forEach(([site, s]) => { const f = s.def.footprint; [s.art, 'scaffold'].forEach((art) => add({ art, x: 0, y: 0, w: f.w, h: f.h, site })); });
  Object.keys(FRONT).forEach((kind) => add({ art: 'storefront', kind, x: 0, y: 0 }));
  const O = 8, CW = 48 * 16, CH = 40 * 16;
  const shot = (o, pal) => { const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const g = cv.getContext('2d'); OBJECT_ART[o.art](g, pal, { ...o, x: O, y: O }); return g.getImageData(0, 0, CW, CH).data; };
  const kept = [...new Set(Object.values(MAPS).flatMap((m) => (m.objects || []).filter((o) => !OBJECT_ART[o.art]).map(buildingKey)))];   // on the sheet only
  return { kept, buildings: [...list].map(([key, o]) => {
    const both = [shot(o, PAL.Summer), shot(o, PAL.Winter)];
    let x0 = CW, y0 = CH, x1 = -1, y1 = -1;
    for (const d of both) for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (d[(y * CW + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, crop = (d) => { const out = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let c = 0; c < 4; c++) out.push(d[(y * CW + x) * 4 + c]); return out; };
    return { key, w, h, dx: x0 - O * 16, dy: y0 - O * 16, summer: crop(both[0]), winter: crop(both[1]) };
  }) };
});
await b.close(); close();
const out = arg('out', ''), redraw = arg('redraw', ''), tmp = mkdtempSync(join(tmpdir(), 'buildings-')), json = join(tmp, 'art.json');
try {
  if (out) mkdirSync(out, { recursive: true });
  writeFileSync(json, JSON.stringify(art));
  const to = out ? [resolve(out), join(resolve(out), 'buildings.js')] : ['assets/sprites'];
  execFileSync('python3', ['tools/sprites/outline.py', json, ...to, ...(redraw ? [`--redraw=${redraw}`] : [])], { cwd: ROOT, stdio: 'inherit' });
} finally { rmSync(tmp, { recursive: true }); }

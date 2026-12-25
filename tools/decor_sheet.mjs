// The decor sheet (roadmap 229): every piece of decor indoors, drawn by the game's own code, beside the note a player
// reads when they look at it. One look tells whether the art shows what the words say.
//
//   node tools/decor_sheet.mjs                    every piece with a note, room by room
//   node tools/decor_sheet.mjs --rooms nell,lodge only these
//   node tools/decor_sheet.mjs --only plain       only those that say their kind's own art is enough
//   node tools/decor_sheet.mjs --only things      the parts to build with: every thing, quilt, hanging and shelf of books, by name
//   node tools/decor_sheet.mjs --only seasons     a window, hearth, pot and vase in every season and dressed for every festival
//   node tools/decor_sheet.mjs --out dir          where the pictures go (default decor/)
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { ROOT, arg, chromium, serve } from './browser.mjs';

const OUT = resolve(arg('out', join(ROOT, 'decor'))), ROOMS = arg('rooms', '').split(',').filter(Boolean), ONLY = arg('only', '');
await mkdir(OUT, { recursive: true });
const { base, close } = await serve(), browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } }), errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${base}icon-sheet`);   // no such page: an empty one the game's modules can be loaded into, with no game running
const sheets = await page.evaluate(async ({ rooms, only }) => {
  const [{ INTERIORS, PIECES, piecesOf }, { VENUES }, { drawPiece }, { ROOM_ART }] = await Promise.all(['/src/data/interiors.js', '/src/data/venues.js', '/src/render/interiors.js', '/src/data/roomArt.js'].map((f) => import(f)));
  document.body.innerHTML = '<style>html,body{overflow:visible!important;height:auto!important}body{display:block!important;background:#e9e2d2;margin:0;font:15px/1.35 sans-serif;color:#2b211a}.s{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;padding:10px;width:1480px}.s h2{grid-column:1/-1;margin:4px 0;font-size:18px}.p{background:#fffaf0;padding:6px;border-radius:4px}.p canvas{image-rendering:pixelated;display:block;max-width:100%;margin-bottom:4px}</style>';
  const Z = 4, sheet = (id) => { const s = document.createElement('div'); s.className = 's'; s.id = id; document.body.append(s); return s; };
  const card = (s, w, h, draw, words) => {
    const d = document.createElement('div'), cv = document.createElement('canvas'), W = w + 8, H = h + 26; d.className = 'p';
    Object.assign(cv, { width: W * Z, height: H * Z }); const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.scale(Z, Z);
    c.fillStyle = '#cdbf9c'; c.fillRect(0, 0, W, H); c.translate(4, 22); draw(c);
    d.append(cv, words); s.append(d);
  };
  const named = (kind) => [...new Set(Object.keys(ROOM_ART).filter((n) => n.startsWith(`${kind}.`)).map((n) => n.split('.')[1]))];
  const { onSheet, ready } = await import('/src/render/sheets.js');   // the pictures, before anything is drawn
  const SHEETS = ['rooms', 'rooms-dye', 'furniture'];
  await new Promise((ok) => { const done = () => SHEETS.map(ready).every(Boolean) && ok(); onSheet(done); done(); });
  const ids = [];
  if (only === 'things') {
    const s = sheet('things'); ids.push('things');
    for (const k of named('thing')) card(s, 16, 16, (c) => drawPiece(c, { k: 'crate', x: 0, y: 0, w: 1, h: 1, top: [k] }), `top: ${k}`);
    for (const k of named('quilt')) card(s, 16, 32, (c) => drawPiece(c, { k: 'bed', x: 0, y: 0, w: 1, h: 2, quilt: k }), `quilt: ${k}`);
    for (const k of named('hang')) card(s, 32, 16, (c) => drawPiece(c, { k: 'herbs', x: 0, y: 0, w: 2, h: 1, hang: k }), `hang: ${k}`);
    for (const k of named('books')) card(s, 32, 16, (c) => drawPiece(c, { k: 'bookcase', x: 0, y: 0, w: 2, h: 1, books: k }), `books: ${k}`);
    return ids;
  }
  if (only === 'seasons') {
    const [{ G }, { DRESS }] = await Promise.all(['/src/core/game.js', '/src/render/outlook.js'].map((f) => import(f)));
    const s = sheet('seasons'); s.style.gridTemplateColumns = 'repeat(4,1fr)'; ids.push('seasons');
    const wall = { k: 'window', y: 0, w: 1, h: 2, wall: true, c: ['#e2707a', '#f4ead2'] };
    const show = (words, outlook, time = 720) => { G.S = { time }; G.outlook = outlook; card(s, 80, 32, (c) => { for (const x of [0, 1, 2]) drawPiece(c, { ...wall, x }); c.translate(48, 0); drawPiece(c, { k: 'hearth', x: 0, y: 0, w: 2, h: 1 }); drawPiece(c, { k: 'flowers', x: 0, y: 1, w: 1, h: 1 }); drawPiece(c, { k: 'nightstand', x: 1, y: 1, w: 1, h: 1, top: ['vase'] }); }, words); };
    for (const season of ['Spring', 'Summer', 'Autumn', 'Winter']) show(season, { season });
    show('Winter, dusk, snowing', { season: 'Winter', snowing: true }, 1100); show('Autumn, night', { season: 'Autumn' }, 1300); show('The desert', { season: 'Winter', dry: true }); show('Your own house, for a festival', { season: 'Winter', own: true });
    for (const festival of Object.keys(DRESS)) show(festival, { season: 'Summer', festival });
    return ids;
  }
  const all = [...Object.keys(INTERIORS), ...Object.keys(VENUES)].filter((id) => !rooms.length || rooms.includes(id)); let s = null, n = 0;
  for (const id of all) {
    const list = piecesOf(id).filter((p) => p.note && p.k !== 'attendant' && (only !== 'plain' || p.plain));
    if (!list.length) continue;
    if (!s || n + list.length > 48) { s = sheet(`decor-${ids.length + 1}`); ids.push(s.id); n = 0; }
    n += list.length; s.append(Object.assign(document.createElement('h2'), { textContent: id }));
    for (const p of list) card(s, p.w * 16, p.h * 16, (c) => drawPiece(c, { ...p, x: 0, y: 0 }), `${p.plain ? '(plain) ' : ''}${PIECES[p.k].name}: ${p.note}`);
  }
  return ids;
}, { rooms: ROOMS, only: ONLY });
for (const id of sheets) await page.locator(`#${id}`).screenshot({ path: join(OUT, `${id}.png`) });
await browser.close(); close();
console.log(errors.length ? `Errors:\n${errors.join('\n')}` : `${sheets.length} sheets in ${OUT}`);
process.exit(errors.length ? 1 : 0);

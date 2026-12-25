// The homes sheet (roadmap 268): every neighbour's home, outside and in, drawn by the game's own code with the name
// under it. Cover the names: if you cannot tell whose house it is, it is not done.
//
//   node tools/homes_sheet.mjs                     every house from the lane, in summer and in winter, and every inside
//   node tools/homes_sheet.mjs --homes ines,kit    only these
//   node tools/homes_sheet.mjs --only outside      or: inside, live (as played: at night with the owner in, in a storm)
//   node tools/homes_sheet.mjs --code              the houses from the code art, not the painted sheets
//   node tools/homes_sheet.mjs --out dir           where the pictures go (default polish/homes/)
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { ROOT, arg, chromium, intoGame, serve } from './browser.mjs';

const OUT = resolve(arg('out', join(ROOT, 'polish/homes'))), PICK = arg('homes', '').split(',').filter(Boolean), ONLY = arg('only', '');
await mkdir(OUT, { recursive: true });
const { base, close } = await serve(), browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1560, height: 900 } }), errors = [];
page.on('pageerror', (e) => errors.push(e.message));
if (process.argv.includes('--code')) await page.route('**/assets/sprites/buildings*.png', (r) => r.abort());
await page.goto(base); await intoGame(page);

const shots = await page.evaluate(async ({ pick, only }) => {
  const [{ HOMES, livesWith }, { MAPS }, { G }, R, { SEASON_LENGTH }, { ready }] = await Promise.all(['/src/data/homes.js', '/src/data/maps.js', '/src/core/game.js', '/src/render/renderer.js', '/src/data/seasons.js', '/src/render/sheets.js'].map((f) => import(f)));
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  G.paused = true; G.S.time = 12 * 60;
  const ids = Object.keys(HOMES).filter((id) => HOMES[id].cottage && (!pick.length || pick.includes(id)));
  const box = Object.assign(document.createElement('div'), { id: 'homes' });
  document.body.append(Object.assign(document.createElement('style'), { textContent: '#homes{position:absolute;left:0;top:0;z-index:99999;background:#e9e2d2;font:16px/1.3 sans-serif;color:#2b211a}#homes .s{display:grid;gap:8px;padding:10px;width:1540px}#homes .p{background:#fffaf0;padding:6px;border-radius:4px}#homes canvas{image-rendering:pixelated;display:block;width:100%}html,body{overflow:visible!important;height:auto!important}' }), box);
  const sheet = (id, cols) => { const s = Object.assign(document.createElement('div'), { className: 's', id }); s.style.gridTemplateColumns = `repeat(${cols},1fr)`; box.append(s); return s; };
  const card = (s, src, x, y, w, h, z, words) => { const d = Object.assign(document.createElement('div'), { className: 'p' }), cv = Object.assign(document.createElement('canvas'), { width: w * z, height: h * z }), c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(src, x, y, w, h, 0, 0, w * z, h * z); d.append(cv, words); s.append(d); };
  const [{ piecesOf, planOf }, { drawPiece, drawRug }] = await Promise.all(['/src/data/interiors.js', '/src/render/interiors.js'].map((f) => import(f)));
  const furnished = (id) => {   // the rooms, the rugs, what hangs on the walls, then the furniture from the back
    const cv = Object.assign(document.createElement('canvas'), { width: 384, height: 256 }), c = cv.getContext('2d'), P = piecesOf(id);
    c.drawImage(R.backgroundCanvas(`home_${id}`), 0, 0); (planOf(id).rugs || []).forEach((g) => drawRug(c, g));
    for (const p of [...P.filter((q) => q.walk || q.wall), ...P.filter((q) => !q.walk && !q.wall).sort((a, b) => a.y + a.h - b.y - b.h)]) drawPiece(c, p);
    return cv;
  };
  const names = (id) => livesWith(id).map((k) => k[0].toUpperCase() + k.slice(1)).join(', '), out = [];
  if (!only || only === 'outside') for (const [season, n] of [['summer', 1], ['winter', 3]]) {
    G.S.day = n * SEASON_LENGTH + 5;
    for (const id of ids) R.backgroundCanvas(HOMES[id].map);
    await wait(2500);   // the sheets it asked for load
    const s = sheet(`outside-${season}`, 6); out.push(s.id);
    for (const id of ids) { const { map, cottage: [x, y] } = HOMES[id]; card(s, R.backgroundCanvas(map), x * 16 - 16, y * 16 - 24, 80, 72, 3, names(id)); }
  }
  G.S.day = SEASON_LENGTH + 5;
  if (!only || only === 'inside') {
    for (const id of ids) R.backgroundCanvas(`home_${id}`);
    ids.forEach(furnished); await wait(1500);
    for (let i = 0; i < ids.length; i += 6) { const s = sheet(`inside-${i / 6 + 1}`, 2); out.push(s.id); for (const id of ids.slice(i, i + 6)) card(s, furnished(id), 0, 0, 384, 256, 2, names(id)); }
  }
  // As played: the game's own picture, stood below the door, so what is drawn over a house shows (lit glass, smoke,
  // shutters, Wilmot's clock).
  if (!only || only === 'live') {
    const [{ NPCRT }, { homeMap }, { views }] = await Promise.all(['/src/systems/npcs.js', '/src/data/homes.js', '/src/render/views.js'].map((f) => import(f)));
    const game = document.querySelector('#game'), frames = (n) => new Promise((ok) => { const f = () => (n-- ? requestAnimationFrame(f) : ok()); f(); });
    for (const [mode, time, weather] of [['night', 22 * 60, 'sun'], ['storm', 11 * 60, 'storm']]) {
      const s = sheet(`live-${mode}`, 6); out.push(s.id);
      for (const id of ids) {
        const { map, cottage: [x, y] } = HOMES[id];
        Object.assign(G.S, { map, x: x * 16 + 24, y: y * 16 + 44, dir: 'down', time, weather }); G.paused = false;
        await wait(700); G.paused = true;
        NPCRT.forEach((n) => { if (HOMES[n.id]) n.map = homeMap(n.id); }); G.S.time = time; await frames(3);
        const v = views()[0], z = game.width / v.w;
        card(s, game, Math.round((x * 16 - 16 - v.cam) * z), Math.round((y * 16 - 24 - v.camY) * z), 80 * z, 72 * z, 3 / z, names(id));
      }
    }
  }
  return out;
}, { pick: PICK, only: ONLY });
for (const id of shots) await page.locator(`#homes #${id}`).screenshot({ path: join(OUT, `${id}.png`) });
await browser.close(); close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${shots.length} sheets in ${OUT}`);

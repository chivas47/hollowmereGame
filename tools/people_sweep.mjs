// People sweep: everything a person can look like, drawn by the game itself and seen from all four sides, as contact
// sheets to look at. No test can tell that a moustache reads as a nose; run this after any change to art/person3, the
// person build (tools/sprites/people.py) or a look in src/data, and look at the sheets. The styles are read from the
// sheet, so a new one is on it by itself.
//
//   node tools/people_sweep.mjs                     every sheet, output in polish/people/
//   node tools/people_sweep.mjs --only hair,beards  neighbours, hair, beards, faces, hats, shirts, outfits, poses, bodies, children, walk
//   node tools/people_sweep.mjs --against main      each sheet with the same one from that revision above it
//   node tools/people_sweep.mjs --zoom 8            larger (4 unless given)
//   node tools/people_sweep.mjs --out /tmp/p
//
// Exit code 1 if anything errored. Needs Playwright with Chromium, like tools/polish_sweep.mjs.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { extname, join, normalize, resolve } from 'node:path';
import { createRequire } from 'node:module';

const ROOT = resolve(new URL('..', import.meta.url).pathname), run = promisify(execFile);
const arg = (name, dflt) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1]; };
const OUT = resolve(arg('out', join(ROOT, 'polish', 'people'))), ONLY = arg('only', '').split(',').filter(Boolean), AGAINST = arg('against', ''), ZOOM = +arg('zoom', 4);

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = createRequire(join(process.execPath, '../../lib/node_modules/'))('playwright')); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const now = (path) => readFile(join(ROOT, path));
const then = async (path) => (await run('git', ['show', `${AGAINST}:${path}`], { cwd: ROOT, encoding: 'buffer', maxBuffer: 1 << 26 })).stdout;
async function serve(read) {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '').replace(/^\//, '') || 'index.html';
    try { const body = await read(path); res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return server;
}

// Runs in the page: { sheet: data URL }
async function draw({ only, title, z }) {
  const { drawPerson } = await import('/src/render/sprites.js'), { ready } = await import('/src/render/sheets.js');
  const { NPCS } = await import('/src/data/npcs.js'), { PERSON } = await import('/src/data/person.js');
  const { CLOTHES } = await import('/src/data/clothing.js');
  const { playerPal, DEFAULT_PROFILE } = await import('/src/data/profile.js');
  for (let i = 0; i < 100 && !ready(PERSON.sheet); i++) await new Promise((r) => setTimeout(r, 100));
  if (!ready(PERSON.sheet)) throw new Error('the person sheet did not load');
  const you = { ...playerPal(DEFAULT_PROFILE), long: false }, st = PERSON.styles;
  // dark, fair and grey hair on light and dark skin: what reads on one may vanish on another
  const TONES = { '': {}, fair: { hair: '#e0b860', skin: '#f6d7b8' }, dark: { hair: '#2b211a', skin: '#8a5a3a' } };
  const each = (list, look, tones = ['']) => list.flatMap((k) => tones.map((t) => [`${k} ${t}`, { ...you, ...TONES[t], ...look(k) }]));
  const all = Object.keys(TONES), bodies = [['adult', {}], ...st.body.map((b) => [b, { bodyType: b }]), ['child', { small: true }]];
  const sheets = {
    neighbours: () => NPCS.map((n) => [n.name, n.pal]),
    hair: () => each(st.hair, (hairStyle) => ({ hairStyle }), all),
    beards: () => each(st.beard, (beard) => ({ beard }), all),
    faces: () => ['eyes', 'brows', 'nose', 'mouth', 'face', 'mark'].flatMap((k) => each(st[k] || [], (v) => ({ [k]: v }))),
    hats: () => each(st.hat, (hatStyle) => ({ hat: '#c8352f', hatStyle }), ['', 'fair']),
    shirts: () => Object.entries(CLOTHES).filter(([, d]) => d.slot === 'shirt').flatMap(([k, d]) => [['', {}], ...bodies.filter(([b, B]) => B.bodyType).map(([b, B]) => [b, B]), ['dyed', { shirt: '#5f8fb5' }],
      ['check', { shirtPattern: 'check' }], ['overalls', { outfit: 'overalls', pants: '#3f5a7a' }], ['cardigan', { jacket: 'cardigan', acc: '#a5753f' }], ['short sleeves', { sleeves: 'short' }]]
      .map(([n, B]) => [`${k} ${n}`, { ...you, hat: null, shirt: d.color, top: d.style, ...B }])),   // 249
    outfits: () => bodies.filter(([, B]) => !B.small).flatMap(([b, B]) => st.outfit.map((outfit) => [`${outfit} ${b}`, { ...you, ...B, outfit, acc: '#a5753f' }])),
    poses: () => [...bodies, ['cardigan', { jacket: 'cardigan', acc: '#a5753f' }], ['coat', { jacket: 'coat', acc: '#6e5a46' }], ...['workapron', 'waistcoat', 'downcoat', 'frostcoat'].map((k) => [k, { jacket: CLOTHES[k].style, acc: CLOTHES[k].color }]), ['dress', { outfit: 'dress' }], ['short sleeves', { sleeves: 'short' }],
      ['mittens', { mittens: true, scarf: '#c8352f' }], ['vest', { top: 'vest', shirt: '#e8ac4e' }], ['sailor', { top: 'sailor', shirt: '#384a78' }], ['sailor short', { top: 'sailor', shirt: '#384a78', sleeves: 'short' }]]
      .flatMap(([b, B]) => Object.keys(PERSON.poses).map((act) => [`${act} ${b}`, { ...you, hat: null, ...B }, undefined, act])),   // 249
    bodies: () => bodies.map(([b, B]) => [b, { ...you, ...B }]),
    children: () => each(st.hair, (hairStyle) => ({ hairStyle, small: true })),
    walk: () => bodies.flatMap(([b, B]) => PERSON.walk.map((s, i) => [`${b} step ${i + 1}`, { ...you, ...B }, i])),
  };
  const out = {};
  for (const [name, items] of Object.entries(sheets)) {
    if (only.length && !only.includes(name)) continue;
    const list = items(), step = PERSON.w + 2, w = 4 * step + 6, h = PERSON.h + 16, per = name === 'walk' ? PERSON.walk.length : name === 'outfits' ? st.outfit.length : name === 'poses' ? Object.keys(PERSON.poses).length : 6;
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = per * w * z; cv.height = (Math.ceil(list.length / per) * h + 10) * z;
    g.imageSmoothingEnabled = false; g.scale(z, z); g.fillStyle = '#7a9a5a'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#1e1a14'; g.font = '6px sans-serif'; g.fillText(`${name}, ${title}`, 3, 7);
    list.forEach(([label, look, frame, act], i) => {
      const x = (i % per) * w, y = Math.floor(i / per) * h + 10, moving = frame !== undefined;
      ['down', 'right', 'left', 'up'].forEach((d, k) => drawPerson(g, x + 3 + PERSON.w / 2 + k * step, y + PERSON.h + 5, d, moving, moving ? (frame + 0.5) / 12 : 0, look, 0, { act }));
      g.fillStyle = '#1e1a14'; g.fillText(label, x + 3, y + PERSON.h + 12);
    });
    out[name] = cv.toDataURL('image/png');
  }
  return out;
}

const errors = [], browser = await chromium.launch();
async function shoot(read, title) {
  const server = await serve(read), page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(`${title}: ${e.message}`));
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    return await page.evaluate(draw, { only: ONLY, title, z: ZOOM });
  } catch (e) { errors.push(`${title}: ${e.message}`); return {}; }
  finally { await page.close(); server.close(); }
}
const [after, before] = await Promise.all([shoot(now, 'now'), AGAINST ? shoot(then, AGAINST) : {}]);
const page = await browser.newPage();
await mkdir(OUT, { recursive: true });
for (const [name, url] of Object.entries(after)) {
  const png = !before[name] ? url : await page.evaluate(async (urls) => {
    const ims = await Promise.all(urls.map(async (u) => { const m = new Image(); m.src = u; await m.decode(); return m; }));
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = Math.max(...ims.map((m) => m.width)); cv.height = ims.reduce((n, m) => n + m.height, 0);
    let y = 0; for (const m of ims) { g.drawImage(m, 0, y); y += m.height; }
    return cv.toDataURL('image/png');
  }, [before[name], url]);
  await writeFile(join(OUT, `${name}.png`), Buffer.from(png.split(',')[1], 'base64'));
}
await browser.close();
if (!Object.keys(after).length) errors.push('no sheet was drawn');
console.log(`${Object.keys(after).join(', ')} in ${OUT}; ${errors.length} errors${errors.map((e) => `\n  ${e}`).join('')}`);
process.exit(errors.length ? 1 : 0);

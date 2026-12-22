// Weapon sweep: plays the real game in Chromium and photographs every weapon in the farmer's hand, its swings frozen
// partway, facing each way. One contact sheet (weapons.png), a row per weapon, the art at 3x: the icon, the first cut
// just started, halfway and done, then the next step of its combo as it lands. For the before and after of weapon art
// (tools/sprites/weapons.py) and of anything that changes how a thing is held (render/animation.js, data/holding.js).
//
//   node tools/weapon_sweep.mjs                        every weapon as forged, output in polish/weapons/
//   node tools/weapon_sweep.mjs --weapons saber,club   only these
//   node tools/weapon_sweep.mjs --tier 3               at a temper tier (0 to 3)
//   node tools/weapon_sweep.mjs --tools                the hoe, pick, axe, can and pan instead (tools.png), at an upgrade --tier
//   node tools/weapon_sweep.mjs --out /tmp/w
//
// Exit code 1 if anything errored. Needs Playwright with Chromium, like tools/polish_sweep.mjs.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { createRequire } from 'node:module';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const arg = (name, dflt) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1]; };
const OUT = resolve(arg('out', join(ROOT, 'polish', 'weapons')));
const ONLY = arg('weapons', '').split(',').filter(Boolean), TIER = +arg('tier', 0), TOOLS = process.argv.includes('--tools');

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = createRequire(join(process.execPath, '../../lib/node_modules/'))('playwright')); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const file = path.endsWith('/') ? path + 'index.html' : path;
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(await readFile(join(ROOT, file)));
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const { WEAPONS } = await import(join(ROOT, 'src/data/weapons.js'));
const KEYS = TOOLS ? ['hoe', 'pick', 'axe', 'can', 'pan'] : Object.keys(WEAPONS).filter((k) => !ONLY.length || ONLY.includes(k));
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(BASE);
await page.waitForTimeout(1500);
// v271: the title screen: Continue a seeded save, else New farm (into an empty slot).
const cont = page.locator('#titleButtons [data-title="continue"]');
if (await cont.isVisible().catch(() => false)) await cont.click();
else if (await page.locator('#titleButtons [data-title="new"]').isVisible().catch(() => false)) await page.locator('#titleButtons [data-title="new"]').click();
await page.waitForTimeout(400);
for (let i = 0; i < 12; i++) {   // farmer creation and the arrival pages, then skip the opening
  const btn = page.getByRole('button', { name: /^(Start farming|Next)$/ }).first();
  if (!(await btn.isVisible().catch(() => false))) break;
  await btn.click(); await page.waitForTimeout(250);
}
await page.keyboard.down('Escape'); await page.waitForTimeout(2000); await page.keyboard.up('Escape');
await page.addStyleTag({ content: '#toast, #toast2, #goal, .goal { display: none !important; }' });   // notices (level-ups, floor names) would cover the close-ups

const sheet = await page.evaluate(async ([keys, tier]) => {
  const { G } = await import('/src/core/game.js');
  const { WEAPONS } = await import('/src/data/weapons.js');
  const { COMBO } = await import('/src/data/animation.js');
  const { weaponArt } = await import('/src/data/sprites.js');
  const { swingLook } = await import('/src/systems/monsters.js');
  const { playAnim } = await import('/src/systems/animation.js');
  const { drawIcon } = await import('/src/render/icons.js');
  const { views } = await import('/src/render/views.js');
  Object.assign(G.S, { map: 'farm', x: 12 * 16 + 8, y: 9 * 16 + 12, time: 12 * 60, weather: 'sun', debris: {} });
  G.S.firstWeek.guide.off = G.S.firstWeek.over = true;
  const frame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  const DIRS = ['right', 'down', 'left', 'up'], CUT = [0.12, 0.3, 1], W = 84, H = 74, Z = 3, LEFT = 150, TOP = 20;
  const cols = DIRS.length * (CUT.length + 1), cv = document.createElement('canvas');
  cv.width = LEFT + cols * W * Z; cv.height = TOP + keys.length * H * Z;
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  c.fillStyle = '#2b2620'; c.fillRect(0, 0, cv.width, cv.height); c.font = '14px sans-serif';
  const game = document.querySelector('#game');
  const shoot = async (kind, st, last, art, dir, p, x, y) => {
    G.S.dir = dir; G.fx.parts.length = 0; G.fx.floats.length = 0; G.S.hp = G.S.maxHp;
    playAnim('sword', { ...swingLook(kind, st, last, 1, tier), hit: true });
    Object.assign(G.anim, { key: art, t: G.anim.dur * Math.min(p, 0.999), hold: 1e9 });
    await frame();
    const v = views()[0];
    c.drawImage(game, Math.round(G.S.x - v.cam - W / 2), Math.round(G.S.y - v.camY - 46), W, H, x, y, W * Z - 2, H * Z - 2);
  };
  for (const [n, k] of keys.entries()) {
    if (!WEAPONS[k]) {   // 189: a tool: raised, coming down, landed, done
      const y = TOP + n * H * Z; c.fillStyle = '#f4ead2'; c.fillText(k, 8, y + 20); G.S.upgrades = { ...G.S.upgrades, [k]: tier };
      for (const [d, dir] of DIRS.entries()) for (const [i, p] of [0.35, 0.55, 0.72, 1].entries()) {
        G.S.dir = dir; G.fx.parts.length = 0; playAnim(k, { hit: true }); Object.assign(G.anim, { t: G.anim.dur * Math.min(p, 0.999), hold: 1e9 });
        await frame(); const v = views()[0];
        c.drawImage(game, Math.round(G.S.x - v.cam - W / 2), Math.round(G.S.y - v.camY - 46), W, H, LEFT + (d * 4 + i) * W * Z, y, W * Z - 2, H * Z - 2);
      }
      continue;
    }
    const { kind, name } = WEAPONS[k], steps = COMBO[kind], art = weaponArt(k, tier), y = TOP + n * H * Z;
    const icon = document.createElement('canvas'); icon.width = icon.height = 32; drawIcon(icon.getContext('2d'), 'sword', art);
    c.fillStyle = '#6a5038'; c.fillRect(8, y + 8, 96, 96); c.drawImage(icon, 8, y + 8, 96, 96); c.fillStyle = '#f4ead2'; c.fillText(name, 8, y + 124);
    for (const [d, dir] of DIRS.entries()) {
      const x = LEFT + d * (CUT.length + 1) * W * Z;
      if (!n) c.fillText(dir, x + 4, 14);
      for (const [i, p] of CUT.entries()) await shoot(kind, steps[0], false, art, dir, p, x + i * W * Z, y);
      const st = steps.find((s) => s.chop || s.stab || s.slam) || steps[1];
      await shoot(kind, st, st === steps[steps.length - 1], art, dir, st.slam ? 0.65 : 0.5, x + CUT.length * W * Z, y);
    }
  }
  G.anim = null;
  return cv.toDataURL();
}, [KEYS, TIER]);
await writeFile(join(OUT, TOOLS ? 'tools.png' : 'weapons.png'), Buffer.from(sheet.split(',')[1], 'base64'));
await writeFile(join(OUT, 'errors.txt'), errors.join('\n') || 'none\n');
console.log(`${KEYS.length} weapons in ${OUT}; ${errors.length} errors`);
await browser.close();
server.close();
process.exit(errors.length ? 1 : 0);

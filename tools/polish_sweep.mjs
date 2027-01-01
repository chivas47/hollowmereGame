// Polish sweep: plays the real game in Chromium and collects what a player would notice.
// Visits every map (morning and night), every season on the farm and in town, a phone-sized screen,
// every old save in tests/saves, and each map drawn whole (425: whole_maps.mjs, into whole/); screenshots each stop and logs console errors, page errors,
// failed file loads and slow frames. Output feeds the polish workflow in docs/POLISH.md.
//
//   node tools/polish_sweep.mjs                 all stops, report in polish/
//   node tools/polish_sweep.mjs --maps farm,town --out /tmp/sweep
//   node tools/polish_sweep.mjs --quick         one stop per map, no seasons, saves or whole maps
//   node tools/polish_sweep.mjs --panels        only the menus, their tabs and every dialog, desktop and phone (a minute)
//
// Exit code 1 if anything errored (console, page or a failed load), so CI can gate on it.
// Needs Playwright with Chromium (preinstalled in Claude Code cloud sessions; in CI, see polish.yml).
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { intoGame } from './browser.mjs';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const arg = (name, dflt) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1]; };
const flag = (name) => process.argv.includes(`--${name}`);
const OUT = resolve(arg('out', join(ROOT, 'polish')));
const QUICK = flag('quick'), PANELS_ONLY = flag('panels');
const ONLY = arg('maps', '')?.split(',').filter(Boolean);

// Playwright: from the project if installed, else the globally installed copy.
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = createRequire(join(process.execPath, '../../lib/node_modules/'))('playwright')); }

// A tiny static server, so the sweep needs nothing but Node and Playwright.
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const file = path.endsWith('/') ? path + 'index.html' : path;
    const body = await readFile(join(ROOT, file));
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const { MAPS, SOLID } = await import(join(ROOT, 'src/data/maps.js'));
const { SEASONS, SEASON_LENGTH } = await import(join(ROOT, 'src/data/seasons.js'));
const { T, SAVE_KEY, SLOT_KEY } = await import(join(ROOT, 'src/core/constants.js'));

// A walkable tile for maps without a spawn: the open tile nearest the middle.
function standOn(id) {
  const m = MAPS[id];
  if (m.spawn) return m.spawn;
  const g = m.grid, cx = g[0].length / 2, cy = g.length / 2;
  let best = null, bd = Infinity;
  g.forEach((row, y) => [...row].forEach((c, x) => {
    const d = (x - cx) ** 2 + (y - cy) ** 2;
    if (!SOLID.has(c) && d < bd) { bd = d; best = { x, y, dir: 'down' }; }
  }));
  return best || { x: 1, y: 1, dir: 'down' };
}

const stops = [];
const { FESTIVAL_ONLY, takeWhole, wholeStops } = await import('./whole_maps.mjs');   // the hedge maze
const { underSky } = await import(join(ROOT, 'src/data/weather.js'));
const maps = Object.keys(MAPS).filter((id) => !FESTIVAL_ONLY.has(id) && (!ONLY.length || ONLY.includes(id)));
for (const id of maps) {
  stops.push({ name: `${id}-morning`, map: id, time: 9 * 60 });
  // Night only where the sky shows, plus the farmhouse and its rooms (lamps); caves look the same at any hour.
  if (!QUICK && (underSky(id) || MAPS[id].base === 'house' || id === 'house')) stops.push({ name: `${id}-night`, map: id, time: 22 * 60 });
}
if (!QUICK) for (const id of ['farm', 'town'].filter((m) => maps.includes(m)))
  SEASONS.forEach((s, i) => stops.push({ name: `${id}-${s}`, map: id, time: 13 * 60, day: i * SEASON_LENGTH + 5 }));
// Fourth sweep: weather on the three busiest outdoor maps (snow in winter, silvermist in summer, as the game rolls them)
const WEATHER_DAYS = { rain: 5, storm: SEASON_LENGTH + 5, snow: 3 * SEASON_LENGTH + 5, mist: SEASON_LENGTH + 12 };
if (!QUICK) for (const id of ['farm', 'town', 'wilds'].filter((m) => maps.includes(m)))
  for (const [w, day] of Object.entries(WEATHER_DAYS)) stops.push({ name: `${id}-${w}`, map: id, time: 11 * 60, day, weather: w });
// Roadmap 138b: a falling mind at 3:30 am, the darkest hour (the vignette by stage; when shaken, a phantom of each kind and a glimpse).
for (const [id, v] of [['farm', 45], ['farm', 25], ['farm', 8], ['house', 25]].filter(([m]) => maps.includes(m)))
  stops.push({ name: `${id}-sanity-${v}`, map: id, time: 27 * 60 + 30, sanity: v });
// 140c: tips no longer carry from one stop to the next (all are marked seen), so one stop shows a tip box on purpose.
if (maps.includes('farm')) stops.push({ name: 'farm-tip', map: 'farm', time: 22 * 60, tip: 'late' });

const issues = [];   // { stop, kind, text }
const note = (stop, kind, text) => issues.push({ stop, kind, text: String(text).slice(0, 400) });

async function openPage(browser, viewport, stopName, save, device = {}) {
  const ctx = await browser.newContext({ viewport, ...device });
  if (save) await ctx.addInitScript(([s, key, slotKey]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); localStorage.setItem(slotKey, '1'); localStorage.setItem(key, s); }, [save, SAVE_KEY, SLOT_KEY]);
  const page = await ctx.newPage();
  const ref = { stop: stopName };
  // Only the game's own files count: an off-site font failing (offline, a blocked proxy) is not a game bug.
  const ours = (url) => !url || url.startsWith(BASE);
  page.on('console', (m) => { if (m.type() === 'error' && ours(m.location()?.url)) note(ref.stop, 'console', m.text()); });
  page.on('pageerror', (e) => note(ref.stop, 'page error', e.stack || e.message));
  page.on('requestfailed', (r) => { if (ours(r.url())) note(ref.stop, 'load failed', r.url().replace(BASE, '')); });
  page.on('response', (r) => { if (r.status() >= 400 && ours(r.url())) note(ref.stop, 'load failed', `${r.status()} ${r.url().replace(BASE, '')}`); });
  await page.goto(BASE);
  await intoGame(page);   // 425: past the title and the arrival, however slow the machine is
  await skipCutscenes(page);
  // 140c: what one stop leaves on screen is not the next stop's: the tip being shown (every tip is marked seen, so
  // none queues; the tip stop brings one back), the notices, the visions.
  await page.evaluate(() => { window.fresh = async () => {
    const { G } = await import('/src/core/game.js'), { TIPS } = await import('/src/data/tips.js');
    G.S.tips = [...new Set([...(G.S.tips || []), ...TIPS.map((t) => t.id)])];
    (await import('/src/systems/tips.js')).dismissTip();
    for (const id of ['toast', 'toast2']) document.getElementById(id)?.replaceChildren();
    (await import('/src/systems/visions.js')).clear();
  }; }).catch(() => {});
  return { page, ctx, ref };
}

// Holds Esc while a cutscene plays, as a player skips one. Since the opening cutscene (and a place's first-visit
// scenes) every stop was otherwise photographed behind it: 131 of 307 shots were the same black page.
async function skipCutscenes(page) {
  const playing = () => page.evaluate(async () => !!(await import('/src/core/game.js')).G.cut).catch(() => false);
  for (let i = 0; i < 20 && await playing(); i++) {
    await page.keyboard.down('Escape'); await page.waitForTimeout(1500); await page.keyboard.up('Escape'); await page.waitForTimeout(300);
  }
  if (await playing()) await page.evaluate(async () => { (await import('/src/core/game.js')).G.cut = null; });   // never photograph one
  for (let i = 0; i < 6; i++) {   // what a scene may leave open: a closing page
    const b = page.getByRole('button', { name: /^(Start farming|Next|Continue|OK|Close)$/ }).first();
    if (!(await b.isVisible().catch(() => false))) break;
    await b.click(); await page.waitForTimeout(250);
  }
}

// What a player would see as broken layout: text or boxes running off the screen (unless a parent clips them on
// purpose, as an ellipsis does), and visible text under 16 px (PROJECT_INSTRUCTIONS rule 8). scope: a selector.
const layoutIssues = (page, scope = 'body') => page.evaluate((scope) => {
  const out = [], root = document.querySelector(scope) || document.body;
  const name = (el) => { const p = el.closest('[id]'); return `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : ''}${p && p !== el ? ' in #' + p.id : ''} "${(el.textContent || '').trim().slice(0, 30)}"`; };
  const shown = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width && r.height && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; };
  for (const el of root.querySelectorAll('*')) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) {
      let clipped = false;
      for (let p = el.parentElement; p && !clipped; p = p.parentElement) clipped = getComputedStyle(p).overflowX !== 'visible';
      if (!clipped) out.push(`${name(el)} runs off the screen edge`);
    }
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const fs = parseFloat(getComputedStyle(el).fontSize) * (parseFloat(getComputedStyle(el).zoom) || 1);
    if (own && fs < 15.5 && !el.closest('canvas')) out.push(`${name(el)} is ${fs.toFixed(1)} px text (rule 8: 16 px or larger)`);
  }
  return [...new Set(out)].slice(0, 12);
}, scope);

// Every dialog the game opens with a ui:* event (found in src/ui/), for the dialog pass. Those about something (who you
// talk to, which chest) get it from TARGETS. 217: a dialog that needs one and is not there shows in the report as a
// page error (events.js throws a listener's error on its own since 198): add its target. One with a target must open.
const DIALOGS = [...new Set((await Promise.all((await readdir(join(ROOT, 'src/ui'))).filter((f) => f.endsWith('.js'))
  .map((f) => readFile(join(ROOT, 'src/ui', f), 'utf8')))).flatMap((s) => [...s.matchAll(/on\('ui:(\w+)'/g)].map((m) => m[1])))].sort();
// In the page: each gives what its event carries. put(kind) stands one on the map beside you until the next dialog.
const TARGETS = () => {
  const load = (f) => import(`/src/${f}.js`);
  let undo = () => {};
  const put = async (kind, more = {}) => {
    const { G, mapNow } = await load('core/game'), { placeKey } = await load('core/tilekey'), x = 1, y = 1, map = mapNow(), key = placeKey(map, x, y), was = G.S.placed[key];
    G.S.placed[key] = { kind, item: null, nights: 0, ...more };
    undo = () => { if (was) G.S.placed[key] = was; else delete G.S.placed[key]; };
    return { x, y, map };
  };
  const neighbour = async () => (await load('systems/npcs')).NPCRT.find((n) => n.def.id === 'ines');
  window.dialogTargets = {
    clear: () => { undo(); undo = () => {}; },
    // a neighbour, with a long line, to see how dialog text wraps
    talk: async () => ({ npc: await neighbour(), text: 'The almanac says the rain will hold until the harvest moon, and the almanac is never wrong, except about Tuesdays.', extra: '' }),
    scene: async () => { const [at, scene] = Object.entries((await load('data/scenes')).SCENES.ines)[0]; return { npc: await neighbour(), at, scene, extra: '' }; },
    message: async () => ({ title: 'The rhyme stone', text: (await load('data/briarwild')).BRIARWILD.rhyme.text }),
    birth: async () => { const { G } = await load('core/game'); G.S.children.push({ name: 'Wren', born: G.S.day, hug: 0, love: 0 }); undo = () => G.S.children.pop(); return G.S.children.length - 1; },
    carts: async () => ({ from: Object.keys((await load('data/wing')).CART_STOPS)[0] }),
    shrine: async () => 'farming',
    sunstair: async () => ({ starts: [1, 4, 7] }),   // 279: the landings lit so far
    chest: () => put('chest', { store: { stone: [40, 0, 0, 0], turnip: [3, 2, 1, 1] } }),
    sign: () => put('sign', { text: 'Turnip field' }),
    computer: () => put('farmcomputer'), placed: () => put('furnace'),
    tailor: () => put('sewing'), dye: () => put('dyepots'), mannequin: () => put('mannequin'), outfits: () => put('oakwardrobe'),
  };
};
// 429: a dialog's title, tabs and buttons stand still and in sight; only its page scrolls.
const frameHolds = (page) => page.evaluate(() => {
  const card = document.querySelector('#modal:not([hidden]) .card'); if (!card) return [];
  const pg = card.querySelector('.dpage'), head = card.querySelector('h2'), foot = card.querySelector('.actions button'), r = card.getBoundingClientRect(), out = [];
  const at = () => [head, foot].map((e) => e && Math.round(e.getBoundingClientRect().top)).join(), was = at();
  card.scrollTop = pg.scrollTop = 1e6;
  if (card.scrollTop || at() !== was) out.push('the title or buttons move as the page scrolls');
  pg.scrollTop = 0;
  if (foot && foot.getBoundingClientRect().bottom > r.bottom) out.push('the buttons are outside the card');
  if (pg.clientHeight < 60 && pg.scrollHeight > 60) out.push('the page has no room');
  return out;
});
async function dialogStops(page, prefix, ref) {
  let shown = 0;
  await page.evaluate(TARGETS);
  for (const ev of DIALOGS) {
    const stop = `${prefix}-${ev}`;
    ref.stop = stop;
    const open = await page.evaluate(async (ev) => {
      const { emit } = await import('/src/core/events.js'); (await import('/src/ui/modal.js')).closeModal();
      (await import('/src/ui/menu.js')).closeMenu();   // 140c: the menu (also a .modal) stayed open behind every dialog
      const T = window.dialogTargets; T.clear();
      emit('ui:' + ev, await T[ev]?.());
      await new Promise((ok) => setTimeout(ok, 150));
      (await import('/src/ui/talkbox.js')).finishTyping();   // 184b: the whole line, so its wrapping and spills are checked
      return !!document.querySelector('#modal:not([hidden])');   // 140c: the dialog, not the menu, so one that stays shut is skipped
    }, ev).catch((e) => { note(stop, 'page error', e.message); return false; });
    if (!open && await page.evaluate((ev) => ev in window.dialogTargets, ev)) note(stop, 'dialog', 'stayed shut although it was given a target');
    if (!open) continue;
    shown++;
    (await layoutIssues(page, '#modal:not([hidden])')).concat(await frameHolds(page)).forEach((t) => note(stop, 'layout', t));
    await page.screenshot({ path: join(OUT, 'shots', `${stop}.png`) });
    rows.push({ stop, avg: NaN, worst: NaN });
  }
  await page.evaluate(async () => { (await import('/src/ui/modal.js')).closeModal(); window.dialogTargets.clear(); });
  return shown;
}

// The panels a player opens most, and every tab inside them (buttons carrying a data-...tab attribute).
const PANELS = ['bagBtn', 'craftBtn', 'journalBtn', 'friends', 'menuBtn'];
async function panelStops(page, prefix, ref) {
  for (const id of PANELS) {
    ref.stop = `${prefix}-${id}`;
    await page.evaluate(async () => { (await import('/src/ui/modal.js')).closeModal(); });
    const btn = page.locator('#' + id);
    if (!(await btn.isVisible().catch(() => false))) continue;
    await btn.click(); await page.waitForTimeout(300);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('.modal:not([hidden]) button')]
      .map((b) => [...b.attributes].find((a) => /^data-\w*tab$/.test(a.name))).filter(Boolean).map((a) => `[${a.name}="${a.value}"]`));
    const hub = id === 'menuBtn';   // 140c: the menu opens on its tiles, so its first tab is a page of its own too
    for (const tab of [null, ...(hub ? tabs : tabs.slice(1))]) {
      const stop = `${prefix}-${id}${tab ? '-' + tab.replace(/.*="|"\]/g, '') : ''}`;
      ref.stop = stop;
      if (tab && hub) await page.evaluate(async () => (await import('/src/ui/menu.js')).showPage(null));   // back to the tiles: a page hides them
      if (tab) { await page.locator(`.modal:not([hidden]) button${tab}`).first().click().catch(() => {}); await page.waitForTimeout(250); }
      if (tab && hub && !(await page.locator(`#menu .mpage[data-page="${tab.replace(/.*="|"\]/g, '')}"]`).isVisible().catch(() => false))) { note(stop, 'layout', 'the menu page did not open'); continue; }
      (await layoutIssues(page, '.modal:not([hidden])')).forEach((t) => note(stop, 'layout', t));
      await page.screenshot({ path: join(OUT, 'shots', `${stop}.png`) });
      rows.push({ stop, avg: NaN, worst: NaN });
    }
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.evaluate(async () => (await import('/src/ui/menu.js')).closeMenu());   // 140c: Esc only steps back to the tiles
  }
}

// Average and worst frame time over a second, from requestAnimationFrame.
const frameStats = (page) => page.evaluate(() => new Promise((done) => {
  const ts = []; const t0 = performance.now();
  const tick = (t) => { ts.push(t); t - t0 < 1000 ? requestAnimationFrame(tick) : done(ts); };
  requestAnimationFrame(tick);
}).then((ts) => { const d = ts.slice(1).map((t, i) => t - ts[i]); return { avg: d.reduce((a, b) => a + b, 0) / (d.length || 1), worst: Math.max(0, ...d) }; }));

await mkdir(join(OUT, 'shots'), { recursive: true });
const browser = await chromium.launch();
const rows = [];

// The panels, full of a late-game farm, on a desktop and on a touch phone, and every other dialog the same way.
async function panels() {
  const late = await readFile(join(ROOT, 'tests/saves/v90.json'), 'utf8');
  await Promise.all([['ui', 'dlg', { width: 1280, height: 800 }, {}], ['ui-phone', 'dlg-phone', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 3 }]].map(async ([prefix, dlg, viewport, device]) => {
    const u = await openPage(browser, viewport, prefix, late, device);
    await panelStops(u.page, prefix, u.ref);
    await dialogStops(u.page, dlg, u.ref);
    await u.ctx.close();
  }));
}

try {
  if (PANELS_ONLY) await panels(); else await everything();
} finally {
  await browser.close();
  server.close();
}

async function everything() {
  const { page, ctx, ref } = await openPage(browser, { width: 1280, height: 800 }, 'boot');
  for (const s of stops) {
    ref.stop = s.name;
    const at = standOn(s.map);
    await page.evaluate(async ({ s, at, T }) => {
      const { G } = await import('/src/core/game.js');
      Object.assign(G.S, { map: s.map, x: at.x * T + 8, y: at.y * T + 12, dir: at.dir || 'down', time: s.time, weather: s.weather || 'sun' }, s.day ? { day: s.day } : {});
      G.S.sanity = { v: s.sanity ?? 100, sleepless: false, shown: true };   // 140c: a sanity stop's low value no longer darkens the next stops
      await fresh();
      if (s.tip) G.S.tips = G.S.tips.filter((id) => id !== s.tip);   // the one stop that shows a tip, on purpose
      (await import('/src/ui/modal.js')).closeModal();
      G.paused = false;
      (await import('/src/core/events.js')).changed();   // the HUD redraws on state:changed
      if (s.sanity != null) {   // roadmap 138b: the visions come on a random wait; bring one of each now for the photograph
        G.S.cutscenes.nightfall = G.S.day;
        const v = await import('/src/systems/visions.js');
        v.clear(); if (s.sanity < 35) { v.spawnPhantom('figure'); v.spawnPhantom('forage'); }
        const at2 = v.spotNear(5, 8); if (at2) v.seen.glimpse = { ...at2, age: 1, fade: 0, gone: false, look: 0.3 };
      }
    }, { s, at, T });
    await page.waitForTimeout(500);
    await skipCutscenes(page);
    let f = await frameStats(page);
    if (f.avg > 20) f = await frameStats(page);   // measure again: one stalled frame on a busy machine is not the game
    if (f.avg > 20) note(s.name, 'slow', `average frame ${f.avg.toFixed(1)} ms (worst ${f.worst.toFixed(0)} ms), twice in a row`);
    await page.screenshot({ path: join(OUT, 'shots', `${s.name}.png`) });
    rows.push({ stop: s.name, avg: f.avg, worst: f.worst });
  }

  // The Hollow and the zones below it: a floor in each band (v394: the Cavern's, the Vent's and the Peak's bands; floor 5
  // of the two climbs is now a camp), deep enough to have its own rocks, mechanics and monsters.
  if (!QUICK && !ONLY.length) for (const [n, zone] of [[1, 'hollow'], [45, 'hollow'], [5, 'cavern'], [15, 'cavern'], [25, 'cavern'], [35, 'cavern'], [2, 'vent'], [7, 'vent'], [2, 'peak'], [7, 'peak']]) {
    const name = `mine-${zone}-${n}`;
    ref.stop = name;
    await page.evaluate(async ({ n, zone }) => {
      const { G } = await import('/src/core/game.js'); (await import('/src/ui/modal.js')).closeModal();
      Object.assign(G.S, { day: 5, time: 10 * 60, weather: 'sun', hp: G.S.maxHp, sanity: { v: 100, sleepless: false, shown: true } }); await fresh(); G.S.cutscenes.peak = 1; G.S.nuts.peak = true; G.paused = false; G.graceT = 999;   // full health and untouchable: a deep floor's monsters hit a day-5 farmer hard, which is the game, not a find. 184b: the grace after a cutscene, not hurtT, which drew the farmer in the hurt tint
      (await import('/src/systems/mine.js')).enterMine(n, zone);
    }, { n, zone }).catch((e) => note(name, 'page error', e.message));
    await page.waitForTimeout(600);
    await skipCutscenes(page);
    await page.evaluate(async () => { (await import('/src/core/game.js')).G.graceT = 999; });   // 184b: a skipped cutscene's end set it back to a short grace
    let f = await frameStats(page);
    if (f.avg > 20) f = await frameStats(page);
    if (f.avg > 20) note(name, 'slow', `average frame ${f.avg.toFixed(1)} ms (worst ${f.worst.toFixed(0)} ms), twice in a row`);
    await page.screenshot({ path: join(OUT, 'shots', `${name}.png`) });
    rows.push({ stop: name, avg: f.avg, worst: f.worst });
  }

  // Two farmers, split screen: walking about, then a dialog over one half.
  if (!QUICK && !ONLY.length) {
    ref.stop = 'split';
    const ok = await page.evaluate(async () => {
      const { G } = await import('/src/core/game.js'); (await import('/src/ui/modal.js')).closeModal();
      (await import('/src/systems/mine.js')).leaveMine(); G.hurtT = 0; G.graceT = 0;
      Object.assign(G.S, { map: 'farm', day: 5, time: 10 * 60, weather: 'sun' }); G.paused = false;
      (await import('/src/systems/partner.js')).join();
      return !!G.P2;
    }).catch((e) => { note('split', 'page error', e.message); return false; });
    if (ok) {
      await page.waitForTimeout(600);
      await page.screenshot({ path: join(OUT, 'shots', 'split.png') });
      rows.push({ stop: 'split', avg: NaN, worst: NaN });
      ref.stop = 'split-dialog';
      await page.evaluate(async () => (await import('/src/core/events.js')).emit('ui:sleep'));
      await page.waitForTimeout(300);
      (await layoutIssues(page, '.modal:not([hidden])')).forEach((t) => note('split-dialog', 'layout', t));
      await page.screenshot({ path: join(OUT, 'shots', 'split-dialog.png') });
      rows.push({ stop: 'split-dialog', avg: NaN, worst: NaN });
      await page.evaluate(async () => { (await import('/src/ui/modal.js')).closeModal(); (await import('/src/systems/partner.js')).leave(); });
    } else note('split', 'layout', 'the second farmer did not join');
  }
  await ctx.close();

  // 425: what one screen a map does not show. Most of a large map is in no other shot.
  if (!QUICK) for (const n of await takeWhole({ stops: wholeStops(ONLY), out: join(OUT, 'whole'), browser, base: BASE, note })) rows.push({ stop: `whole/${n}`, avg: NaN, worst: NaN });

  if (!QUICK) {
    // A phone screen: does the HUD fit, does anything spill off the edge?
    // A real phone: touch, so the pad and Use button show (core/touch.js).
    const phone = await openPage(browser, { width: 390, height: 844 }, 'phone', null, { isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    (await layoutIssues(phone.page)).forEach((t) => note('phone', 'layout', t));
    await phone.page.screenshot({ path: join(OUT, 'shots', 'phone.png') });
    await phone.ctx.close();

    // Old saves still load and draw.
    for (const f of (await readdir(join(ROOT, 'tests/saves'))).filter((n) => n.endsWith('.json'))) {
      const name = `save-${f.replace('.json', '')}`;
      const s = await openPage(browser, { width: 1280, height: 800 }, name, await readFile(join(ROOT, 'tests/saves', f), 'utf8'));
      await s.page.screenshot({ path: join(OUT, 'shots', `${name}.png`) });
      rows.push({ stop: name, avg: NaN, worst: NaN });
      await s.ctx.close();
    }

    await panels();
  }
}

// Report: problems first, then every stop with its screenshot.
const errors = issues.filter((i) => i.kind !== 'slow' && i.kind !== 'layout');
const md = [
  '# Polish sweep',
  '',
  `${rows.length} stops, ${errors.length} errors, ${issues.length - errors.length} warnings. Screenshots in \`shots/\`, whole maps in \`whole/\`.`,
  '',
  '## Found automatically',
  '',
  issues.length ? '| Stop | Kind | Detail |\n|---|---|---|\n' + issues.map((i) => `| ${i.stop} | ${i.kind} | ${i.text.replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`).join('\n') : 'Nothing.',
  '',
  '## Stops',
  '',
  '| Stop | Avg frame (ms) | Worst (ms) |\n|---|---|---|\n' + rows.map((r) => `| [${r.stop}](${r.stop.startsWith('whole/') ? '' : 'shots/'}${r.stop}.png) | ${isNaN(r.avg) ? '' : r.avg.toFixed(1)} | ${isNaN(r.worst) ? '' : r.worst.toFixed(0)} |`).join('\n'),
  '',
  '## Look at the screenshots for',
  '',
  'Things a script cannot judge: z-order (who draws over whom), clipped or overlapping text, seams between tiles, art that does not match its neighbours, empty corners, night lighting, season colours. Log each find in docs/POLISH.md.',
  '',
].join('\n');
await writeFile(join(OUT, 'report.md'), md);
await writeFile(join(OUT, 'report.json'), JSON.stringify({ issues, rows }, null, 1));
console.log(md.split('## Stops')[0]);
process.exit(errors.length ? 1 : 0);

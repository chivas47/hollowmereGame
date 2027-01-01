// Whole maps (425): every map drawn whole in one picture, where the sweep's own shots hold one screen of it. Outdoor maps in
// each season by day and a summer night; rooms and caves at noon and at nine in the evening. polish_sweep.mjs runs it;
// alone it is the quickest look at a change to ground, water, light or scenery:
//
//   node tools/whole_maps.mjs                                every map, into polish/whole/
//   node tools/whole_maps.mjs --maps mere,town               these maps
//   node tools/whole_maps.mjs --at mournfield:Winter:11,inside_smithy:Spring:12:rain   map:season:hour[:weather], nothing else
//   --save v90.json (a save of tests/saves), --out dir, --pages 3 (browser pages at once)
//
// Exit code 1 if the game reported an error or a picture could not be taken.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, arg, chromium, serve, intoGame } from './browser.mjs';
import { MAPS, SOLID } from '../src/data/maps.js';
import { underSky } from '../src/data/weather.js';
import { SEASONS, SEASON_LENGTH } from '../src/data/seasons.js';
import { T, SAVE_KEY, SLOT_KEY } from '../src/core/constants.js';

export const FESTIVAL_ONLY = new Set(['maze']);   // it stands on its festival night only, and standing in it any other day ends the festival

// What to photograph: [{ map, season, hour, weather }].
export function wholeStops(only = []) {
  const out = [];
  for (const map of Object.keys(MAPS)) {
    if (FESTIVAL_ONLY.has(map) || (only.length && !only.includes(map)) || !MAPS[map].grid?.length) continue;
    if (underSky(map)) { for (const season of SEASONS) out.push({ map, season, hour: 11 }); out.push({ map, season: 'Summer', hour: 22 }); }
    else for (const hour of [12, 21]) out.push({ map, season: 'Spring', hour });
  }
  return out.map((s) => ({ weather: 'sun', ...s }));
}
export const parseStop = (text) => {
  const [map, season = 'Spring', hour = '12', weather = 'sun'] = text.split(':');
  if (!MAPS[map]) throw new Error(`no map called ${map}`);
  if (!SEASONS.includes(season)) throw new Error(`no season called ${season} (${SEASONS.join(', ')})`);
  if (!(+hour >= 6 && +hour < 30)) throw new Error(`${text}: the hour runs from 6 to 29`);
  return { map, season, hour: +hour, weather };
};
export const nameOf = ({ map, season, hour, weather }) => [map, season, hour, ...(weather === 'sun' ? [] : [weather])].join('-');

// The farmer stands where the map lets one in, else on the open tile nearest the middle.
function standOn(id) {
  const { spawn, grid: g } = MAPS[id];
  if (spawn) return { x: spawn.x, y: spawn.y };
  let best = { x: 1, y: 1 }, bd = Infinity;
  g.forEach((row, y) => [...row].forEach((c, x) => { const d = (x - g[0].length / 2) ** 2 + (y - g.length / 2) ** 2; if (!SOLID.has(c) && d < bd) { bd = d; best = { x, y }; } }));
  return best;
}

// In the page: the view made as large as the map (render/views.js `screen`) until it is painted, then put back.
async function shoot({ map, day, hour, weather, at, T }) {
  const load = (f) => import(`/src/${f}.js`);
  const { G } = await load('core/game'), { screen } = await load('render/views'), { sizeOf } = await load('data/maps'), { emit, changed } = await load('core/events'), { draw } = await load('render/renderer');
  const cutscene = await load('systems/cutscene'), modal = await load('ui/modal'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const cv = document.querySelector('#game'), was = { w: screen.w, h: screen.h }, size = sizeOf(map);
  const hold = () => { Object.assign(G.S, { map, time: hour * 60, weather }); G.graceT = 99; G.paused = false; if (G.cut) cutscene.finish(); modal.closeModal(); };
  Object.assign(G.S, { x: at.x * T + 8, y: at.y * T + 12, dir: 'down', day, hp: G.S.maxHp || 100, sanity: { v: 100, sleepless: false, shown: true } });
  hold(); emit('day:started', 0); emit('map:changed', map); changed(); hold();
  try {
    screen.w = cv.width = Math.max(size.w * T, was.w); screen.h = cv.height = Math.max(size.h * T, was.h);
    await Promise.race([new Promise((await load('render/sheets')).whenLoaded), wait(20000)]);   // every sheet, so nothing is drawn in its stand-in art
    for (const end = Date.now() + 900; Date.now() < end;) { await wait(100); hold(); }   // the map painted, people on their places
    hold(); draw(cv.getContext('2d'));
    const out = Object.assign(document.createElement('canvas'), { width: size.w * T, height: size.h * T });
    out.getContext('2d').drawImage(cv, 0, 0);
    return out.toDataURL();
  } finally { screen.w = cv.width = was.w; screen.h = cv.height = was.h; }
}

// Takes them, `pages` at a time; note(stop, kind, text) hears what went wrong. Gives the names of the pictures taken.
export async function takeWhole({ stops, out, browser, base, save = null, pages = 3, note }) {
  await mkdir(out, { recursive: true });
  const queue = [...stops], done = [];
  await Promise.all(Array.from({ length: Math.min(pages, queue.length) }, async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
    let now = 'whole';
    page.on('pageerror', (e) => note(now, 'page error', e.stack || e.message));
    page.on('console', (m) => { if (m.type() === 'error' && (m.location()?.url || base).startsWith(base)) note(now, 'console', m.text()); });
    if (save) await page.addInitScript(([s, key, slot]) => { localStorage.clear(); localStorage.setItem(slot, '1'); localStorage.setItem(key, s); }, [save, SAVE_KEY, SLOT_KEY]);
    try {
      await page.goto(base); await intoGame(page);
      for (let s = queue.shift(); s; s = queue.shift()) {
        now = `whole-${nameOf(s)}`;
        try {
          const url = await page.evaluate(shoot, { ...s, day: SEASONS.indexOf(s.season) * SEASON_LENGTH + 5, at: standOn(s.map), T });
          await writeFile(join(out, `${nameOf(s)}.png`), Buffer.from(url.split(',')[1], 'base64')); done.push(nameOf(s));
        } catch (e) { note(now, 'page error', e.message); }
      }
    } catch (e) { note(now, 'page error', e.message); }
    await ctx.close();
  }));
  return done;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const at = arg('at'), only = (arg('maps', '') || '').split(',').filter(Boolean), save = arg('save');
  for (const id of only) parseStop(id);   // a misspelt map is an error, not an empty run
  const stops = at ? at.split(',').map(parseStop) : wholeStops(only), out = resolve(arg('out', join(ROOT, 'polish/whole')));
  const bad = [], { base, close } = await serve(), browser = await chromium.launch(), from = Date.now();
  const done = await takeWhole({ stops, out, browser, base, pages: +arg('pages', 3), save: save && await readFile(join(ROOT, 'tests/saves', save), 'utf8'), note: (...a) => bad.push(a) });
  await browser.close(); close();
  for (const b of bad) console.log(b.join(' | ').slice(0, 400));
  console.log(`${done.length} of ${stops.length} whole maps in ${out}, ${bad.length} errors, ${Math.round((Date.now() - from) / 1000)} s`);
  process.exit(bad.length || done.length < stops.length ? 1 : 0);
}

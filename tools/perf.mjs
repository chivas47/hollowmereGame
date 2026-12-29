// Where a frame's time goes, measured in the real game (docs/POLISH.md, "Speed"). It plays a full save in Chromium with
// the processor slowed like a phone's, stands on each map by day and at night, and reports for each: the script's time
// a frame (updating and drawing), its worst frame, how many images a frame draws, and which files the time is in; and what
// a player sees: the frames shown a second walking about, the longest freeze after arriving, the first frame there.
//
//   node tools/perf.mjs                                  the usual maps
//   node tools/perf.mjs --maps farm,town --slow 6        those maps, the processor 6 times slower (default 4)
//   node tools/perf.mjs --all                            every map
//   node tools/perf.mjs --json out.json                  the numbers, for --compare
//   node tools/perf.mjs --compare out.json               beside an earlier run's (on the same machine, or it says nothing)
//   node tools/perf.mjs --fns 25                         the costliest functions of all stops too
//   node tools/perf.mjs --moments                        only the freezes after a mine floor, the first Bag, a night (312);
//   node tools/perf.mjs --stands                         only the maps
//   node tools/perf.mjs --light                          with the Graphics setting on light (else full)
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, arg, chromium, serve, intoGame } from './browser.mjs';
import { SAVE_KEY, SLOT_KEY } from '../src/core/constants.js';

const has = (name) => process.argv.includes(`--${name}`), SLOW = +arg('slow', 4), FRAMES = +arg('frames', 60), FNS = +arg('fns', 0), LIVE = +arg('live', 2);
const USUAL = ['farm', 'village', 'town', 'forest', 'wilds', 'beach', 'house', 'mine'];
const save = await readFile(join(ROOT, arg('save', 'tests/saves/r24.json')), 'utf8');
const { base, close } = await serve(arg('root', ROOT)), browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), cdp = await page.context().newCDPSession(page);
await page.addInitScript(([s, k, sk, g]) => { localStorage.clear(); localStorage.setItem(sk, '1'); localStorage.setItem(k, s); localStorage.setItem('hollowmere-graphics', JSON.stringify({ mode: g })); }, [save, SAVE_KEY, SLOT_KEY, has('light') ? 'light' : 'full']);
await page.goto(base);
await intoGame(page);
await page.waitForTimeout(3000);

const { all, moments } = await page.evaluate(async () => {
  const [{ G }, reg, { draw }, { MAPS, SOLID }, { emit }, { T }] = await Promise.all(['core/game', 'core/registry', 'render/renderer', 'data/maps', 'core/events', 'core/constants'].map((m) => import(`/src/${m}.js`)));
  const ctx = document.querySelector('#game').getContext('2d'), rest = () => new Promise((ok) => setTimeout(ok)), P = CanvasRenderingContext2D.prototype, real = P.drawImage;
  const spot = (m) => {
    if (m.spawn) return m.spawn;
    const g = m.grid, cx = g[0].length / 2, cy = g.length / 2; let best = null, bd = Infinity;
    g.forEach((row, y) => [...row].forEach((c, x) => { const d = (x - cx) ** 2 + (y - cy) ** 2; if (!SOLID.has(c) && d < bd) { bd = d; best = { x, y }; } }));
    return best || { x: 1, y: 1 };
  };
  const step = (dt = 1 / 60) => { reg.runUpdaters(dt); draw(ctx); };
  const put = (map, time) => { const at = spot(MAPS[map]); Object.assign(G.S, { map, x: at.x * T + 8, y: at.y * T + 12, dir: 'down', time, hp: 100 }); };
  const [{ enterMine }, { sleep }, { setPieces }] = await Promise.all(['mine', 'days', 'catacombs'].map((m) => import(`/src/systems/${m}.js`)));
  const go = (map) => () => { put(map, 11 * 60); emit('map:changed', map); };
  const MOMENTS = {
    'the Bag, first time': () => emit('ui:inventory'),
    ...Object.fromEntries([2, 25, 44, 65, 84].map((n) => [`mine floor ${n}`, () => enterMine(n, 'hollow')])),
    'the crypt': go('crypt'), 'a sconce lit': () => { G.S.dusk.cata.sconces = G.S.dusk.cata.sconces.length ? [] : [0]; setPieces(); },
    'home from the crypt': go('farm'), 'a night\'s sleep': () => sleep(),
  };
  window.perf = {
    // On a map at a time: the first frame there (its picture may have to be drawn), and the same again.
    async go(map, time, settle = 20) {
      G.cut = null; G.paused = true;   // the game's own loop holds still; this drives it
      put(map, time);
      const t0 = performance.now(); emit('map:changed', map); step(); const first = performance.now() - t0;
      G.cut = null; document.querySelectorAll('#modal').forEach((m) => { m.hidden = true; }); G.paused = true;
      for (let i = 0; i < settle; i++) { step(); await rest(); }
      return first;
    },
    // The game's own loop, arriving on a map no picture is drawn of yet and walking there for s seconds: the frames it
    // really shows a second, and the longest time between two of them, the arrival's own frames too (312).
    async live(map, time, s) {
      const pace = await import('/src/core/pace.js').catch(() => null), was = pace?.shown.frames;   // 308: a refresh is not always drawn
      let n = 0, freeze = 0, last = performance.now(); const from = last;
      emit('world:changed'); put(map, time); G.cut = null; G.paused = false; emit('map:changed', map);   // in one go: a frame between them would paint the map without arriving
      while (last - from < s * 1000) {
        if (G.paused) { document.querySelectorAll('#modal').forEach((m) => { m.hidden = true; }); G.cut = null; G.paused = false; }   // a scene met on arriving
        await new Promise(requestAnimationFrame); const now = performance.now();
        n++; freeze = Math.max(freeze, now - last); last = now; G.S.time = time; G.S.x += n % 40 < 20 ? 1 : -1;
      }
      G.paused = true; return { fps: (pace ? pace.shown.frames - was : n) / ((last - from) / 1000), freeze };
    },
    // 312: the longest time between two frames in the second after something happens, in the game's own loop.
    async moment(name) {
      const f = MOMENTS[name], calm = () => { G.cut = null; document.querySelectorAll('#modal, #menu').forEach((m) => { m.hidden = true; }); G.paused = false; G.S.hp = G.S.maxHp; };
      calm(); await new Promise((ok) => setTimeout(ok, 900)); calm();
      let last = performance.now(), gap = 0; const from = last;
      f();
      while (last - from < 1300) { await new Promise(requestAnimationFrame); const now = performance.now(); gap = Math.max(gap, now - last); last = now; }
      calm(); G.paused = true; return gap;
    },
    async run(n) {   // n frames, 16.7 ms of the game's time each: ms of script a frame, sorted
      const ms = [];
      for (let i = 0; i < n; i++) { G.S.x += i % 40 < 20 ? 1 : -1; const t = performance.now(); step(); ms.push(performance.now() - t); await rest(); }
      let images = 0; P.drawImage = function (...a) { images++; return real.apply(this, a); }; step(); P.drawImage = real;
      ms.sort((a, b) => a - b);
      return { mid: ms[n >> 1], p95: ms[Math.floor(n * 0.95)], worst: ms[n - 1], images };
    },
  };
  return { all: Object.keys(MAPS).filter((id) => MAPS[id].grid?.length && id !== 'maze'), moments: Object.keys(MOMENTS) };
});
const maps = has('all') ? all : (arg('maps', '') ? arg('maps').split(',') : USUAL).filter((m) => all.includes(m));

await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
// A profile's own time by file and by function, ms a frame.
function owners({ nodes, samples, timeDeltas }, n) {
  const at = new Map(nodes.map((x) => [x.id, x])), up = new Map(), files = {}, fns = {};
  for (const x of nodes) for (const c of x.children || []) up.set(c, x.id);
  samples.forEach((id, i) => {
    let x = at.get(id); const ms = timeDeltas[i] / 1000 / n, name = x.callFrame.functionName;
    if (name === '(idle)' || name === '(program)') return;
    while (x && !x.callFrame.url) x = at.get(up.get(x.id));   // a built-in's time is its caller's
    if (!x || !x.callFrame.url.includes('/src/')) { if (name === '(garbage collector)') files.gc = (files.gc || 0) + ms; return; }
    const file = x.callFrame.url.split('/src/')[1].split('?')[0], fn = `${file}:${x.callFrame.lineNumber + 1} ${x.callFrame.functionName || '(anonymous)'}`;
    files[file] = (files[file] || 0) + ms; fns[fn] = (fns[fn] || 0) + ms;
  });
  return { files, fns };
}
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
const out = {}, fns = {}, before = arg('compare') ? JSON.parse(await readFile(arg('compare'), 'utf8')) : null;
if (!has('stands')) {   // 312: first, while nothing has been opened or walked to yet
  console.log(`The longest freeze (ms) in the second after:\n\n| Moment | Freeze |\n|---|---|`);
  for (const m of moments) { const ms = await page.evaluate((n) => window.perf.moment(n), m), was = before?.moments?.[m]; (out.moments ||= {})[m] = ms; console.log(`| ${m} | ${was ? `${was.toFixed(0)} → ` : ''}${ms.toFixed(0)} |`); }
  console.log('');
}
if (!has('moments')) {
console.log(`Script ms a frame, the processor ${SLOW} times slower. 60 frames a second leaves 16.7 ms for all of it, the browser's own share too.\n`);
console.log('| Map | Frames a second | Longest freeze | Middle | 95th | Worst | Images | Arriving | Mostly in |\n|---|---|---|---|---|---|---|---|---|');
for (const map of maps) for (const [when, time] of [['day', 11 * 60], ['night', 22 * 60]]) {
  const live = await page.evaluate(([m, t, s]) => window.perf.live(m, t, s), [map, time, LIVE]), first = await page.evaluate(([m, t]) => window.perf.go(m, t), [map, time]);
  await cdp.send('Profiler.start');
  const r = await page.evaluate((n) => window.perf.run(n), FRAMES), { profile } = await cdp.send('Profiler.stop'), own = owners(profile, FRAMES), key = `${map} ${when}`, was = before?.[key];
  for (const [f, ms] of Object.entries(own.fns)) fns[f] = (fns[f] || 0) + ms;
  out[key] = { ...r, ...live, first, files: Object.fromEntries(top(own.files, 12)) };
  const n = (k, d = 1) => `${was ? `${was[k].toFixed(d)} → ` : ''}${out[key][k].toFixed(d)}`;
  console.log(`| ${key} | ${n('fps', 0)} | ${n('freeze', 0)} | ${n('mid')} | ${n('p95')} | ${n('worst')} | ${n('images', 0)} | ${n('first', 0)} | ${top(own.files, 5).map(([f, ms]) => `${f} ${ms.toFixed(1)}`).join(', ')} |`);
}
}
if (FNS) { console.log('\nCostliest functions (own time, ms a frame, all stops averaged):'); for (const [f, ms] of top(fns, FNS)) console.log(`  ${(ms / Object.keys(out).filter((k) => k !== 'moments').length).toFixed(2)}  ${f}`); }

if (arg('json')) await writeFile(arg('json'), JSON.stringify(out, null, 1));
await browser.close(); close();

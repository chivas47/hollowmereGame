// The speed check (366): how much a frame draws on every map, against tests/draw-budget.json. It counts, it does not
// time: a time differs from run to run and from machine to machine, a count only when the game draws something else.
// For how long a frame takes, and why, use tools/perf.mjs.
//
//   node tools/draws.mjs                       exit 1 when a map draws more than its budget allows (CI, speed.yml)
//   node tools/draws.mjs --write               take today's counts as the budget: say why in the pull request
//   node tools/draws.mjs --out speed.md        the report in a file too
//
// Each map is stood on three ways: by day in the sun, at night in the rain, and that night with Graphics on light.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, arg, chromium, serve, intoGame, standing } from './browser.mjs';
import { COUNTS, SLACK, SPARE, judge } from './drawBudget.mjs';
import { SAVE_KEY, SLOT_KEY } from '../src/core/constants.js';

const FILE = join(ROOT, 'tests/draw-budget.json'), WAYS = { day: [11 * 60, 'sun', 'full'], night: [22 * 60, 'rain', 'full'], 'night, light': [22 * 60, 'rain', 'light'] };
const save = await readFile(join(ROOT, 'tests/saves/r24.json'), 'utf8');   // a late farm with a lot on it; the budget is for this save
const { base, close } = await serve(arg('root', ROOT)), browser = await chromium.launch();
const errors = [];
// Everything a frame draws by must be the same in every run: the dice are held from before the game loads (some modules
// throw theirs as they start), and each map begins from the save as it was, on a clock of this tool's own.
const holdDice = ([s, k, sk]) => {
  localStorage.clear(); localStorage.setItem(sk, '1'); localStorage.setItem(k, s);
  window.requestAnimationFrame = () => 0;   // the game's own loop never runs: how far it got would differ from run to run
  let seed = 1;
  window.reseed = () => { seed = 1; };
  Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
async function takeOver(farm) {
  const [{ G }, { emit }, { merge }, { setGraphics }, { whenLoaded, sheet }, { SHEETS_LATE }] = await Promise.all(['core/game', 'core/events', 'core/state', 'core/pace', 'render/sheets', 'data/sprites'].map((m) => import(`/src/${m}.js`)));
  await new Promise(whenLoaded);   // what a sheet draws depends on its being there
  while (!SHEETS_LATE.every((n) => sheet(n).ok)) await new Promise((ok) => setTimeout(ok, 50));
  let now = 1e6;
  performance.now = () => now; Date.now = () => 1.8e12 + now;
  const P = CanvasRenderingContext2D.prototype, SETTLE = 120, FRAMES = 30;
  const step = () => { now += 1000 / 60; window.stand.step(); };
  window.count = (map, [time, weather, graphics]) => {
    window.reseed(); now = 1e6;
    setGraphics(graphics);
    G.S = merge(JSON.parse(farm)); emit('game:reset'); emit('game:loaded');
    const hold = () => { G.cut = null; G.paused = true; Object.assign(G.S, { map, time, weather, hp: 100 }); };
    window.stand.put(map, time); hold(); emit('map:changed', map);
    for (let i = 0; i < SETTLE; i++) { hold(); step(); }
    const n = { images: 0, rects: 0, reads: 0 }, on = new Set(), real = {};
    const watch = (name, what) => { real[name] = P[name]; P[name] = function (...a) { n[what]++; on.add(this.canvas); return real[name].apply(this, a); }; };
    watch('drawImage', 'images'); watch('fillRect', 'rects'); watch('getImageData', 'reads');
    let canvases = 0;
    for (let i = 0; i < FRAMES; i++) { hold(); on.clear(); step(); canvases += on.size; }
    Object.assign(P, real);
    return { images: Math.round(n.images / FRAMES), rects: Math.round(n.rects / FRAMES), canvases: Math.round(canvases / FRAMES), reads: Math.round(n.reads / FRAMES) };
  };
  return window.stand.maps;
}
// One way on a page of its own, so the three go side by side: a count does not mind a busy machine.
async function round([way, how]) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), out = {};
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(holdDice, [save, SAVE_KEY, SLOT_KEY]);
  await page.goto(base);
  await intoGame(page);
  await standing(page);
  for (const map of await page.evaluate(takeOver, save)) out[`${map}, ${way}`] = await page.evaluate(([m, h]) => window.count(m, h), [map, how]);
  return out;
}
let got;
try { got = Object.assign({}, ...await Promise.all(Object.entries(WAYS).map(round))); } finally { await browser.close(); close(); }

if (errors.length) { console.error(`The game reported errors:\n${[...new Set(errors)].join('\n')}`); process.exit(1); }
if (process.argv.includes('--write')) {
  await writeFile(FILE, `{\n${Object.entries(got).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  console.log(`tests/draw-budget.json: ${Object.keys(got).length} stops written`);
} else {
  const { over, under, missing, gone } = judge(JSON.parse(await readFile(FILE, 'utf8')), got), row = (o) => `| ${o.stop} | ${COUNTS[o.what]} | ${o.was} | ${o.now} |`;
  const table = (list) => `| Map | What a frame draws | Budget | Now |\n|---|---|---|---|\n${list.map(row).join('\n')}\n`;
  const failed = over.length || missing.length || gone.length;
  const text = `## Speed check: ${failed ? 'failed' : 'passed'}\n\n${Object.keys(got).length} stops; images and rectangles may grow by ${SLACK * 100}% and ${SPARE} more, canvases and read-backs not at all.\n`
    + (over.length ? `\n### Over budget\n\n${table(over)}\nFind what draws it with \`node tools/perf.mjs --maps <map> --fns 25\` (docs/ARCHITECTURE.md, "Drawing speed"). If the map is meant to draw this much, \`node tools/draws.mjs --write\` and say why.\n` : '')
    + (missing.length ? `\nNo budget yet (run with --write): ${missing.join('; ')}\n` : '') + (gone.length ? `\nBudgets for maps that are gone (run with --write): ${gone.join('; ')}\n` : '')
    + (under.length ? `\n### Well under budget\n\nRun with --write to hold on to it.\n\n${table(under)}` : '');
  console.log(text);
  if (arg('out')) await writeFile(arg('out'), text);
  if (failed) process.exitCode = 1;
}

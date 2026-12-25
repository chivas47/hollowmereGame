// Play bot (roadmap 200): plays the real game in Chromium with random keys, clicks and trips, on a new farm and on
// old saves, and fails when something breaks: an error, a number that is not one, a negative count, "undefined" on
// screen, a night without a new day or a report, a dialog with no way out, a farmer inside a wall, a freeze (it says in which line of code). It finds what nobody thought to test; it cannot say
// whether the game is fun, clear or fair.
//
//   node tools/play_bot.mjs                      the standard runs (RUNS below), two at a time
//   node tools/play_bot.mjs --only shops         one of them
//   node tools/play_bot.mjs --seed 7 --secs 120  the same runs with other dice, or longer
//
// Each find prints the last things the bot did. The dice are seeded, the game's own included, but the clock is not,
// so the same seed plays nearly the same game, not exactly. Exit code 1 on any find. Needs Playwright with Chromium
// (preinstalled in Claude Code cloud sessions; in CI, see play.yml, with new dice each Monday).
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT, arg, chromium, serve, watchFreeze } from './browser.mjs';

const RUNS = {
  new:   { save: null },
  farm:  { save: 'v117.json' },
  phone: { save: 'v50.json', phone: true },
  shops: { save: 'r23.json' },   // opens every counter and dialog by its event
  mine:  { save: 'v90.json' },
  coop:  { save: 'v90.json' },
};
const SEED = +arg('seed', 1), SECS = +arg('secs', 45), ONLY = arg('only', '').split(',').filter(Boolean);
const names = ONLY.length ? ONLY : Object.keys(RUNS);
const unknown = names.filter((n) => !RUNS[n]);
if (unknown.length) { console.error(`No run called ${unknown.join(', ')}. There are: ${Object.keys(RUNS).join(', ')}.`); process.exit(2); }

const KEYS = ['Space', 'Space', 'Space', 'Space', ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `Digit${n}`),
  'KeyC', 'KeyI', 'KeyU', 'KeyJ', 'KeyX', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'Escape'];
const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
// Buttons that leave the farm or the page, and dialogs opened by an event that carries what they show.
const LEAVE_ALONE = 'Reset|debug|Import|Export|Save a copy|Switch farm|New farm|Start over|cheat|file';
const NEEDS_DATA = ['mail', 'creation', 'newgame', 'birth', 'talk', 'scene', 'message', 'placed', 'chest', 'sign', 'partnerLook'];

const mulberry = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// The dialogs ui/ opens with a plain event: on('ui:name', ...).
async function counters() {
  const dir = join(ROOT, 'src/ui'), found = new Set();
  for (const f of await readdir(dir)) {
    for (const m of (await readFile(join(dir, f), 'utf8')).matchAll(/on\('ui:([a-zA-Z]+)', *(\(\) =>|[a-zA-Z]+\))/g)) found.add(m[1]);
  }
  return [...found].filter((e) => !NEEDS_DATA.includes(e));
}

// Runs in the page: the bot's hands (window.BOT) on the game's own modules.
async function hands(name) {
  const at = (p) => import(new URL(`src/${p}`, document.baseURI).href);
  const [{ G }, { emit }, W, { MAPS, SOLID }, { ITEMS }, { PLACEABLES }, { runUpdaters }, { sleep }, { dateParts }, { TILE }] = await Promise.all(
    ['core/game.js', 'core/events.js', 'systems/world.js', 'data/maps.js', 'data/items.js', 'data/crafting.js', 'core/registry.js', 'systems/days.js', 'core/time.js', 'data/tiles.js'].map(at));
  const any = (list) => list[Math.floor(Math.random() * list.length)], $ = (s) => document.querySelector(s);
  const mine = name === 'mine' ? await at('systems/mine.js') : null, partner = name === 'coop' ? await at('systems/partner.js') : null;
  const busy = () => G.paused || G.cut, places = Object.keys(MAPS).filter((k) => !['mine', 'maze'].includes(k) && MAPS[k].grid);
  // Behind a gate still shut (the railway's rubble, the grove's log): nobody can be there yet, and the way back out ends in
  // the gate. Only those two tiles: a way out that ends in any other wall is still a find.
  const shut = (id) => Object.values(MAPS[id].exits || {}).some((e) => [TILE.rubble, TILE.fallenLog].includes(MAPS[e.to]?.grid?.[e.y]?.[e.x]));
  if (partner) { G.S.partner.picked = true; partner.join(); }
  window.BOT = {
    G,
    emit: (e) => emit(e),
    fast(n) { for (let i = 0; i < n && !G.paused; i++) runUpdaters(0.05); },
    go() {
      if (busy()) return '-';
      const id = any(places.filter((k) => !shut(k))), open = [];
      MAPS[id].grid.forEach((row, y) => [...row].forEach((ch, x) => { if (!SOLID.has(ch)) open.push([x, y]); }));
      if (!open.length) return '-';
      W.placePlayer(id, ...any(open), 'down'); emit('map:changed', id);
      return id;
    },
    rich() {
      const S = G.S;
      S.gold = Math.max(S.gold, 200000); S.energy = S.maxEnergy;
      for (const k of Object.keys(ITEMS)) if (!ITEMS[k].ring && !ITEMS[k].trinket && Math.random() < 0.4) S.bag[k] = Math.max(S.bag[k] || 0, 3);
      for (const k of Object.keys(PLACEABLES)) if (Math.random() < 0.4) S.kit[k] = Math.max(S.kit[k] || 0, 2);
    },
    clock() { if (!G.cut) G.S.time = any([360, 540, 720, 1000, 1140, 1320, 1500]); },
    // A night, and what a player must see after it: the next day on screen, the farm saved and the morning report (202).
    sleep() {
      if (busy()) return null;
      const day = G.S.day + 1, out = [];
      try { sleep(Math.random() < 0.2, Math.random() < 0.15 ? { awake: true } : {}); } catch (e) { out.push(`The night failed: ${e.message}`); }
      const d = dateParts(day), date = $('#date').textContent, saved = JSON.parse(localStorage.getItem('hollowmere-farm-v1'))?.day;
      if (G.S.day !== day) out.push('The night did not turn the day');
      if (!date.includes(`${d.season} ${d.d}`)) out.push(`After the night the screen says "${date}", not ${d.season} ${d.d}`);
      if (saved !== day) out.push(`After the night the farm saved is day ${saved}, not ${day}`);
      if ($('#modal').hidden || !/Good morning|Yesterday|Your mind gave out|Dawn, and no sleep/.test($('#mbody h2')?.textContent)) out.push('No morning report after the night');
      return out;
    },
    delve() {
      if (busy()) return '-';
      const zone = any(['hollow', 'cavern']), n = 1 + Math.floor(Math.random() * 110);
      G.S.hp = G.S.maxHp; G.S.energy = G.S.maxEnergy;
      mine.enterMine(n, zone);
      return `${zone} ${n}`;
    },
    two() {
      if (!G.P2) { partner.join(); return; }
      partner.partnerKeys({ [any(['up', 'down', 'left', 'right'])]: true }); this.fast(8); partner.partnerKeys({});
      if (Math.random() < 0.3) partner.partnerSlot(1);
      partner.partnerUse();
    },
    // What a player could press in the dialog on top, or null when none is open.
    open(alone) {
      const root = !$('#modal').hidden ? '#modal' : !$('#menu').hidden ? '#menu' : null, skip = new RegExp(alone, 'i');
      if (!root) return null;
      return [...document.querySelectorAll(`${root} button, ${root} select, ${root} input`)]
        .map((e, i) => ({ i, root, text: (e.textContent || e.id || e.type).trim().slice(0, 40), off: e.disabled || e.offsetParent === null || skip.test(`${e.textContent}${e.id}`) }))
        .filter((b) => !b.off);
    },
    press({ root, i }) {
      const e = document.querySelectorAll(`${root} button, ${root} select, ${root} input`)[i];
      if (!e) return;
      const tell = (...types) => types.forEach((t) => e.dispatchEvent(new Event(t, { bubbles: true })));
      if (e.tagName === 'SELECT') { e.selectedIndex = Math.floor(Math.random() * e.options.length); tell('change'); }
      else if (e.tagName === 'INPUT' && /range|number/.test(e.type)) { e.value = e.min || 1; tell('input', 'change'); }
      else e.click();
    },
    // What is wrong with the game right now, in words.
    wrong() {
      const S = G.S, out = [], modal = !$('#modal').hidden, menu = !$('#menu').hidden;
      const walk = (v, path, deep) => {
        if (typeof v === 'number') {
          if (!Number.isFinite(v)) out.push(`Not a number: ${path}`);
          else if (v < 0 && /^(gold|energy|hp|water|hay|feed|bin|time)$|^(bag|kit|seeds)\./.test(path)) out.push(`Below zero: ${path}`);
        } else if (v && typeof v === 'object' && deep < 7) for (const k in v) walk(v[k], path ? `${path}.${k}` : k, deep + 1);
      };
      walk(S, '', 0);
      if (G.paused && !modal && !menu && !$('#credits,#picture') && $('#title').hidden) out.push('Paused with nothing open');
      for (const line of document.body.innerText.split('\n')) if (/\bundefined\b|\bNaN\b|\[object|\bnull\b|\$\{/.test(line)) out.push(`Bad text: "${line.slice(0, 120)}"`);
      if (modal && !$('#mact button') && !$('#mbody button')) out.push('A dialog with no buttons');
      const ch = MAPS[S.map]?.grid?.[Math.floor((S.y - 2) / 16)]?.[Math.floor(S.x / 16)];
      if (S.map !== 'mine') {
        if (ch === undefined) out.push(`Off the map: ${S.map}`);
        else if (SOLID.has(ch) && !G.cut && !G.riding) out.push(`Inside a wall: ${S.map} "${ch}"`);
      }
      return out;
    },
  };
  // Every picture the bag, the shops and the counters can ask for.
  const [pics, { CROPS }, { SNACKS }] = await Promise.all([at('ui/picture.js'), at('data/crops.js'), at('data/theatre.js')]), bad = [];
  const draw = (fn, keys) => keys.forEach((k) => { try { fn(k); } catch (e) { bad.push(`No picture for ${k}: ${e.message}`); } });
  draw(pics.itemIcon, Object.keys(ITEMS)); draw(pics.seedIcon, Object.keys(CROPS)); draw(pics.kitIcon, Object.keys(PLACEABLES)); draw(pics.snackIcon, Object.keys(SNACKS));
  return bad;
}

const within = (job, ms) => Promise.race([job, new Promise((done) => setTimeout(done, ms))]);   // a frozen page may never close

// Plays one run, and gives up on it if the page freezes (280): what the bot did last is told with where the code was.
async function play(browser, base, name, events) {
  const trail = [], live = {}, froze = new Promise((_, no) => { live.froze = no; });
  try {
    const job = run(browser, base, name, events, trail, live);
    job.catch(() => {});   // once given up on, however it ends
    return await Promise.race([job, froze]);
  } catch (e) {
    if (e.message.startsWith('Froze')) e.trail = trail.slice(-8).join(' > ');
    throw e;
  } finally { live.watch?.stop(); if (live.context) await within(live.context.close(), 5000); }
}

async function run(browser, base, name, events, trail, live) {
  const how = RUNS[name], seed = SEED * 1000 + Object.keys(RUNS).indexOf(name), dice = mulberry(seed), pick = (list) => list[Math.floor(dice() * list.length)];
  const finds = new Map(), days = new Set(), maps = new Set(), pressed = new Set();
  const find = (what) => {
    const key = what.replaceAll(base, '/').slice(0, 300);
    if (!finds.has(key)) finds.set(key, trail.slice(-6).join(' > '));
  };
  const context = await browser.newContext(how.phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1200, height: 800 } });
  live.context = context;
  const page = await context.newPage();
  page.on('pageerror', (e) => find(`Error: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).map((s) => s.trim()).join(' | ')}`));
  page.on('console', (m) => { if (m.type() === 'error') find(`Console: ${m.text()}`); });
  page.on('dialog', (d) => d.dismiss());
  await page.addInitScript(([farm, n]) => {
    let a = n;   // the game's own dice, seeded
    Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    if (farm && !localStorage.getItem('hollowmere-farm-v1')) localStorage.setItem('hollowmere-farm-v1', farm);
  }, [how.save && await readFile(join(ROOT, 'tests/saves', how.save), 'utf8'), seed]);
  await page.goto(base);
  live.watch = await watchFreeze(page, base);
  live.watch.frozen.catch(live.froze);
  await page.click(`[data-title="${how.save ? 'continue' : 'new'}"]`);
  await page.waitForFunction(() => document.querySelector('#title').hidden, null, { timeout: 30000 });
  if (!how.save) await page.click('#mact button.primary');   // the creator, as it comes
  await page.waitForTimeout(1000);
  for (const bad of await page.evaluate(hands, name)) find(bad);

  const tap = async (key, ms = 20) => { trail.push(key); await page.keyboard.press(key, { delay: ms }); };
  const does = async (what) => { const got = await page.evaluate((w) => window.BOT[w](), what); trail.push(got ? `${what} ${got}` : what); return got; };
  let turns = 0, nights = 0, deck = [];   // deck: the counters still to open, so each has its turn
  for (const end = Date.now() + SECS * 1000; Date.now() < end; turns++) {
    const r = dice();
    if (await page.evaluate(() => !!document.querySelector('#credits') || !!window.BOT.G.cut)) { trail.push('skip'); await page.keyboard.press('Escape', { delay: 700 }); }
    // 209: a scene is played out before anything else, as for a player, who can open nothing over one: Esc held skips to
    // its question, which is never skipped (systems/cutscene.js), so that is answered with the keys.
    if (await page.evaluate(() => !!window.BOT.G.cut && !window.BOT.G.paused)) {
      if (await page.evaluate(() => !!window.BOT.G.cut.choice)) {
        for (let n = Math.floor(dice() * 4); n > 0; n--) await tap('ArrowDown');
        await page.waitForTimeout(400); await tap('Space'); trail.push('answer');
      } else await page.keyboard.press('Escape', { delay: 1500 });
      continue;
    }
    const open = await page.evaluate((alone) => window.BOT.open(alone), LEAVE_ALONE);
    if (open && r < 0.93) {
      if (!open.length || r < 0.12) await tap('Escape');
      else { const b = pick(open); pressed.add(b.text); trail.push(`[${b.text}]`); await page.evaluate((x) => window.BOT.press(x), b); }
    } else if ((r >= 0.16 && r < 0.20) || (!nights && turns > 15)) {   // every run sees a night, whatever the dice say
      trail.push('sleep');
      const bad = await page.evaluate(() => window.BOT.sleep());
      if (bad) { nights++; bad.forEach(find); }
    } else if (r < 0.10) maps.add(await does('go'));
    else if (r < 0.13) await does('clock');
    else if (r < 0.16) await does('rich');
    else if (name === 'shops' && r < 0.60) { if (!deck.length) deck = [...events].sort(() => dice() - 0.5); const e = deck.pop(); pressed.add(e); trail.push(`ui:${e}`); await page.evaluate((x) => { window.BOT.rich(); window.BOT.emit(`ui:${x}`); }, e); }
    else if (name === 'mine' && r < 0.32) maps.add(await does('delve'));
    else if (name === 'coop' && r < 0.45) await does('two');
    else if (r < 0.65) { await page.evaluate(() => window.BOT.fast(6)); await tap(pick(ARROWS), 40 + dice() * 160); }
    else { await tap(pick(KEYS)); await page.evaluate(() => window.BOT.fast(10)); }
    const now = await page.evaluate(() => ({ wrong: window.BOT.wrong(), day: window.BOT.G.S.day, map: window.BOT.G.S.map }));
    days.add(now.day); maps.add(now.map);
    now.wrong.forEach(find);
  }
  console.log(`${finds.size ? 'FOUND' : 'ok   '} ${name}: ${turns} actions, ${nights} nights, ${days.size} days, ${maps.size} places, ${pressed.size} different buttons and dialogs`);
  for (const [what, after] of finds) console.log(`  - ${what}\n    after: ${after}`);
  return { finds: finds.size, stuck: turns < 50 || !nights || maps.size < 3 };
}

const { base, close } = await serve(), events = await counters(), browser = await chromium.launch(), queue = [...names];
let finds = 0, broken = 0;
await Promise.all([0, 1].map(async () => {
  while (queue.length) {
    const name = queue.shift();
    try {
      const got = await play(browser, base, name, events);
      finds += got.finds;
      if (got.stuck) { broken++; console.log(`  - ${name}: the bot hardly played, so this run says little. Look at why it was stuck.`); }
    } catch (e) { broken++; console.log(`STOPPED ${name}: ${e.trail === undefined ? e.message.split('\n')[0] : `${e.message}\n    after: ${e.trail}`}`); }
  }
}));
await within(browser.close(), 5000); close();
console.log(finds || broken ? `${finds} find${finds === 1 ? '' : 's'}, ${broken} run${broken === 1 ? '' : 's'} that did not play through.` : 'Nothing broke.');
process.exit(finds || broken ? 1 : 0);

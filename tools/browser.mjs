// What a tool that plays the real game in a browser needs: Playwright's Chromium, the game served over HTTP, and its
// command line arguments.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { createRequire } from 'node:module';

export const ROOT = resolve(new URL('..', import.meta.url).pathname);
export const arg = (name, dflt) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1]; };

// Playwright: from the project if installed, else the globally installed copy.
let found;
try { found = await import('playwright'); }
catch { found = createRequire(join(process.execPath, '../../lib/node_modules/'))('playwright'); }
export const { chromium } = found;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
// Serves the game on a free port of this machine: { base, close }.
export async function serve(root = ROOT) {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, ''), file = path.endsWith('/') ? `${path}index.html` : path;
    try { const body = await readFile(join(root, file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { base: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } };
}

// 224: what keeps the game from being photographed right now ('' when it is being played): a tool that takes pictures
// asks before each one, so it never reports a set of pictures of the title screen as a clean run.
export const inTheWay = (page) => page.evaluate(async () => {
  const { G } = await import('/src/core/game.js'), open = (id) => document.querySelector(id)?.hidden === false;
  return !G.S || G.title || open('#title') ? 'the title screen' : G.cut ? 'a cutscene' : open('#modal') ? `a dialog (${document.querySelector('#mbody h2')?.textContent || 'untitled'})`
    : open('#menu') ? 'the menu' : G.paused ? 'a pause' : '';
});

// 224: from the title screen into play: Continue a seeded save, else a new farm as it comes, the arrival skipped. It
// waits for each step however slow the machine is, and throws when the game has not started within `secs`.
export async function intoGame(page, secs = 90) {
  const end = Date.now() + secs * 1000, cont = page.locator('#titleButtons [data-title="continue"]'), fresh = page.locator('#titleButtons [data-title="new"]');
  try {
    await cont.or(fresh).first().waitFor({ timeout: secs * 1000 });
    await (await cont.isVisible() ? cont : fresh).click({ timeout: Math.max(1, end - Date.now()) });
  } catch (e) { throw new Error(`The title screen's buttons did not work within ${secs} seconds: ${e.message.split('\n')[0]}`); }
  let what = 'the title screen', clear = 0;
  while (Date.now() < end) {
    what = await inTheWay(page);
    if (!what) { if (++clear === 3) return; await page.waitForTimeout(200); continue; }   // clear three looks running: a page may still be on its way
    clear = 0;
    const next = page.locator('#modal').getByRole('button', { name: /^(Start farming|Next|Continue|OK|Close)$/ }).first();
    if (what === 'a cutscene') await page.evaluate(async () => (await import('/src/systems/cutscene.js')).finish());
    else if (await next.isVisible()) await next.click({ timeout: 5000 }).catch(() => {});   // it may close under the click
    await page.waitForTimeout(200);
  }
  throw new Error(`The game had not started after ${secs} seconds: ${what} is still open`);
}

// 366: puts window.stand in the page, for tools that drive the frames themselves (perf.mjs, draws.mjs): maps (the ids of
// those that can be stood on), put(map, time) (the farmer where one can stand near the middle) and step(dt) (one frame).
export const standing = (page) => page.evaluate(async () => {
  const [{ G }, reg, { draw }, { MAPS, SOLID }, { T }] = await Promise.all(['core/game', 'core/registry', 'render/renderer', 'data/maps', 'core/constants'].map((m) => import(`/src/${m}.js`)));
  const ctx = document.querySelector('#game').getContext('2d');
  const spot = (m) => {
    if (m.spawn) return m.spawn;
    const g = m.grid, cx = g[0].length / 2, cy = g.length / 2; let best = null, bd = Infinity;
    g.forEach((row, y) => [...row].forEach((c, x) => { const d = (x - cx) ** 2 + (y - cy) ** 2; if (!SOLID.has(c) && d < bd) { bd = d; best = { x, y }; } }));
    return best || { x: 1, y: 1 };
  };
  window.stand = {
    maps: Object.keys(MAPS).filter((id) => MAPS[id].grid?.length && id !== 'maze'),
    put(map, time) { const at = spot(MAPS[map]); Object.assign(G.S, { map, x: at.x * T + 8, y: at.y * T + 12, dir: 'down', time, hp: 100 }); },
    step(dt = 1 / 60) { reg.runUpdaters(dt); draw(ctx); },
  };
});

// Watches a page for a freeze (280). A script that never ends leaves every later call to the page waiting for good, and
// says nothing. This asks the page for an answer all the time; when none comes for `secs`, it stops the script where it
// is and `frozen` rejects with an error whose message is where that was, innermost call first. stop() ends the watch.
export async function watchFreeze(page, base, secs = 20) {
  const cdp = await page.context().newCDPSession(page), files = new Map(), line = (f) => `${f.functionName || '(unnamed)'} ${(f.url || files.get(f.location.scriptId) || '?').replace(base, '')}:${f.location.lineNumber + 1}`;
  cdp.on('Debugger.scriptParsed', ({ scriptId, url }) => files.set(scriptId, url));
  await cdp.send('Debugger.enable');
  let asked = 0, over = false, timer;
  const frozen = new Promise((_, no) => {
    const tell = (where) => { if (over) return; over = true; clearInterval(timer); no(new Error(`Froze: the page did not answer for ${secs} s\n${where}`)); };
    cdp.on('Debugger.paused', (e) => { if (!asked) { cdp.send('Debugger.resume').catch(() => {}); return; }   // it answered after all
      tell(e.callFrames.slice(0, 12).map((f) => `    at ${line(f)}`).join('\n'));
    });
    timer = setInterval(() => {
      if (!asked) { asked = Date.now(); page.evaluate(() => 1).catch(() => {}).then(() => { asked = 0; }); return; }
      if (Date.now() - asked < secs * 1000) return;
      clearInterval(timer);
      cdp.send('Debugger.pause').catch(() => {});
      setTimeout(() => tell('    no script was running: the browser itself stalled'), 5000);
    }, 500);
  });
  frozen.catch(() => {});   // it may come when nobody waits for it any more
  return { frozen, stop() { over = true; clearInterval(timer); } };
}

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

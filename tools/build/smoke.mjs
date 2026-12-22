#!/usr/bin/env node
// Plays the built site (dist/site) in Chromium as a phone before it is published: a first visit starts a farm, the
// copy on the device then starts it offline, with no errors. Exits 1 otherwise. Needs Playwright, as the sweep does.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { ROOT } from '../preload.mjs';

const { chromium } = createRequire(join(ROOT, 'x.js'))('playwright');
const SITE = join(ROOT, 'dist', 'site');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
let down = false;
const server = createServer((req, res) => {
  if (down) return req.socket.destroy();
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)), file = join(SITE, path.endsWith('/') ? `${path}index.html` : path);
  if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', etag: `"${statSync(file).mtimeMs}"` });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, r));
const url = `http://localhost:${server.address().port}/?sw`, errors = [];
const browser = await chromium.launch();
let ok = false;
try {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const open = async (visit) => {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${visit}: ${e.message}`));
    page.on('console', (m) => {
      // Offline, a sound never played online is missing by design (its generated one plays); nothing else may be.
      if (m.type() === 'error' && !(down && m.location().url.includes('/assets/audio/'))) errors.push(`${visit}: ${m.text()} ${m.location().url}`);
    });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${visit}: ${r.status()} ${r.url()}`); });
    await page.goto(url);
    return page;
  };
  const first = await open('first visit');
  await first.tap('[data-title="new"]');
  await first.waitForSelector('#title', { state: 'hidden', timeout: 20000 });
  await first.getByRole('button', { name: /^(Start farming|Next)$/ }).first().waitFor({ timeout: 10000 });
  const kept = () => first.evaluate(async () => (await (await caches.open('hollowmere-meta')).keys()).length > 0);
  for (let i = 0; !await kept(); i++) {
    if (i > 100) throw new Error('no complete copy was kept on the device');
    await first.waitForTimeout(250);
  }
  await first.close();
  down = true;
  const later = await open('offline');
  await later.tap('[data-title="continue"]', { timeout: 20000 });
  await later.waitForSelector('#title', { state: 'hidden', timeout: 20000 });
  await later.waitForTimeout(1000);
  ok = !errors.length;
} catch (e) { errors.push(e.message); }
await browser.close();
server.close(); server.closeAllConnections();
console.log(ok ? 'The built site plays, online and offline.' : `The built site fails:\n- ${errors.join('\n- ')}`);
process.exit(ok ? 0 : 1);

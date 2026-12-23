#!/usr/bin/env node
// Plays the built site (dist/site) in Chromium as a phone before it is published: a first visit starts a farm, the
// copy on the device then starts it offline, with no errors; and (202) a farm left open while a newer version is
// published sleeps a night, sees the new day and its report, and goes on in the new version. Exits 1 otherwise. Needs Playwright, as the sweep does.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { ROOT } from '../preload.mjs';

const { chromium } = createRequire(join(ROOT, 'x.js'))('playwright');
const SITE = join(ROOT, 'dist', 'site');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
let down = false, release = 1;
const server = createServer((req, res) => {
  if (down) return req.socket.destroy();
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)), file = join(SITE, path.endsWith('/') ? `${path}index.html` : path);
  if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', etag: `"${statSync(file).mtimeMs}-${release}"` });
  const body = readFileSync(file);
  res.end(file === join(SITE, 'index.html') ? String(body).replace('<title>', `<meta name="release" content="${release}"><title>`) : body);
});
await new Promise((r) => server.listen(0, r));
const url = `http://localhost:${server.address().port}/?sw`, errors = [];
const browser = await chromium.launch();
let ok = false;

async function kept(page) {   // a loop: waitForFunction does not wait for an async answer
  for (let i = 0; !await page.evaluate(async () => (await (await caches.open('hollowmere-meta')).keys()).length > 0); i++) {
    if (i > 100) throw new Error('no complete copy was kept on the device');
    await page.waitForTimeout(250);
  }
}

// 202: an old farm in its house, played while release 2 goes out.
async function update() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`update: ${e.message}`));
  const farm = { ...JSON.parse(readFileSync(join(ROOT, 'tests', 'saves', 'v117.json'), 'utf8')), map: 'house' };
  await page.addInitScript((t) => { if (!localStorage.getItem('hollowmere-farm-v1')) localStorage.setItem('hollowmere-farm-v1', t); }, JSON.stringify(farm));
  const release2 = () => page.evaluate(() => document.querySelector('meta[name=release]')?.content === '2');
  const date = () => page.locator('#date').textContent(), buttons = page.locator('#modal:not([hidden]) #mact button');
  const through = async (sleep) => {   // the main button of each dialog, or the bed's Sleep
    for (let i = 0; i < 8 && await buttons.count(); i++) {
      if (sleep && (await buttons.allTextContents()).includes('Sleep')) { await buttons.filter({ hasText: 'Sleep' }).click(); return true; }
      const main = page.locator('#modal:not([hidden]) #mact button.primary');   // the report may offer a file too
      await (await main.count() ? main.first() : buttons.last()).click({ timeout: 5000 }); await page.waitForTimeout(200);
    }
    return false;
  };
  await page.goto(url);
  await page.tap('[data-title="continue"]');
  await page.waitForSelector('#title', { state: 'hidden', timeout: 20000 });
  await page.waitForTimeout(1000);
  await through();
  await kept(page);
  release = 2;
  await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 120000; document.dispatchEvent(new Event('visibilitychange')); });   // back to the game two minutes later
  await page.waitForFunction(() => !document.querySelector('#titleUpdate').hidden, null, { timeout: 20000 });
  if (await release2()) throw new Error('the new version took over in the middle of the day');
  const before = await date();
  let slept = false;
  for (const key of ['', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
    if (key) await page.keyboard.press(key, { delay: 90 });
    await page.keyboard.press('Space');
    await page.waitForTimeout(350);
    slept = await through(true);
    if (slept) break;
  }
  if (!slept) throw new Error('the bed was not found, so the night was not tested');
  await page.waitForTimeout(500);
  const after = await date();
  if (after === before) throw new Error(`the day on screen did not change after a night (${after})`);
  if (!await buttons.count()) throw new Error('no morning report after a night');
  // The report, then Bram's reckoning and the credits and Tavi's scene (209), which fall on this morning, until the page has reloaded into
  // release 2. That can happen between any two steps here, so a step cut off by it is not a failure.
  for (const end = Date.now() + 30000; ;) {
    try {
      if (await release2()) break;
      if (await page.locator('#credits').count()) await page.keyboard.press('Escape');   // they hold for a moment
      else if (await page.locator('.cut-choice:not([hidden]) button').count()) await page.locator('.cut-choice button').last().click({ timeout: 5000 });
      else if (await page.locator('.cut:not([hidden])').count()) await page.keyboard.press('Escape', { delay: 1300 });   // 209: a scene: held to skip to its question
      else await through();
    } catch (e) { if (!/context was destroyed|navigat|detached|Timeout 5000ms/i.test(e.message)) throw e; }
    if (Date.now() > end) throw new Error('the morning reload did not bring the new version');
    await page.waitForTimeout(300);
  }
  await page.waitForSelector('#title', { state: 'hidden', timeout: 20000 });   // nothing tapped: it goes on by itself
  await page.waitForTimeout(1000);
  if (await date() !== after) throw new Error(`the farm changed over the update: ${after}, then ${await date()}`);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await ctx.close();
}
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
  await kept(first);
  await first.close();
  down = true;
  const later = await open('offline');
  await later.tap('[data-title="continue"]', { timeout: 20000 });
  await later.waitForSelector('#title', { state: 'hidden', timeout: 20000 });
  await later.waitForTimeout(1000);
  await ctx.close();
  down = false;
  await update();
  ok = !errors.length;
} catch (e) { errors.push(e.message); }
await browser.close();
server.close(); server.closeAllConnections();
console.log(ok ? 'The built site plays, online and offline.' : `The built site fails:\n- ${errors.join('\n- ')}`);
process.exit(ok ? 0 : 1);

// The service worker (sw.js), run as it is against a pretend server and browser cache: the game starts from one
// complete kept version, an update comes in whole or not at all, and never while a page is open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CODE = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const BASE = 'https://farm.test/game/';

class FakeCache {
  map = new Map();
  key(r) { return typeof r === 'string' ? r : r.url; }
  async match(r) { return this.map.get(this.key(r))?.clone(); }
  async put(r, res) { this.map.set(this.key(r), res); }
  async delete(r) { return this.map.delete(this.key(r)); }
  async keys() { return [...this.map.keys()].map((url) => ({ url })); }
}

// site.files: path -> text; site.stamp: a deploy restamps every file's tag, as GitHub Pages does.
function world(files) {
  const site = { files: { ...files }, stamp: 1, online: true, asked: [], onAsk: null };
  const stores = new Map(), told = [], on = {};
  const caches = {
    open: async (n) => { if (!stores.has(n)) stores.set(n, new FakeCache()); return stores.get(n); },
    keys: async () => [...stores.keys()],
    delete: async (n) => stores.delete(n),
    match: async (r) => { for (const c of stores.values()) { const hit = await c.match(r); if (hit) return hit; } },
  };
  const fetch = async (r) => {
    const url = typeof r === 'string' ? r : r.url;
    let path = url.slice(BASE.length).split('?')[0] || 'index.html';
    site.asked.push(path); site.onAsk?.(path);
    if (!site.online) throw new TypeError('offline');
    const body = path === 'precache.json' ? JSON.stringify(Object.keys(site.files).filter((f) => !f.startsWith('assets/audio/'))) : site.files[path];
    return body === undefined ? new Response('', { status: 404 }) : new Response(body, { headers: { etag: `"${site.stamp}-${path}"`, 'cache-control': 'max-age=600' } });
  };
  let clock = 1000;
  const boot = () => {   // a fresh worker, as after the browser stopped it
    const self = { registration: { scope: BASE }, addEventListener: (k, fn) => { on[k] = fn; }, skipWaiting() {},
      clients: { claim: async () => {}, matchAll: async () => [{ postMessage: (m) => told.push(m) }] } };
    vm.runInNewContext(CODE, { self, caches, fetch, URL, Response, Headers, Uint8Array, Promise, Set, Error, JSON, Array, Date: { now: () => clock++ } });
  };
  boot();
  let last;
  const get = async (path, mode = 'cors') => {
    let answer; const waits = [];
    on.fetch({ request: { url: BASE + path, method: 'GET', mode, headers: new Headers() }, respondWith: (p) => { answer = p; }, waitUntil: (p) => waits.push(p) });
    const res = await answer, text = await res.text();
    await Promise.all(waits);
    last = res;
    return res.type === 'error' ? null : text;
  };
  const check = async () => { let done; on.message({ data: { check: true }, waitUntil: (p) => { done = p; } }); await done; };
  const forget = async () => { let done; on.message({ data: { forget: true }, ports: [{ postMessage() {} }], waitUntil: (p) => { done = p; } }); await done; };
  const deploy = (changes) => { Object.assign(site.files, changes); site.stamp++; };
  return { site, stores, told, boot, check, forget, deploy, open: () => get('', 'navigate'), get, header: (h) => last.headers.get(h) };
}
const V1 = { 'index.html': 'page 1', 'src/main.js': 'main 1', 'src/a.js': 'a 1', 'assets/sprites/p.png': 'art 1' };
const games = (w) => [...w.stores.keys()].filter((k) => k.startsWith('hollowmere-game-'));

test('after one visit the game opens without asking the network for anything, and offline', async () => {
  const w = world(V1);
  assert.equal(await w.open(), 'page 1');
  await w.check();
  assert.deepEqual(w.told, [], 'a first copy is not an update');
  w.site.asked = []; w.site.online = false;
  assert.equal(await w.open(), 'page 1');
  assert.equal(await w.get('src/main.js'), 'main 1');
  assert.equal(await w.get('assets/sprites/p.png?v=abc'), 'art 1');
  assert.deepEqual(w.site.asked, []);
});

// 202: played from the network, with its own copy kept: the page must still hear of a newer version.
test('a newer version is announced during the very first visit too', async () => {
  const w = world(V1);
  await w.open(); await w.check(); await w.check();
  assert.deepEqual(w.told, [], 'the same version again is not an update');
  w.deploy({ 'src/main.js': 'main 2' });
  await w.check();
  assert.equal(w.told.length, 1);
  await w.open();
  assert.equal(await w.get('src/main.js'), 'main 2');
});

test('an update waits for the page to open again, then every file is the new one', async () => {
  const w = world(V1);
  await w.check(); await w.open();
  w.deploy({ 'src/main.js': 'main 2', 'src/new.js': 'new 2' });
  await w.check();
  assert.equal(w.told.length, 1);
  assert.equal(await w.get('src/main.js'), 'main 1', 'the open page keeps its version');
  w.boot();
  assert.equal(await w.get('src/main.js'), 'main 1', 'also after the browser restarts the worker');
  await w.open();
  assert.equal(await w.get('src/main.js'), 'main 2');
  assert.equal(await w.get('src/new.js'), 'new 2');
  assert.equal(await w.get('src/a.js'), 'a 1');
  await w.check();
  assert.equal(games(w).length, 1, 'the old version is cleared');
});

test('kept files tell the browser to ask again, so its memory never mixes in an old module after an update', async () => {
  const w = world(V1);
  await w.check(); await w.open();
  await w.get('src/main.js');
  assert.equal(w.header('cache-control'), 'no-cache');
});

test('a deploy that changes nothing in the game is not offered as an update', async () => {
  const w = world(V1);
  await w.check(); await w.open();
  w.deploy({});
  await w.check();
  assert.deepEqual(w.told, []);
  assert.equal(games(w).length, 1);
});

test('a deploy landing in the middle of a check never leaves a mix of two versions', async () => {
  for (const when of [2, 3, 4, 5, 6, 7, 8]) {
    const w = world(V1);
    await w.check(); await w.open();
    w.deploy({ 'index.html': 'page 2', 'src/main.js': 'main 2', 'src/a.js': 'a 2' });
    let n = 0;
    w.site.onAsk = () => { if (++n === when) w.deploy({ 'index.html': 'page 3', 'src/main.js': 'main 3', 'src/a.js': 'a 3' }); };
    await w.check(); await w.open();
    const got = [await w.open(), await w.get('src/main.js'), await w.get('src/a.js')].map((t) => t.slice(-1));
    assert.equal(new Set(got).size, 1, `deploy at request ${when}: ${got}`);
  }
});

test('a check that fails half way keeps the version there was', async () => {
  const w = world(V1);
  await w.check(); await w.open();
  w.deploy({ 'src/main.js': 'main 2', 'src/a.js': undefined });
  await w.check();
  assert.deepEqual(w.told, []);
  await w.open();
  assert.equal(await w.get('src/main.js'), 'main 1');
  assert.equal(await w.get('src/a.js'), 'a 1');
});

test('a check cut short goes on from the files it had', async () => {
  const many = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`src/m${i}.js`, `m${i}`]));
  const w = world({ ...V1, ...many });
  let n = 0;
  w.site.onAsk = () => { if (++n === 120) w.site.online = false; };
  await w.check();
  assert.ok(![...w.stores.get('hollowmere-meta').map.keys()].length, 'nothing to play from yet');
  const had = w.stores.get(games(w)[0]).map.size;
  assert.ok(had > 50, `${had} files kept`);
  w.site.onAsk = null; w.site.online = true;
  await w.check(); await w.open();
  assert.equal(games(w).length, 1);
  w.site.online = false;
  for (const [f, text] of Object.entries({ ...V1, ...many })) if (f !== 'index.html') assert.equal(await w.get(f), text);
});

test('after a version that cannot start, forgetting it loads the game from the server again', async () => {
  const w = world({ ...V1, 'src/main.js': 'broken' });
  await w.check(); await w.open();
  w.deploy({ 'src/main.js': 'fixed' });
  assert.equal(await w.get('src/main.js'), 'broken');
  await w.forget();
  await w.open();
  assert.equal(await w.get('src/main.js'), 'fixed');
  assert.deepEqual(games(w), []);
});

test('a sound is kept once played, and a changed one is heard from the next time', async () => {
  const w = world({ ...V1, 'assets/audio/moo.ogg': 'moo 1' });
  assert.equal(await w.get('assets/audio/moo.ogg'), 'moo 1');
  w.deploy({ 'assets/audio/moo.ogg': 'moo 2' });
  assert.equal(await w.get('assets/audio/moo.ogg'), 'moo 1');
  assert.equal(await w.get('assets/audio/moo.ogg'), 'moo 2');
  w.site.online = false;
  assert.equal(await w.get('assets/audio/moo.ogg'), 'moo 2');
});

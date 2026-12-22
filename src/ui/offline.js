// v121: installs the service worker (sw.js), which keeps the whole game on the device: later starts load from there
// at once, online or not, and a newer version is fetched behind the game (docs/ARCHITECTURE.md, "Loading").
// src/boot.js calls keepOffline() when the game has started, or failed to (a broken version must still be able to
// update). Light imports only: this loads with the title.
// Not on itch.io (v233), whose player is an iframe on an origin every itch game shares. Not on localhost either,
// where an edit must show on the next reload; add ?sw to the address to try it there.
import { onItch } from '../core/host.js';
import { titleUpdate } from './titleScreen.js';

const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && !new URLSearchParams(location.search).has('sw');

export async function keepOffline() {
  if (!('serviceWorker' in navigator) || onItch) return;
  try {
    if (local) { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); return; }
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.update) titleUpdate(); });
    await navigator.serviceWorker.register('sw.js');
    (await navigator.serviceWorker.ready).active.postMessage({ check: true });
  } catch (e) { /* offline play unavailable */ }
}

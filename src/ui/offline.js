import { onItch } from '../core/host.js';
import { titleUpdate } from './titleScreen.js';

const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && !new URLSearchParams(location.search).has('sw');
const BACK = 60 * 1000, PLAYING = 30 * 60 * 1000;   // the least time between two looks: on coming back, and in play

let waiting = false, looked = 0;
export const updateWaiting = () => waiting;   // a newer version is on the device, whole, and loads at the next start

async function look(gap = 0) {
  if (waiting || Date.now() - looked < gap) return;
  looked = Date.now();
  try { (await navigator.serviceWorker.ready).active.postMessage({ check: true }); } catch (e) { /* offline play unavailable */ }
}

export async function keepOffline() {
  if (!('serviceWorker' in navigator) || onItch) return;
  try {
    if (local) { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); return; }
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.update) { waiting = true; titleUpdate(); } });
    await navigator.serviceWorker.register('sw.js');
    await look();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) look(BACK); });
    addEventListener('pageshow', (e) => { if (e.persisted) look(BACK); });
    setInterval(() => { if (!document.hidden) look(PLAYING); }, 60 * 1000);
  } catch (e) { /* offline play unavailable */ }
}

// 365: the speed readout, a debug tool for real phones: over the field, what this device manages while you play. The
// button is among the debug tools (not on itch.io: ui/debugPanel.js); the choice is kept, as the game reloads for an update.
import { speed } from '../core/meter.js';
import { shown, step } from '../core/pace.js';
import { addUpdater } from '../core/registry.js';
import { debugAllowed } from './debugPanel.js';

const KEY = 'hollowmere-speed', EVERY = 0.5;   // s between two readings: a number that changes faster cannot be read
const STEPS = ['full', 'light', 'light, half rate'];   // core/pace.js step()
const byId = (id) => globalThis.document?.getElementById(id);
let on = false, wait = 0;
try { on = debugAllowed && globalThis.localStorage?.getItem(KEY) === '1'; } catch (e) { /* storage unavailable */ }

export function speedText(got, hz, graphics) {
  if (!got) return 'Measuring…';
  return `${Math.round(got.fps)} fps, ${Math.round(hz)} Hz\nScript ${got.script.toFixed(1)} ms\nSlowest ${Math.round(got.slowest)} ms\nGraphics ${STEPS[graphics]}`;
}
function show() {
  const el = byId('speedReadout');
  if (!el) return;
  el.hidden = !on;
  if (on) el.textContent = speedText(speed.read(), 1000 / shown.refresh, step());
  byId('speedToggle')?.setAttribute('aria-pressed', String(on));
}
byId('speedToggle')?.addEventListener('click', (e) => {
  on = !on;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (err) { /* storage unavailable */ }
  show();
  e.currentTarget.blur();
});
addUpdater((dt) => { if (on && (wait -= dt) <= 0) { wait = EVERY; show(); } });
show();

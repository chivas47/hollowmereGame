// v396 (roadmap 126): the player's active statuses as icons under the meters, each with a tooltip (its name, what
// it does, when it ends). It only listens: status events and the clock; gameplay never calls it.
import { on } from '../core/events.js';
import { addUpdater } from '../core/registry.js';
import { statuses, statusDef } from '../systems/status/index.js';
import { describeStatus } from '../systems/status/describe.js';
import { drawStatusIcon } from '../render/statusIcons.js';

let shownKey = '', timed = false, since = 0;
function render() {
  const box = document.getElementById('statuses');   // the HUD's, never a dialog's (dom.js $ is scoped to dialogs)
  if (!box) return;
  const list = statuses('player').filter((r) => !statusDef(r.id).hidden).map((r) => describeStatus('player', r));   // v397: helpers (a brief interruption) stay off
  timed = list.some((d) => d.ends.endsWith(' s'));
  const key = list.map((d) => `${d.id}:${d.stacks}:${d.ends}:${d.effects.join()}`).join('|');
  if (key === shownKey) return;
  shownKey = key;
  box.hidden = !list.length;
  box.replaceChildren(...list.map((d) => {
    const el = document.createElement('span'), text = `${d.name}${d.stacks > 1 ? ` ×${d.stacks}` : ''}: ${d.effects.join(', ')}${d.ends ? ` (${d.ends})` : ''}`;
    el.className = `statusChip ${d.kind}`;
    el.title = text; el.setAttribute('aria-label', text); el.setAttribute('role', 'img');
    const cv = Object.assign(document.createElement('canvas'), { width: 16, height: 16 });
    if (drawStatusIcon(cv, d.icon)) el.append(cv); else el.textContent = d.name[0];
    if (d.stacks > 1) { const n = document.createElement('b'); n.textContent = d.stacks; el.append(n); }
    return el;
  }));
}
for (const e of ['status:applied', 'status:refreshed', 'status:stacked', 'status:extended', 'status:removed', 'state:changed', 'game:loaded']) on(e, render);
addUpdater((dt) => { if (timed && (since += dt) >= 0.5) { since = 0; render(); } });   // seconds left tick down

// Roadmap 264: a guardian on the HUD. The panel (in the goal line's place, ui/goal.js): its name, its health notched
// where each stage of the fight begins, and the line that tells you how its room helps. And the card: its name and the
// words under it, large over the field as it comes in and once more as it falls. 324: on a phone held upright the panel
// stands in the clock's place (ui/fieldnotes.js), with the time beside the name late at night; on a short one its hint
// has no room there and shows over the field for a while instead, each once a fight, and again when you tap the panel.
import { G, mapNow } from '../core/game.js';
import { on } from '../core/events.js';
import { addUpdater, addLayer } from '../core/registry.js';
import { MONSTERS } from '../data/monsters.js';
import { drawBossBar } from '../render/sprites.js';
import { drawOpen } from '../render/lairArt.js';
import { bossFight } from '../systems/bossFights.js';
import { slimes, monstersOn } from '../systems/monsters.js';
import { hud } from './hudPrefs.js';
import { upright } from './fieldnotes.js';
import { hintLine, lateTime } from './bossLine.js';
import { $, esc } from './dom.js';

const shownIn = () => hud.goal && hud.mode !== 'minimal' && hud.mode !== 'hidden';
// The panel's contents for the fight on this map, or null. Built once a line; only its bar moves after that.
export function panel() {
  const F = shownIn() ? bossFight() : null;
  if (!F) return null;
  const notches = F.marks.map((k, i) => `<s style="left:${k * 100}%"${F.stage > i + 1 ? ' class="past"' : ''}></s>`).join('');
  return `<div class="bossname"><span>${esc(MONSTERS[F.m.kind].name)}</span><i class="bosstime"></i><b></b></div><div class="bossbar" data-stage="${F.stage}"><u></u><i></i>${notches}</div><div class="bosshint">${esc(said(F))}</div>`;
}
const said = (F) => F.hint[0].toUpperCase() + F.hint.slice(1);
const line = hintLine(), short = typeof matchMedia === 'function' ? matchMedia('(max-height: 750px)') : null;   // where the panel is only its bar (styles.css)
addUpdater((dt) => {
  const el = $('#bossLine');
  if (!el) return;
  const F = shownIn() && upright() && short?.matches ? bossFight() : null;
  const text = line.step(F, dt, !!F?.unseen || $('#bossCard')?.hidden === false);
  el.hidden = !text;
  if (text && el.textContent !== said(F)) el.textContent = said(F);
});
if (globalThis.document) $('#bossTop')?.addEventListener('click', () => line.again());
let last = -1;
addUpdater(() => {
  const F = bossFight(), bar = F && $('#goal .bossbar');
  if (!bar) { last = -1; return; }
  if (bar.dataset.open !== `${F.open}`) { bar.dataset.open = `${F.open}`; $('#goal .bossname b').textContent = F.open ? 'Open' : 'On guard'; }   // 295: how it stands, beside its health
  const late = lateTime(G.S.time), clock = $('#goal .bosstime');
  if (clock.textContent !== late) clock.textContent = late;
  const k = Math.max(0, Math.min(1, F.m.hp / F.m.maxHp));
  if (k === last && bar.dataset.set) return;
  last = k; bar.dataset.set = '1';
  for (const el of bar.querySelectorAll('i,u')) el.style.width = `${(k * 100).toFixed(1)}%`;
});
// With the panel off (or a boss that has no fight of its own), its health is the small bar over it, as before.
addLayer(986, (c) => {
  if (mapNow() !== monstersOn()) return;
  const F = bossFight(), own = F?.m, t = performance.now() / 1000;
  for (const m of slimes) if (m === own ? !shownIn() : m.boss) drawBossBar(c, m, m === own ? { open: F.open, guard: !F.open, t } : {});
  if (F?.open) drawOpen(c, own, t);
});

const STAY = 2800;
let timer = null;
on('boss:card', ({ map, name, line, fell }) => {
  const el = $('#bossCard');
  if (!el || hud.mode === 'hidden') return;
  const seen = [G.S, G.P2].map((f) => f?.map === map);
  if (!seen[0] && !seen[1]) return;
  el.className = `bosscard${fell ? ' fell' : ''}${G.P2 && !(seen[0] && seen[1]) ? (seen[0] ? ' left' : ' right') : ''}`;
  el.innerHTML = `<b>${esc(name)}</b><span>${esc(line)}</span>`;
  el.hidden = false; void el.offsetWidth; el.classList.add('show');
  clearTimeout(timer); timer = setTimeout(() => { el.classList.remove('show'); timer = setTimeout(() => { el.hidden = true; }, 600); }, STAY);
});
on('map:changed', () => { const el = $('#bossCard'); if (el && !bossFight()) el.hidden = true; });   // a floor's guardian names itself just before the floor is shown

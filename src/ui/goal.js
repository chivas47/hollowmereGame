// v112: the objective reminder in the field's corner: the special order or challenge in hand, else the board
// request due soonest. One line, plus how many more wait; off with Objective in the menu, gone in minimal and hidden.
// v114: the objective tracked in the journal comes first; the next step of the story comes after the optional ones.
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { tracked } from '../systems/journal.js';
import { guideOn } from '../systems/guide.js';
import { hud } from './hudPrefs.js';
import { floorGoal } from '../systems/floors.js';
import { hunt, hunting, festivalToday } from '../systems/festivals.js';
import { addUpdater } from '../core/registry.js';
import { asFarmer } from '../systems/partner.js';
import { occupied } from '../systems/world.js';
import { panel } from './bossCard.js';
import { placeNotes } from './fieldnotes.js';
import { $, esc } from './dom.js';

const secondsLeft = () => Math.max(0, Math.ceil(hunt.t));
const huntLine = () => `<b>Eggs</b> ${hunt.found} of ${festivalToday()?.hunt?.need ?? hunt.found} <i class="left${secondsLeft() <= 10 ? ' last' : ''}">${secondsLeft()}s</i>`;
// What the place you are in asks of you, in a farmer's line: a guardian's fight (263) before the floor's own goal (v376).
// 453: each farmer has a line in their own half, for where they are. Returns whether there was something.
const shown = {};
function place(id) {
  const map = me()?.map, el = $(id), boss = panel(map);
  if (el.classList.contains('lair') !== !!boss) { el.classList.toggle('lair', !!boss); if (id === '#goal') placeNotes(); }   // 324: its place on a phone
  const eggs = !boss && hunting(map); el.classList.toggle('count', eggs);   // 457: a count against the clock shows whatever the HUD leaves out
  const floor = !boss && !eggs && hud.goal ? floorGoal(map) : null;
  const html = boss || (eggs ? huntLine() : floor ? `<b>Floor</b> ${esc(floor)}` : null);
  if (html !== null) { el.hidden = false; if (shown[id] !== html) el.innerHTML = html; }
  shown[id] = html;
  return html !== null;
}
function render() {
  const two = $('#goal2');
  if (two && !(G.P2 && asFarmer('p2', () => place('#goal2')))) two.hidden = true;
  asFarmer('you', yours);
}
function yours() {
  const el = $('#goal');
  if (place('#goal')) return;
  const list = hud.goal && !guideOn() && G.S.profile && G.S.firstWeek?.arrived ? tracked() : [];   // 434: nor behind the new farm screen or before the opening
    // v308: the guide's line stands in for it
  G.goalArrow = hud.goal;   // v312: the first week's arrow follows the Objective setting (systems/firstweek.js)
  el.hidden = !list.length;
  if (!list.length) return;
  const more = list.length > 1 && !list[0].hope ? `<span> +${list.length - 1} in the journal</span>` : '';
  const html = `<b>${list[0].id === G.S.journal.track ? 'Tracking' : 'Goal'}</b> ${esc(list[0].text)}${more}`;
  if (el.innerHTML !== html) el.innerHTML = html;
}

on('state:changed', render);
// v378: in the Hollow the floor's goal has live parts (a voice's direction, a rune's seconds left): refresh it twice a second
setInterval(() => { if (G.S && occupied('mine')) render(); }, 500);
on('hud:prefs', render);
// 457: the egg hunt's count, as each egg is found and each second goes
let counted = '';
addUpdater(() => { const now = hunt.on ? `${hunt.found}:${secondsLeft()}` : ''; if (now !== counted) { counted = now; render(); } });

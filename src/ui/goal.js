// v112: the objective reminder in the field's corner: the special order or challenge in hand, else the board
// request due soonest. One line, plus how many more wait; off with Objective in the menu, gone in minimal and hidden.
// v114: the objective tracked in the journal comes first; the next step of the story comes after the optional ones.
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { tracked } from '../systems/journal.js';
import { guideOn } from '../systems/guide.js';
import { hud } from './hudPrefs.js';
import { floorGoal } from '../systems/floors.js';
import { panel } from './bossCard.js';
import { placeNotes } from './fieldnotes.js';
import { $, esc } from './dom.js';

let lairHtml = null;
function render() {
  const el = $('#goal'), boss = panel();   // 263: a guardian's fight comes before everything
  if (el.classList.contains('lair') !== !!boss) { el.classList.toggle('lair', !!boss); placeNotes(); }   // 324: its place on a phone
  if (boss) { el.hidden = false; if (lairHtml !== boss) { lairHtml = boss; el.innerHTML = boss; } return; }
  lairHtml = null;
  const floor = hud.goal ? floorGoal() : null;   // v376: in the Hollow, the floor's own goal comes first
  if (floor) { const html = `<b>Floor</b> ${esc(floor)}`; el.hidden = false; if (el.innerHTML !== html) el.innerHTML = html; return; }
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
setInterval(() => { if (me()?.map === 'mine') render(); }, 500);
on('hud:prefs', render);

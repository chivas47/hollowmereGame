// Roadmap 142: the "Yesterday" page, before the morning news at 6 am (ui/dialogs.js): what you shipped, by kind,
// each stack with its icon, count, quality and gold, then your day. The numbers come from systems/recap.js.
import { ITEMS } from '../data/items.js';
import { NPCS } from '../data/npcs.js';
import { SKILLS } from '../data/skills.js';
import { QUALITY } from '../data/quality.js';
import { fmtGold } from '../core/format.js';
import { dateParts } from '../core/time.js';
import { hasRecap } from '../systems/recap.js';
import { itemIcon } from './picture.js';
import { esc } from './dom.js';

const nameOf = (id) => NPCS.find((d) => d.id === id)?.name || 'someone';
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// rc: the report's recap; day: the day it covers. '' when there is nothing to show.
export function recapHTML(rc, day) {
  if (!hasRecap(rc)) return '';
  const d = dateParts(day);
  let html = `<h2>Yesterday</h2><p class="role">${d.season} ${d.d}, Year ${d.year}.</p>`;
  if (rc.total > 0) {
    html += '<h3>Shipped</h3><table class="recap">';
    for (const g of rc.shipped) {
      html += `<tr class="rkind"><th colspan="2">${esc(g.name)}</th><td>${fmtGold(g.value)}</td></tr>`;
      for (const e of g.items) {
        const q = e.t ? ` <span class="role">${QUALITY[e.t].name}</span>` : '';
        html += `<tr><td><img src="${itemIcon(e.k)}" alt=""></td><td>${esc(ITEMS[e.k].name)} x${e.n}${q}</td><td>${fmtGold(e.value)}</td></tr>`;
      }
    }
    if (rc.unlisted > 0) html += `<tr class="rkind"><th colspan="2">Shipped before this list began</th><td>${fmtGold(rc.unlisted)}</td></tr>`;
    html += `<tr class="rtotal"><th colspan="2">Total, paid overnight</th><td>${fmtGold(rc.total)}</td></tr></table>`;
  } else html += '<p class="role">Nothing was shipped.</p>';
  const day1 = [];
  for (const s of rc.skills) day1.push(`${SKILLS[s.skill]?.name || s.skill} reached level ${s.level}.`);
  if (rc.fish) day1.push(`You caught ${rc.fish} fish.`);
  if (rc.slain) day1.push(`You defeated ${plural(rc.slain, 'creature')}.`);
  if (rc.talked.length) day1.push(`You talked with ${list(rc.talked.map((id) => esc(nameOf(id))))}.`);
  const dg = rc.gold.to - rc.gold.from;
  day1.push(`Gold: ${fmtGold(rc.gold.from)} in the morning, ${fmtGold(rc.gold.to)} at the end of the day (${dg >= 0 ? '+' : '-'}${fmtGold(Math.abs(dg))}), before the shipping.`);
  html += `<h3>Your day</h3><ul class="recapday">${day1.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  return html;
}

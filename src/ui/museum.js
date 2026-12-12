// v68: the museum's donation dialog (ui:museum) and the journal (J, ui:journal): collections, secret notes,
// achievements and completion (systems/museum.js).
import { tabLabel, pictureRow, pictureCell, pictureGrid, itemIcon, itemSilhouette, fishIcon, glyph, bar, chip } from './picture.js';
import { G, me } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { ITEMS } from '../data/items.js';
import { FISH } from '../data/fish.js';
import { SHOPS } from '../data/town.js';
import { ARTIFACTS, MUSEUM_ITEMS, MUSEUM_MINERALS, NOTES, ACHIEVEMENTS } from '../data/museum.js';
import { MILESTONES } from '../data/valley.js';   // 143
import { ERAS, LORE } from '../data/history.js';   // 144
import { dateParts } from '../core/time.js';
import { donate, donatable, nextReward, stats, achievementGoal, completion } from '../systems/museum.js';
import { openModal, closeModal } from './modal.js';
import { $ } from './dom.js';

const row = (title, text, btn = '') => `<div class="shoprow"><div><b>${title}</b><span>${text}</span></div>${btn ? `<div class="btns">${btn}</div>` : ''}</div>`;

function museum() {
  const M = G.S.museum, list = donatable(), next = nextReward();
  const rows = list.map((k) => row(ITEMS[k].name, `${ARTIFACTS[k] ? 'Artifact' : 'Mineral'}. You have ${G.S.bag[k]}.`, `<button data-donate="${k}">Donate</button>`)).join('');
  openModal(`<h2>${SHOPS.museum.name}</h2><p class="role">${SHOPS.museum.keeper} peers over a pair of small glasses. "One of each, for the cases. The valley's past belongs to everyone." Donated: <b>${M.donated.length} of ${MUSEUM_ITEMS.length}</b>.${next ? ` Next reward at ${next.at}: ${next.label.toLowerCase()}.` : ' Every case is full.'}</p>
    ${rows || '<p>You have nothing the museum still needs. Dig up artifacts at the wriggling marks in the ground, or bring gems from the Hollow.</p>'}`,
  [...(list.length > 1 ? [['Donate all', () => { list.forEach(donate); museum(); }]] : []), ['Leave', closeModal, true]]);
}

// v405: each tab's picture (render/glyphs.js), by its key; three keys differ from their picture's name
const GLYPH_OF = { ach: 'achievements', done: 'completion', cal: 'calendar' };
const TABS = [['museum', 'Museum'], ['fish', 'Fish'], ['notes', 'Notes'], ['ach', 'Achievements'], ['done', 'Completion']];
const EXTRA = {};   // v71: tabs added by other ui modules (ui/storage.js: calendar, quests, map, animals)
// v114: `front` tabs go before the museum's (ui/journal.js: Quests, Story, Map, People); the journal opens on the first.
let fronts = 0;
export function addJournalTab(key, label, render, front = false) { TABS.splice(front ? fronts++ : TABS.length, 0, [key, label]); EXTRA[key] = render; }
let last = null;   // the tab shown, so a click inside it can redraw it
export const redrawJournal = () => { if (!last || $('#modal').hidden) return; const sc = $('#modal .card').scrollTop; journal(last); $('#modal .card').scrollTop = sc; };
function journal(tab = TABS[0][0]) {
  last = tab;
  const S = me(), M = S.museum, st = stats();
  let body = '';
  if (EXTRA[tab]) body = EXTRA[tab]();
  else if (tab === 'museum') {
    // v185 (polish 76f): what you have, then one line for what is left, not a line per missing entry
    // 125d: every piece as a picture, the ones still to find as dark silhouettes (Nuno)
    const part = (keys, what) => { const left = keys.filter((k) => !M.donated.includes(k)).length;
      return pictureGrid(keys.map((k) => (M.donated.includes(k) ? pictureCell({ icon: itemIcon(k), label: ITEMS[k].name, attrs: 'tabindex="-1"' })
        : pictureCell({ icon: itemSilhouette(k), label: 'Not found yet', cls: 'none', attrs: 'tabindex="-1"' }))))
        + (left ? `<p class="role">${left} ${what} still to find.</p>` : `<p class="role">All ${keys.length} donated.</p>`); };
    // 144: the valley's history: each era with its finds' stories as they come in, and the era's page once complete
    const eras = ERAS.map((e) => { const got = e.items.filter((k) => M.donated.includes(k));
      return `<h4>${e.name} <span class="role">(${got.length} of ${e.items.length})</span></h4>${got.length === e.items.length ? `<p>${e.page}</p>` : ''}${got.map((k) => `<p class="role"><b>${ITEMS[k].name}.</b> ${LORE[k]}</p>`).join('')}`; }).join('');
    body = `<p>Donated ${M.donated.length} of ${MUSEUM_ITEMS.length}.</p><h3>Artifacts</h3>${part(Object.keys(ARTIFACTS), 'artifacts')}<h3>The valley's history</h3>${eras}<h3>Minerals</h3>${part(MUSEUM_MINERALS, 'minerals')}`;
  } else if (tab === 'fish') {
    const kinds = Object.keys(FISH), left = kinds.length - st.fish;
    body = `<p>Caught ${st.fish} of ${kinds.length} kinds.</p>${pictureGrid(kinds.map((k) => (S.fishLog[k] > 0   // 125d: a grid; not caught: a silhouette
      ? pictureCell({ icon: fishIcon(k), label: ITEMS[k].name, count: S.fishLog[k], attrs: 'tabindex="-1"' })
      : pictureCell({ icon: fishIcon(k, false), label: 'Not caught yet', cls: 'none', attrs: 'tabindex="-1"' }))))}${left ? `<p class="role">${left} kinds still to catch.</p>` : ''}`;
  } else if (tab === 'notes') {
    const found = NOTES.filter((n) => M.notes.includes(n.id));
    body = `<p>Found ${found.length} of ${NOTES.length}. Notes turn up at artifact spots and while foraging.</p>${found.map((n) => `<p><b>Note #${n.id}.</b> ${n.text}${n.dig && M.dug.includes(n.id) ? ' <span class="role">(dug up)</span>' : ''}</p>`).join('')}`;
  } else if (tab === 'ach') {
    // 143: what the valley knows you for (data/valley.js), each title with when it was noticed; nothing to claim.
    const known = MILESTONES.filter((m) => m.id in (S.valley?.got || {})).map((m) => { const d = S.valley.got[m.id], p = d > 0 && dateParts(d);
      return chip(p ? `${m.title}, ${p.season} ${p.d}, year ${p.year}` : m.title, 'good'); });
    body = `<h3>Known in the valley as</h3><p>${known.length ? known.join(' ') : 'Nothing yet. The valley is watching.'}</p><h3>Achievements</h3>` + ACHIEVEMENTS.map((a) => { const got = M.ach.includes(a.id), g = achievementGoal(a), n = Math.min(st[a.stat], g);   // 125d: a medal, or locked with its progress
      return pictureRow({ icon: glyph('achievements'), title: a.name, sub: a.desc, cls: got ? '' : 'locked',
        right: got ? chip('Done', 'good') : bar(n, g, `${n.toLocaleString('en-US')} of ${g.toLocaleString('en-US')}`) }); }).join('');
  } else {
    const c = completion();
    body = `<p>Your farm is <b>${c.total}% complete</b>.</p>${c.rows.map((x) => row(x.label, `${Math.floor(x.done * 100)}% done, worth ${x.weight}% of the total.`)).join('')}`;
  }
  const tabs = TABS.map(([k, l], i) => `<button data-jtab="${k}" ${k === tab ? 'disabled' : ''}${i === (TABS[0][0] === tab ? 1 : 0) ? ' data-autofocus' : ''}>${tabLabel(GLYPH_OF[k] || k, l)}</button>`).join('');   // v400: focus starts in the tab row
  openModal(`<h2>Journal</h2><div class="btns jtabs" role="tablist" aria-label="Journal tabs">${tabs}</div>${body}`, [['Close', closeModal, true]], { wide: tab === 'map' ? 'xl' : true });   // v114: wide; 141: the widest for the drawn map
  $('.jtabs [disabled]')?.scrollIntoView({ block: 'nearest', inline: 'center' });   // v184: on a narrow dialog the tabs are one scrolling row
}

on('ui:museum', museum);
on('ui:journal', () => journal());
$('#mbody').addEventListener('click', (e) => {
  const d = e.target.closest('[data-donate]'); if (d && !d.disabled) { donate(d.dataset.donate); museum(); return; }
  const t = e.target.closest('[data-jtab]'); if (t && !t.disabled) journal(t.dataset.jtab);
});
$('#journalBtn').addEventListener('click', () => emit('ui:journal'));

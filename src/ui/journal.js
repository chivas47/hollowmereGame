// v114: the journal's Quests, Story, Map and People tabs (systems/journal.js). They go first; the journal opens on Quests.
import { G, me } from '../core/game.js';
import { pictureRow, faceIcon } from './picture.js';
import { dateParts } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { NPCS } from '../data/npcs.js';
import { FISH } from '../data/fish.js';
import { DISHES } from '../data/cooking.js';
import { NOTES } from '../data/museum.js';
import { WORLD } from '../data/storage.js';
import { STORY, LANDMARKS, PIN_MAX, PIN_LENGTH } from '../data/journal.js';
import { SIGHTS, TRAIL } from '../data/sights.js';   // 205
import { objectives, storyDone, track, setMarkers, markers, addPin, removePin, recap, seen, worldKey, worldLinks } from '../systems/journal.js';
import { drawWorldMap, MAP_W, MAP_H, CW, CH, MARGIN } from '../render/worldMap.js';
import { hopeParts, partText } from '../systems/hopes.js';   // 209
import { HOPES } from '../data/hopes.js';
import { NPCRT, hasMet, hearts, heartStr, isCandidate } from '../systems/npcs.js';
import { addJournalTab, redrawJournal } from './museum.js';
import { $, esc, own } from './dom.js';
import { PressKey } from '../core/controls.js';

const row = (title, text, btn = '') => `<div class="shoprow"><div><b>${title}</b><span>${text}</span></div>${btn ? `<div class="btns">${btn}</div>` : ''}</div>`;
const when = (day) => { if (!day) return 'before this journal'; const p = dateParts(day); return `${p.season} ${p.d}, year ${p.year}`; };
const place = (k) => MAPS[k].name.replace(/^(The|Hollowmere) /, '').replace(/^./, (ch) => ch.toUpperCase());
// the map cell picked for details and pinning
const D = own(() => ({ pick: null }));   // 444

// Roadmap 141: the drawn map as a data URL, drawn again only when the season or the places found change.
let mapPic = { id: '', url: '' };
function mapPicture() {
  if (typeof document === 'undefined') return '';
  const season = dateParts(G.S.day).season, id = `${season}|${G.S.journal.seen.join()}`;
  if (mapPic.id === id) return mapPic.url;
  const c = document.createElement('canvas'); c.width = MAP_W; c.height = MAP_H;
  drawWorldMap(c.getContext('2d'), { season, found: new Set(G.S.journal.seen), links: worldLinks() });
  mapPic = { id, url: c.toDataURL() };
  return mapPic.url;
}
const pct = (v, of) => `${(v / of * 100).toFixed(3)}%`;

function objRow(o) {
  const on = G.S.journal.track === o.id;
  return row(`${on ? 'Tracking: ' : ''}${esc(o.name)}`, `${esc(o.how)} <i>${esc(place(o.map))}.</i>`,
    `<button data-jtrack="${esc(o.id)}" aria-pressed="${on}">${on ? 'Stop tracking' : 'Track'}</button>`);
}

// 209: a hope: what it opens first, then its parts with how far along each is.
function hopeRow(o) {
  const h = HOPES.find((x) => x.id === o.hope), on = G.S.journal.track === o.id;
  const parts = hopeParts(h.id).map((p) => `<li${p.have >= p.need ? ' class="done"' : ''}><b>${esc(p.name[0].toUpperCase() + p.name.slice(1))}</b> ${partText(p)}${p.note ? `. ${esc(p.note)}` : ''}</li>`).join('');
  return `<div class="shoprow hope${on ? ' on' : ''}"><div><b>${esc(h.name)}</b><span class="gift">Opens: ${esc(h.gives)}</span><span>${esc(h.where)}</span>
    ${on ? `<ul>${parts}</ul>` : `<span>${esc(o.progress.replace(/^./, (c) => c.toUpperCase()))}.</span>`}</div>
    <div class="btns"><button data-jtrack="${esc(o.id)}" aria-pressed="${on}">${on ? 'Set aside' : 'Aim for this'}</button></div></div>`;
}

addJournalTab('quests', 'Quests', () => {
  const S = me(), list = objectives(), hopes = list.filter((o) => o.hope), main = list.filter((o) => !o.optional && !o.hope), side = list.filter((o) => o.optional);
  const done = S.journal.log.map((l) => `<li>${esc(l.text)} <span class="role">${when(l.day)}</span></li>`).join('');
  const totals = `Board requests: ${S.questsDone || 0}. Special orders: ${S.orders.done || 0}. Sable's challenges: ${S.challenge.done || 0}.`;
  return `<p class="role">Track one objective to keep it on the HUD's Goal line. With none tracked it shows the most pressing.</p>
    ${hopes.length ? `<h3>What the valley could have again</h3>${hopes.map(hopeRow).join('')}` : ''}
    ${main.length || !hopes.length ? `<h3>Main</h3>${main.map(objRow).join('') || '<p class="role">The story is told, for now.</p>'}` : ''}
    <h3>Optional</h3>${side.map(objRow).join('') || '<p class="role">Nothing taken. The quest board in the village has requests and, from autumn, special orders.</p>'}
    <h3>Completed</h3><p>${totals}</p>${done ? `<ul>${done}</ul>` : '<p class="role">Nothing finished since this journal began.</p>'}`;
}, true);

addJournalTab('story', 'Story', () => {
  const S = me(), J = S.journal;
  const steps = STORY.map((s) => storyDone(s.id) ? `<li><b>${esc(s.name)}</b> <span class="role">done ${when(J.story[s.id])}</span></li>`
    : `<li>${esc(s.name)}: ${esc(s.how)}</li>`).join('');
  const lines = recap().map((l) => `<li>${esc(l)}</li>`).join('');
  const fish = Object.keys(FISH).filter((k) => S.fishLog[k] > 0).length, dishes = S.recipes.filter((k) => DISHES[k]);
  return `<h3>The valley's story</h3><ol>${steps}</ol>
    <h3>The story so far</h3>${lines ? `<ul>${lines}</ul>` : '<p class="role">Your story is just beginning.</p>'}
    <h3>Discoveries</h3><ul><li>Places found: ${J.seen.length} of ${Object.keys(WORLD).length} (the Map tab).</li>
    <li>Recipes: ${dishes.length} of ${Object.keys(DISHES).length}${dishes.length ? `: ${dishes.map((k) => esc(DISHES[k].name)).join(', ')}` : ''}.</li>
    <li>Fish kinds caught: ${fish} of ${Object.keys(FISH).length} (the Fish tab).</li>
    <li>Town sights: ${S.sights.seen.length} of ${SIGHTS.ids.length} (Hollowmere Town).${S.sights.trail > 0 && S.sights.trail < TRAIL.length ? ` ${esc(TRAIL[S.sights.trail - 1].clue)}` : ''}</li>
    <li>Secret notes: ${S.museum.notes.length} of ${NOTES.length} (the Notes tab).</li></ul>`;
}, true);

addJournalTab('map', 'Map', () => {
  const S = me(), J = S.journal, here = worldKey(S.map), who = {}, mk = markers(), track = J.track;
  for (const n of NPCRT) if (n.visible) (who[worldKey(n.map)] ||= []).push(n.def.name);
  const found = Object.keys(WORLD).filter(seen), info1 = (k) => {
    const pins = J.pins.filter((p) => p.map === k).length, m = mk[k] || [], hot = m.some((o) => o.id === track);
    return { pins, m, hot, cls: `${k === here ? ' here' : ''}${k === D.pick ? ' pick' : ''}` };
  };
  // 140b (polish 59): on a narrow dialog, a list of the places found (names do not fit on the drawn map there)
  const cells = found.map((k) => {
    const { pins, m, hot, cls } = info1(k);
    const tags = [m.length ? `<em class="mk${hot ? ' hot' : ''}">! ${m.length} quest${m.length > 1 ? 's' : ''}</em>` : '', pins ? `<em class="pin">◆ ${pins} pin${pins > 1 ? 's' : ''}</em>` : '', who[k] ? `<span>${who[k].length} here</span>` : ''].join('');
    return `<button class="wm${cls}" data-jpick="${k}" aria-pressed="${k === D.pick}">${esc(place(k))}${tags}</button>`;
  }).join('');
  // Roadmap 141: the drawn map, each place found a button laid over its patch, with its name and markers
  const spots = found.map((k) => {
    const { pins, m, hot, cls } = info1(k), [x, y] = WORLD[k];
    const label = [place(k), m.length ? `${m.length} quest${m.length > 1 ? 's' : ''}` : '', pins ? `${pins} pin${pins > 1 ? 's' : ''}` : '', who[k] ? `${who[k].length} here` : '', k === here ? 'you are here' : ''].filter(Boolean).join(', ');
    const pos = `left:${pct(MARGIN + x * CW, MAP_W)};top:${pct(MARGIN + y * CH, MAP_H)};width:${pct(CW, MAP_W)};height:${pct(CH, MAP_H)}`;
    const marks = `${m.length ? `<em class="mk${hot ? ' hot' : ''}">!</em>` : ''}${pins ? '<em class="pin">◆</em>' : ''}`;
    return `<button class="wspot${cls}" style="${pos}" data-jpick="${k}" aria-pressed="${k === D.pick}" aria-label="${esc(label)}">${marks ? `<span class="wmarks">${marks}</span>` : ''}<span class="wname">${esc(place(k))}</span></button>`;
  }).join('');
  let info = '<p class="role">Pick a place for what stands there, who is about, its quests and your pins.</p>';
  if (D.pick && seen(D.pick)) {
    const pins = J.pins.map((p, i) => [p, i]).filter(([p]) => p.map === D.pick);
    info = `<h3>${esc(MAPS[D.pick].name)}</h3><p>${esc(LANDMARKS[D.pick] || '')}.</p>
      ${who[D.pick] ? `<p>Here now: ${who[D.pick].map(esc).join(', ')}.</p>` : ''}
      ${(mk[D.pick] || []).map((o) => `<p><b>! ${esc(o.name)}</b></p>`).join('')}
      ${pins.map(([p, i]) => row(`◆ ${esc(p.text)}`, '', `<button data-junpin="${i}">Remove</button>`)).join('')}
      ${J.pins.length < PIN_MAX ? `<p><input id="jPinText" maxlength="${PIN_LENGTH}" placeholder="Good fishing spot" aria-label="Pin note"> <button data-jpin="${D.pick}">Pin</button></p>` : `<p class="role">All ${PIN_MAX} pins are in use. Remove one to add another.</p>`}`;
  }
  return `<p>You are in <b>${esc(MAPS[S.map]?.name || 'the Hollow')}</b>. Found ${J.seen.length} of ${Object.keys(WORLD).length} places.
    <button data-jmarkers aria-pressed="${J.markers}">Quest markers: ${J.markers ? 'on' : 'off'}</button></p>
    <div class="wmap" role="group" aria-label="World map" style="aspect-ratio:${MAP_W}/${MAP_H}"><img src="${mapPicture()}" alt="">${spots}</div>
    <div class="worldmap" role="group" aria-label="Places found">${cells}</div>${info}
    <p class="role">The coach runs from the town to the dunes; the boat from the beach to the island.</p>`;
}, true);

addJournalTab('people', 'People', () => {
  const S = me(), at = Object.fromEntries(NPCRT.map((n) => [n.id, n]));
  return `<p class="role">${PressKey('friends')} for gifts and tastes.</p><div class="cols">${NPCS.map((d) => {
    const st = S.npcs[d.id], met = hasMet(st), n = at[d.id];
    if (!met) return pictureRow({ icon: faceIcon(d.id, false), title: esc(d.name), sub: 'Not met yet.', cls: 'locked' });   // 125d: their shape until met
    const status = d.id === S.spouse ? (S.roommate ? 'Roommate' : 'Married') : S.wedding?.id === d.id ? 'Engaged' : st.dating ? 'Dating' : isCandidate(d.id) ? 'Single' : 'Friend';
    const where = n?.visible ? ` Now: ${esc(MAPS[worldKey(n.map)]?.name || '')}.` : '';
    return pictureRow({ icon: faceIcon(d.id), title: `${esc(d.name)} <span class="hearts" aria-label="${hearts(st)} hearts">${heartStr(st)}</span>`, sub: `${status}. ${esc(d.role)}.${where}` });   // 125d: their face
  }).join('')}</div>`;
}, true);

$('#mbody').addEventListener('click', (e) => {
  const t = e.target.closest('[data-jtrack]'); if (t) { track(t.dataset.jtrack); redrawJournal(); return; }
  const p = e.target.closest('[data-jpick]'); if (p) { D.pick = D.pick === p.dataset.jpick ? null : p.dataset.jpick; redrawJournal(); return; }
  const a = e.target.closest('[data-jpin]'); if (a) { if (addPin(a.dataset.jpin, $('#jPinText').value)) redrawJournal(); return; }
  const r = e.target.closest('[data-junpin]'); if (r) { removePin(+r.dataset.junpin); redrawJournal(); return; }
  if (e.target.closest('[data-jmarkers]')) { setMarkers(!G.S.journal.markers); redrawJournal(); }
});
$('#mbody').addEventListener('keydown', (e) => { if (e.target.id === 'jPinText' && e.key === 'Enter') { e.preventDefault(); $('[data-jpin]')?.click(); } });

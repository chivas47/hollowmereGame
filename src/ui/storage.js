// v71: management tools. Chest, sign and farm computer dialogs, the lost and found (from the town hall),
// and two journal tabs: calendar and the animals (systems/storage.js). v114: quests and the map moved to ui/journal.js.
import { carried, lostGear, claimLostGear } from '../systems/gear.js';
import { GEAR_BAG, GEAR_BASES, RARITY_NAMES } from '../data/gear.js';
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { today } from '../core/time.js';
import { ITEMS } from '../data/items.js';
import { NPCS } from '../data/npcs.js';
import { FESTIVALS } from '../data/festivals.js';
import { floatOn, shellTideOn } from '../data/traditions.js';
import { SEASON_LENGTH, WEEKDAYS } from '../data/seasons.js';
import { PLACEABLES } from '../data/crafting.js';
import { SIGN_LENGTH } from '../data/storage.js';
import { chestAt, roomOf, store, take, storeMatching, takeAll, claimLost, writeSign, farmReport } from '../systems/storage.js';
import { placedAt, pickUp } from '../systems/placeables.js';
import { animalDef, kindOf, hearts } from '../systems/livestock.js';
import { hearts as petHearts } from '../systems/pets.js';
import { PET } from '../data/pets.js';
import { PETS } from '../data/profile.js';
import { addJournalTab } from './museum.js';
import { ITEM_KIND } from '../data/bag.js';
import { counts } from '../systems/quality.js';
import { iconURL } from '../render/itemIcons.js';
import { onDrop } from './drag.js';
import { openModal, closeModal, pageScroll } from './modal.js';
import { faceIcon, pictureRow, animalIcon, petIcon, chip } from './picture.js';
import { $, esc, own, focusOn } from './dom.js';
import { qualityMark } from './inventory.js';

const row = (title, text, btn = '') => `<div class="shoprow"><div><b>${title}</b><span>${text}</span></div>${btn ? `<div class="btns">${btn}</div>` : ''}</div>`;
const sum = (q) => q.reduce((a, b) => a + b, 0);
const QUAL = ['', 'fine', 'prime', 'heirloom'];
const qualText = (q) => q.map((n, t) => (t && n ? `${n} ${QUAL[t]}` : '')).filter(Boolean).join(', ');
// the chest, sign or computer whose dialog is open; the chest dialog's bag search
const D = own(() => ({ at: null, needle: '' }));   // 444

function chest() {
  const p = chestAt(D.at.x, D.at.y);
  if (!p) { closeModal(); return; }
  const inside = Object.entries(p.store || {}), bag = Object.keys(G.S.bag).filter((k) => G.S.bag[k] > 0);
  // v113: icons; click an item to move it across, or drag it from one side to the other (ui/drag.js)
  const cell = (k, n, q, attr) => { const t = [3, 2, 1].find((i) => q[i]) || 0;
    return `<button class="bagcell" ${attr}="${k}" data-drag="${k}" title="${esc(`${ITEMS[k].name} × ${n}${qualText(q) ? `, ${qualText(q)}` : ''}`)}" aria-label="${esc(`${ITEMS[k].name} × ${n}`)}"><img src="${iconURL(k, ITEM_KIND[k])}" alt="" width="32" height="32" draggable="false"><b>${n}</b>${qualityMark(t)}</button>`; };
  const inCells = inside.map(([k, q]) => cell(k, sum(q), q, 'data-ctake')).join('');
  const bagCells = bag.filter((k) => !D.needle || ITEMS[k].name.toLowerCase().includes(D.needle)).map((k) => cell(k, G.S.bag[k], counts(k), 'data-cput')).join('');
  const sc = pageScroll(), same = !$('#modal').hidden && $('#mbody [data-drop="chest"]');
  openModal(`<h2>${PLACEABLES[p.kind].name}</h2><p class="role">Holds ${inside.length} of ${roomOf(p)} kinds. What is inside stays out of gifts, orders, machines and the bin. Pick an item to move it across, or drag it.</p>
    <h3>Inside</h3><div class="baggrid bagzone" data-drop="chest">${inCells || '<p class="role">Empty.</p>'}</div>
    <h3>Your bag</h3><p><input id="chestSearch" type="search" placeholder="Search the bag" aria-label="Search the bag" value="${esc(D.needle)}"></p>
    <div class="baggrid bagzone" data-drop="bag">${bagCells || `<p class="role">${bag.length ? 'Nothing matches.' : 'Your bag is empty.'}</p>`}</div>`,
  [['Add to matching', () => { storeMatching(D.at.x, D.at.y); chest(); }], ['Take all', () => { takeAll(D.at.x, D.at.y); chest(); }],
    ['Pick up', () => { if (pickUp(D.at.x, D.at.y)) closeModal(); }], ['Close', closeModal, true]], { size: 'wide' });
  if (same) pageScroll(sc);
  if (D.needle) { const box = $('#chestSearch'); focusOn(box); box.setSelectionRange(D.needle.length, D.needle.length); }
  onDrop((k, from, to) => { if (to === 'chest') store(D.at.x, D.at.y, k); else if (to === 'bag') take(D.at.x, D.at.y, k); chest(); });
}
$('#mbody').addEventListener('input', (e) => { if (e.target.id === 'chestSearch' && D.at) { D.needle = e.target.value.trim().toLowerCase(); chest(); } });

function sign() {
  const p = placedAt(D.at.x, D.at.y);
  if (!p) { closeModal(); return; }
  openModal(`<h2>Wood sign</h2><p>${p.text ? `It reads: <b>"${esc(p.text)}"</b>` : 'Nothing written on it yet.'}</p>
    <p><input id="signText" maxlength="${SIGN_LENGTH}" value="${esc(p.text || '')}" aria-label="Sign text" placeholder="Turnip field"></p>`,
  [['Write', () => { writeSign(D.at.x, D.at.y, $('#signText').value); sign(); }, true], ['Pick up', () => { if (pickUp(D.at.x, D.at.y)) closeModal(); }], ['Close', closeModal]]);
}

function computer() {
  const r = farmReport(D.at.map), where = D.at.map === 'greenhouse' ? 'greenhouse' : 'farm';
  const line = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  openModal(`<h2>Farm computer</h2><p class="role">A green screen hums to life.</p>
    ${row(`Crops ${where === "farm" ? "on" : "in"} the ${where}`, `${line(r.crops, 'crop', 'crops')} growing: ${r.ripe} ready to harvest, ${r.dry} not watered today. ${r.dead ? `${r.dead} dead. ` : ''}${line(r.open, 'tilled tile', 'tilled tiles')} empty.`)}
    ${row('Machines', `${line(r.machines, 'machine', 'machines')} on the farm: ${r.ready} ready to collect, ${r.idle} empty.`)}
    ${row('Animals', r.animals ? `${line(r.animals, 'animal', 'animals')}: ${r.unpetted} not petted today. ${r.goods} products waiting in the coop and barn.` : 'No animals yet.')}
    ${row('Stores', `${G.S.hay} hay in the loft, ${G.S.feed} feed at the coop. ${line(r.chests, 'chest', 'chests')} placed.`)}`,
  [['Pick up', () => { if (pickUp(D.at.x, D.at.y)) closeModal(); }], ['Close', closeModal, true]]);
}

function lostFound() {
  const list = Object.entries(G.S.lostFound);
  // v401 (roadmap 128b): gear that found your gear bag full waits here, each piece with its rarity and affixes
  const full = carried().length >= GEAR_BAG;
  const gear = lostGear().map((p, i) => row(esc(GEAR_BASES[p.base].name), `${RARITY_NAMES[p.rarity]}${p.affixes.length ? `, ${p.affixes.length} affix${p.affixes.length > 1 ? 'es' : ''}` : ''}${p.level > 1 ? `, item level ${p.level}` : ''}`,
    `<button data-lostgear="${i}" ${full ? `disabled title="Your gear bag is full (${GEAR_BAG})"` : ''}>Take</button>`)).join('');
  openModal(`<h2>Lost and found</h2><p class="role">A crate behind the clerk's desk. "Things turn up. We keep them for whoever comes asking."</p>
    ${gear ? `<h3>Gear <span class="role">${full ? 'make room in your gear bag to take it' : `${carried().length} of ${GEAR_BAG} in your gear bag`}</span></h3>${gear}<h3>Items</h3>` : ''}
    ${list.map(([k, q]) => row(`${ITEMS[k].name} × ${sum(q)}`, qualText(q) || 'Plain', `<button data-lost="${k}">Take</button>`)).join('') || '<p>The crate is empty. Anything left in a chest when you take it up ends up here.</p>'}`,
  [['Leave', closeModal, true]]);
}

on('ui:chest', (a) => { D.at = a; D.needle = ''; chest(); });
on('ui:sign', (a) => { D.at = a; sign(); });
on('ui:computer', (a) => { D.at = a; computer(); });
on('ui:lostfound', lostFound);
$('#mbody').addEventListener('click', (e) => {
  const put = e.target.closest('[data-cput]'); if (put && D.at) { store(D.at.x, D.at.y, put.dataset.cput); chest(); return; }
  const tk = e.target.closest('[data-ctake]'); if (tk && D.at) { take(D.at.x, D.at.y, tk.dataset.ctake); chest(); return; }
  const l = e.target.closest('[data-lost]'); if (l) { claimLost(l.dataset.lost); lostFound(); return; }
  const lg = e.target.closest('[data-lostgear]'); if (lg && !lg.disabled) { claimLostGear(+lg.dataset.lostgear); lostFound(); }   // v401
});

// ---- Journal tabs ----
addJournalTab('cal', 'Calendar', () => {
  // v184 (polish 76e): a day cell holds its number and a mark (star: a festival, dot: a birthday); the names are
  // listed in full under the grid, since no cell is wide enough for them on a phone, nor for "Midsummer" anywhere.
  const t = today(), events = [];
  const cells = Array.from({ length: SEASON_LENGTH }, (_, i) => {
    const d = i + 1, f = FESTIVALS.find((x) => x.season === t.season && x.day === d), b = NPCS.filter((n) => n.birthday?.season === t.season && n.birthday.d === d);
    const fl = floatOn({ season: t.season, d }), fest = [f?.name, fl?.name, shellTideOn({ season: t.season, d })?.title].filter(Boolean), born = b.map((n) => `${n.name}'s birthday`);
    if (fest.length || born.length) events.push([d, fest, born, b]);
    const what = [...fest, ...born].join(', '), marks = `${fest.length ? '<b>★</b>' : ''}${b.map((n) => `<img class="calface" src="${faceIcon(n.id)}" alt="">`).join('')}`;   // 125e: a birthday as the face
    return `<div class="cal${d === t.d ? ' now' : ''}${d < t.d ? ' past' : ''}"${what ? ` title="${esc(what)}" aria-label="${d}: ${esc(what)}"` : ''}><span>${d}</span>${marks}</div>`;
  }).join('');
  const list = events.map(([d, fest, born, b]) => `<li class="${d < t.d ? 'past' : ''}${d === t.d ? ' now' : ''}"><span>${d}</span>${[...fest.map((x) => `<b>★ ${esc(x)}</b>`), ...born.map((x, i) => `<img class="calface" src="${faceIcon(b[i].id)}" alt=""> ${esc(x)}`)].join('; ')}</li>`).join('');
  return `<h3>${t.season}, year ${t.year}</h3><p>Today is ${t.wd} the ${t.d}.</p><div class="calgrid">${WEEKDAYS.map((w) => `<div class="calhead">${w}</div>`).join('')}${cells}</div>
    ${list ? `<h3>This season</h3><ul class="calist">${list}</ul>` : ''}`;
});

addJournalTab('animals', 'Animals', () => {
  const S = me(), list = [...S.chickens, ...S.animals];
  const rows = list.map((a) => pictureRow({ icon: animalIcon(kindOf(a)), title: esc(a.name), cls: 'beastrow', sub: `${animalDef(kindOf(a)).name} <span class="hearts" aria-label="${hearts(a)} of 5 hearts">${'♥'.repeat(hearts(a))}${'♡'.repeat(5 - hearts(a))}</span>`,   // 125d
    right: a.pet === S.day ? chip('Petted today', 'good') : chip('Not petted today', 'warn') })).join('');
  const pet = S.pet ? pictureRow({ icon: petIcon(S.pet), title: esc(S.pet.name), cls: 'beastrow mate', sub: `${PETS[S.pet.kind]} <span class="hearts">${'♥'.repeat(petHearts(S.pet))}${'♡'.repeat(PET.max / PET.heart - petHearts(S.pet))}</span>`,   // 431
    right: (S.pet.patDay === S.day ? chip('Petted today', 'good') : chip('Not petted today', 'warn')) + (S.pet.bowlDay === S.day ? chip('Bowl full', 'good') : chip('Bowl empty', 'warn')) }) : '';
  const horse = S.horse ? pictureRow({ icon: animalIcon('horse'), title: esc(S.horse.name), cls: 'beastrow', sub: 'Horse, in the stable' }) : '';
  return `${pet || horse || rows ? `<div class="cols">${pet}${horse}${rows}</div>` : ''}${rows ? '' : '<p class="role">No farm animals yet. Bram builds a coop or a barn at the carpentry.</p>'}<p>Feed at the coop: ${S.feed}. Hay in the loft: ${S.hay}.</p>`;
});

// The Bag screen. v113: tabs; the Items tab is one grid or list of everything carried (items, seeds, kit) with icons,
// search, kinds, sorting, pins, a detail panel (description, quality, prices, used in), comparing two items and
// putting items in the chest you face, by button or by dragging (ui/drag.js).
import { G, me } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { today } from '../core/time.js';
import { ITEMS } from '../data/items.js';
import { CROPS, seedsName } from '../data/crops.js';
import { FISH } from '../data/fish.js';
import { tier } from '../data/upgrades.js';
import { QUALITY } from '../data/quality.js';
import { PLACEABLES } from '../data/crafting.js';
import { SKILLS, BONUS_PER_LEVEL } from '../data/skills.js';
import { skillProgress } from '../systems/skills.js';
import { PROFESSIONS } from '../data/professions.js';
import { pending } from '../systems/professions.js';
import { edible, eat, energyOf } from '../systems/cooking.js';
import { weapon } from '../systems/gear.js';
import { equipmentHTML, mountEquipment } from './equipment.js';
import { pictureRow, pictureCell, pictureGrid, chip, bar, tabLabel, itemIcon, seedIcon, kitIcon, fishIcon, toolIcon, skillIcon, glyph } from './picture.js';
import { pieceIconURL } from '../render/gearArt.js';
import { wardrobeGrid } from './clothing.js';
import { mainUid } from '../systems/gear.js';
import { BOOKS } from '../data/books.js';
import { BAIT, TACKLE, BOBBERS, BOBBER_EVERY } from '../data/angling.js';
import { baitOk, tackleOk, bobberStyles, fixTackle } from '../systems/fishing.js';
import { readBook, hasRead, masteryOpen } from '../systems/books.js';
import { masteryText } from './books.js';
import { openBox } from '../systems/market.js';
import { openModal, closeModal } from './modal.js';
import { esc } from './dom.js';
import { PETS } from '../data/profile.js';
import { BAG_KINDS, BAG_SORTS, BAG_VIEWS } from '../data/bag.js';
import { bagList, bagEntries, pinned, togglePin, describe, usedIn, needsOf, shippable, prices, facedChest, stash } from '../systems/bag.js';
import { iconURL } from '../render/itemIcons.js';
import { whenLoaded } from '../render/sheets.js';
import { slice, whenIdle } from '../core/slices.js';
import { onDrop } from './drag.js';
import { $, $$, pressedKey, refocusIn } from './dom.js';
import { keyName, actionOf, PressKey } from '../core/controls.js';
import { HOTBAR, ITEM_SLOTS } from '../data/hotbar.js';
import { assignItem, clearItem, slotOf } from '../systems/hotbarItems.js';
import { fmtGold } from '../core/format.js';
import { PRONOUNS, TRAITS, BACKGROUNDS } from '../data/persona.js';   // 180g

// 180g: pronouns, traits and background, under the profile line.
const personaLine = (pr) => {
  const bits = [PRONOUNS[pr.pronouns]?.label, ...(pr.traits || []).map((t) => TRAITS[t]?.label), BACKGROUNDS[pr.background]?.label].filter(Boolean);
  return bits.length ? `<p class="role">${esc(bits.join(' · '))}</p>` : '';
};

const row = (left, right, cls = '') => `<div class="inv-row ${cls}"><span>${left}</span><span>${right}</span></div>`;

// 325: what you read, fish with and place, on the Tools tab: it stood under the equipment screen, which made that scroll.
function toolsMore() {
  const S = me();
  const books = Object.entries(BOOKS).filter(([k]) => S.bag[k] > 0).map(([k, b]) => pictureRow({ icon: itemIcon(k), title: `${b.name} × ${S.bag[k]}`, sub: b.skill ? `${SKILLS[b.skill].name} XP` : b.all ? 'XP in every skill' : hasRead(k) ? 'already read' : b.power, right: b.power && hasRead(k) ? chip('Read', 'muted') : `<button data-read="${k}">Read</button>` })).join('');   // v40: a power book counts once
  const baits = Object.entries(BAIT).filter(([k]) => S.bag[k] > 0).map(([k, b]) => pictureRow({ icon: itemIcon(k), title: `${b.name} × ${S.bag[k]}`, sub: b.desc, right: S.bait === k ? chip('On the rod', 'good') : `<button data-bait="${k}" ${baitOk() ? '' : 'disabled title="Needs the ashwood rod"'}>Use</button>` })).join('');
  const tackles = (S.tackle ? pictureRow({ icon: itemIcon(S.tackle), title: TACKLE[S.tackle].name, sub: `${TACKLE[S.tackle].desc} ${S.tackleUses} catches left.`, right: chip('On the rod', 'good') }) : '')
    + Object.entries(TACKLE).filter(([k]) => S.bag[k] > 0).map(([k, t]) => pictureRow({ icon: itemIcon(k), title: `${t.name} × ${S.bag[k]}`, sub: t.desc, right: `<button data-tackle="${k}" ${tackleOk() ? '' : 'disabled title="Needs the ironwood rod"'}>Fix to rod</button>` })).join('');
  const bobbers = BOBBERS.slice(0, bobberStyles()).map((b, i) => `<button data-bobber="${i}" ${(S.bobber || 0) === i ? 'class="primary"' : ''}>${b.name}</button>`).join('');
  const kitKeys = Object.keys(PLACEABLES).filter((k) => S.kit[k] > 0);
  const kit = kitKeys.length ? pictureGrid(kitKeys.map((k) => pictureCell({ icon: kitIcon(k), label: PLACEABLES[k].name, count: S.kit[k] }))) : `<p class="role">Nothing crafted. ${PressKey('craft')} to craft.</p>`;
  return `${books ? `<h3>Books</h3>${books}` : ''}
    <h3>Rod <span class="role">bait, tackle and bobber</span></h3>${baits}${tackles}<div class="btns">${bobbers}</div><p class="role">A new bobber every ${BOBBER_EVERY} fish.${S.bait ? ` Bait on the rod: ${BAIT[S.bait].name}.` : ''}</p>
    <h3>Kit <span class="role">slot 7 places these</span></h3>${kit}`;
}

// v405 (roadmap 125a): every tab but Items in pictures (ui/picture.js): a thing reads by its picture first.
function otherTab(tab) {
  const S = me(), season = today().season;
  const fishing = (k) => (S.fishLog[k] ? 'caught' : 'not yet');
  if (tab === 'tools') {
    const t = (k) => tier(S, k);
    const toolRows = [
      ['hoe', t('hoe').label, t('hoe').reach > 1 ? 'Tills 3 in a row' : 'Tills grass'],
      ['can', t('can').label, `Holds ${S.maxw}`],
      ['axe', t('axe').label, t('axe').power > 1 ? 'Chops twice as fast; splits large stumps' : 'Chops trees and small stumps'],
      ['rod', t('rod').label, t('rod').zone ? 'Wider reel zone' : 'Cast at the pond'],
      ['pan', t('pan').label, `Slot 9: pans shimmering water, ${t('pan').rolls} find${t('pan').rolls > 1 ? 's' : ''} a time`],
      ['pick', t('pick').label, `Breaks mine rocks, ${t('pick').power} hit${t('pick').power > 1 ? 's' : ''} a swing`],
    ].map(([k, title, sub]) => pictureRow({ icon: toolIcon(k), title, sub })).join('')
      + pictureRow({ icon: pieceIconURL(mainUid()), title: weapon().name, sub: `Slot 5: ${weapon().kind}, damage ${weapon().damage}. Change it on the Gear tab.` })
      + pictureRow({ icon: glyph('items'), title: t('house').label, sub: `Max energy ${S.maxEnergy}` });
    const seeds = Object.entries(CROPS).map(([k, c]) => {
      const now = c.seasons.includes(season);
      return pictureCell({ icon: seedIcon(k), label: `${seedsName(k)}: ${now ? 'in season' : c.seasons.join(', ')}`, count: S.seeds[k] || 0, cls: `${now ? '' : 'muted'}${S.seeds[k] ? '' : ' none'}` });
    });
    const mats = Object.keys(ITEMS).filter((k) => ITEMS[k].material).map((k) => pictureCell({ icon: itemIcon(k), label: `${ITEMS[k].name}${edible(k) && S.bag[k] > 0 ? ' (press to eat)' : ''}`, count: S.bag[k] || 0, cls: S.bag[k] ? '' : 'none', attrs: edible(k) && S.bag[k] > 0 ? `data-eat="${k}"` : '' }));
    return `<h3>Tools</h3><div class="cols">${toolRows}</div><h3>Seeds <span class="role">dim: out of season</span></h3>${pictureGrid(seeds)}${toolsMore()}<h3>Materials <span class="role">kept for upgrades</span></h3>${pictureGrid(mats)}`;
  }
  if (tab === 'skills') {
    const rows = Object.entries(SKILLS).map(([k, sk]) => {
      const p = skillProgress(k), profs = (S.professions[k] || []).map((id) => chip(PROFESSIONS[id].name, 'good')).join('');
      return pictureRow({ icon: skillIcon(k), title: `${sk.name} <span class="role">level ${p.lv}</span>`, sub: profs, right: p.next ? bar(p.xp, p.next, `${p.xp} / ${p.next} XP`) : chip('Mastered', 'good') });
    }).join('');
    return `<h3>Skills <span class="role">each level: ${Math.round(BONUS_PER_LEVEL * 100)}% chance of a bonus item</span></h3><div class="cols">${rows}</div>`
      + (pending() ? '<div class="btns"><button data-profs>Choose a profession</button></div>' : '')
      + (masteryOpen() ? `<p class="role">${masteryText()}${S.mastery.claimed.length ? ` Mastered: ${S.mastery.claimed.map((k) => SKILLS[k].name).join(', ')}.` : ''}</p>` : '');   // v40
  }
  if (tab === 'wardrobe') return `<h3>Wardrobe <span class="role">sew clothes at a sewing machine</span></h3>${G.partnerActing && G.P2 ? '<div class="btns"><button data-p2look>Name and look</button></div>' : ''}${wardrobeGrid()}`;   // v334: farmer two renames
  if (tab === 'fish') {
    const known = Object.keys(FISH).filter((k) => S.fishLog[k]).length;
    const hint = (f) => (f.legendary ? `legendary: ${f.seasons[0]}${f.ice ? ', ice hole' : ''}${f.rain ? ', in rain' : ''}, fishing level ${f.level}` : f.spot === 'pot' ? 'a crab pot' : f.spot === 'ice' ? 'winter, ice hole' : f.seasons.length === 4 ? 'all year' : f.seasons.join(', '));
    const cells = Object.entries(FISH).map(([k, f]) => (S.fishLog[k]
      ? pictureCell({ icon: fishIcon(k), label: `${f.name}: ${S.fishLog[k]} caught, ${hint(f)}`, count: S.fishLog[k], attrs: 'data-fish' })
      : pictureCell({ icon: fishIcon(k, false), label: `Not caught yet: ${hint(f)}`, cls: 'unknown', attrs: 'data-fish' })));
    return `<h3>Fish log <span class="role">${known} of ${Object.keys(FISH).length}; dark ones are still to catch</span></h3><p class="fishsay" role="status">Pick a fish for its season or spot.</p>${pictureGrid(cells)}`;   // 213: hover alone left touch screens out
  }
  return equipmentHTML();   // the Gear tab: the equipment screen alone, sized to the frame (325)
}

// ---- v113: the Items tab ----
const TABS = { items: 'Items', gear: 'Gear', skills: 'Skills', wardrobe: 'Wardrobe', tools: 'Tools and seeds', fish: 'Fish log' };   // v405: each with its picture (render/glyphs.js)
const V = { tab: 'items', sel: null, cmp: null, q: '', cat: 'all' };   // what the Bag shows; the view and sort are saved (G.S.bagView)
const pct = (t) => `<span class="qual q${t}" style="color:${QUALITY[t].color}">${QUALITY[t].name}</span>`;
const icon = (e) => `<img src="${iconURL(e.id, e.kind)}" alt="" width="32" height="32" draggable="false">`;
// v120: the best quality in a cell, as 1 to 3 pips in the tier's colour, so it reads by count as well as colour.
export const qualityMark = (t) => (t ? `<i class="star" style="--q:${QUALITY[t].color}">${'<span></span>'.repeat(t)}</i>` : '');
const best = (e) => (e.q ? [3, 2, 1].find((t) => e.q[t]) : 0) || 0;

function cell(e) {
  const t = best(e), cls = `${V.sel === e.id ? ' sel' : ''}${pinned(e.id) ? ' pin' : ''}`;
  const tip = `${e.name} × ${e.n}${t ? `, best ${QUALITY[t].name.toLowerCase()}` : ''}`;
  if (G.S.bagView.view === 'list') {
    return `<button class="bagline${cls}" data-bagitem="${e.id}" data-drag="${e.id}" aria-label="${esc(tip)}">${icon(e)}<span>${esc(e.name)}${t ? ` ${pct(t)}` : ''}</span><span>× ${e.n}</span><span class="role">${e.worth ? `${fmtGold(e.worth)}` : BAG_KINDS[e.kind].name}</span></button>`;
  }
  return `<button class="bagcell${cls}" data-bagitem="${e.id}" data-drag="${e.id}" title="${esc(tip)}" aria-label="${esc(tip)}">${icon(e)}<b>${e.n}</b>${qualityMark(t)}</button>`;
}

function itemsGrid() {
  const list = bagList({ q: V.q, cat: V.cat, sort: G.S.bagView.sort }), pins = list.filter((e) => pinned(e.id)), rest = list.filter((e) => !pinned(e.id));
  const wrap = G.S.bagView.view === 'list' ? 'baglist' : 'baggrid';
  if (!list.length) return `<p class="role">${bagEntries().length ? 'Nothing matches.' : 'Empty. Harvest, forage or fish to fill it.'}</p>`;
  return `${pins.length ? `<h3>Pinned</h3><div class="${wrap}">${pins.map(cell).join('')}</div>` : ''}<div class="${wrap}">${rest.map(cell).join('')}</div>`;
}

function actions(e) {
  const S = me(), k = e.key, b = [];
  if (e.kind !== 'seed' && e.kind !== 'kit') {
    if (edible(k)) b.push(`<button data-eat="${k}">Eat</button>`);
    if (BOOKS[k] && !(BOOKS[k].power && hasRead(k))) b.push(`<button data-read="${k}">Read</button>`);
    if (BAIT[k]) b.push(S.bait === k ? '<span class="role">On the rod</span>' : `<button data-bait="${k}" ${baitOk() ? '' : 'disabled title="Needs the ashwood rod"'}>Put on the rod</button>`);
    if (TACKLE[k]) b.push(`<button data-tackle="${k}" ${tackleOk() ? '' : 'disabled title="Needs the ironwood rod"'}>Fix to rod</button>`);
    if (k === 'mysterybox') b.push('<button data-openbox>Open</button>');
    if (facedChest()) b.push(`<button data-stash="${k}">Put in the chest</button>`);
  }
  if (e.kind !== 'seed' && e.kind !== 'kit') b.push(hotButtons(k));   // v300
  b.push(`<button data-pin="${e.id}">${pinned(e.id) ? 'Unpin' : 'Pin'}</button>`);
  b.push(V.cmp === e.id ? '<button data-cmpoff>Stop comparing</button>' : `<button data-cmp="${e.id}">Compare</button>`);
  return `<div class="btns">${b.join('')}</div>`;
}

// v300: put the item in an item slot on the hotbar (keys 0, - and =), or take it off.
const slotKey = (n) => keyName(`slot${HOTBAR.length + n + 1}`) || `#${n + 1}`;   // a slot left without a key shows its number
function hotButtons(k) {
  const at = slotOf(k);
  const put = Array.from({ length: ITEM_SLOTS }, (_, n) => `<button data-hot="${n}" data-hotitem="${k}" ${at === n ? 'aria-pressed="true" class="primary"' : ''} title="Item slot ${slotKey(n)}">${slotKey(n)}</button>`).join('');
  return `<span class="hotpick"><span class="role">Item slot</span>${put}${at >= 0 ? `<button data-hotoff="${at}">Off the hotbar</button>` : ''}</span>`;
}
function detail(e) {
  const k = e.key, quals = e.q ? e.q.map((n, t) => (n ? `${n} ${pct(t)}` : '')).filter(Boolean).join(', ') : '';
  const sell = shippable(e.id) ? prices(k).map((v, t) => `${pct(t)} ${fmtGold(v)}`).join(' · ') : '';
  const uses = e.kind === 'seed' || e.kind === 'kit' ? [] : usedIn(k), needs = needsOf(e.id);
  return `<div class="bagdetail"><div class="baghead">${icon(e)}<div><b>${esc(e.name)}</b><span class="role">${BAG_KINDS[e.kind].name}${FISH[k]?.legendary ? ', legendary' : ''}</span></div></div>
    <p>${describe(e.id)}</p>
    ${row('You have', `${e.n}${quals ? ` (${quals})` : ''}`)}
    ${sell ? row('Sells for', sell) : row('Sells for', e.kind === 'seed' || e.kind === 'kit' ? 'Not shipped' : 'Not shipped: kept for crafting and upgrades')}
    ${e.worth ? row('Worth if shipped', `${fmtGold(e.worth)}`, 'total') : ''}
    ${needs.length ? `<h3>Made from</h3>${needs.map((x) => row(esc(x.name), `${x.n} <span class="role">(you have ${x.have})</span>`, x.have >= x.n ? '' : 'muted')).join('')}` : ''}
    ${uses.length ? `<h3>Used in</h3>${uses.map((u) => row(`${esc(u.name)} <span class="role">${u.where}</span>`, `needs ${u.n}`)).join('')}` : ''}
    ${actions(e)}</div>`;
}

function compare(a, b) {
  const line = (label, f) => `<tr><th>${label}</th><td>${f(a)}</td><td>${f(b)}</td></tr>`;
  const sell = (e) => (shippable(e.id) ? `${fmtGold(prices(e.key)[0])}` : 'Not shipped'), top = (e) => (shippable(e.id) ? `${fmtGold(prices(e.key)[3])}` : '');
  const eat = (e) => (edible(e.key) && energyOf(e.key) ? `${energyOf(e.key)}` : '');   // v300: raw food too
  return `<div class="bagdetail"><h3>Compare</h3><table class="bagcmp"><tr><th></th><td>${icon(a)} ${esc(a.name)}</td><td>${icon(b)} ${esc(b.name)}</td></tr>
    ${line('Kind', (e) => BAG_KINDS[e.kind].name)}${line('You have', (e) => e.n)}${line('Plain price', sell)}${line('Heirloom price', top)}
    ${line('Worth if shipped', (e) => (e.worth ? `${fmtGold(e.worth)}` : ''))}${line('Energy', eat)}${line('Used in', (e) => (e.kind === 'seed' || e.kind === 'kit' ? '' : usedIn(e.key).length || 'nothing'))}
    </table><div class="btns"><button data-cmpoff>Stop comparing</button></div></div>`;
}

function itemsTab() {
  const all = bagEntries(), kinds = Object.keys(BAG_KINDS).filter((k) => all.some((e) => e.kind === k));
  if (V.cat !== 'all' && !kinds.includes(V.cat)) V.cat = 'all';
  const sel = all.find((e) => e.id === V.sel), cmp = all.find((e) => e.id === V.cmp);
  if (!sel) V.sel = null;
  if (!cmp) V.cmp = null;
  const worth = all.reduce((s, e) => s + e.worth, 0), chest = facedChest();
  const cats = [['all', 'All'], ...kinds.map((k) => [k, BAG_KINDS[k].name])].map(([k, n]) => `<button data-bagcat="${k}" ${V.cat === k ? 'class="primary" aria-pressed="true"' : 'aria-pressed="false"'}>${n}</button>`).join('');
  const sorts = Object.entries(BAG_SORTS).map(([k, n]) => `<option value="${k}" ${G.S.bagView.sort === k ? 'selected' : ''}>${n}</option>`).join('');
  const views = Object.entries(BAG_VIEWS).map(([k, n]) => `<button data-bagview="${k}" ${G.S.bagView.view === k ? 'class="primary" aria-pressed="true"' : 'aria-pressed="false"'}>${n}</button>`).join('');
  return `<div class="bagbar"><input id="bagSearch" type="search" placeholder="Search the bag" aria-label="Search the bag" value="${esc(V.q)}">
      <label>Sort <select id="bagSort">${sorts}</select></label><div class="btns">${views}</div></div>
    <div class="btns bagcats">${cats}</div>
    <p class="role">${all.length} kinds carried. Worth ${fmtGold(worth)} if shipped. Drag an item onto Pinned to pin it${chest ? ', or onto the chest to put it away' : ''}.</p>
    <div class="bagdrops"><div class="bagzone" data-drop="pins">Pinned</div>${chest ? '<div class="bagzone" data-drop="chest">Chest you face</div>' : ''}${Array.from({ length: ITEM_SLOTS }, (_, n) => `<div class="bagzone hotzone" data-drop="hot${n}" title="Drop here for item slot ${slotKey(n)}">Item slot ${slotKey(n)}${G.S.itemSlots?.[n] ? `: ${esc(ITEMS[G.S.itemSlots[n]].name)}` : ''}</div>`).join('')}</div>
    <div class="bagmain"><div id="bagItems" data-drop="bag">${itemsGrid()}</div>
    <div class="bagside">${sel && cmp && sel !== cmp ? compare(cmp, sel) : sel ? detail(sel) : '<p class="role">Pick an item to read about it.</p>'}
    ${V.cmp && (!sel || sel === cmp) ? '<p class="role">Pick a second item to compare.</p>' : ''}</div></div>`;
}

// v235 (polish 77p): every press redraws the Bag, so the focus goes back to what was pressed (or what took its
// place), not to Close: a controller or keyboard player keeps their place (ui/dom.js).
function focusKey() {
  const keys = pressedKey();
  const cmp = keys?.[0].match(/^\[data-cmp="(.*)"\]$/);
  return cmp ? [`[data-bagitem="${cmp[1]}"]`, ...keys] : keys;   // compare: on to the second item
}
const refocus = (keys) => refocusIn(keys, ['[data-bagitem].sel', '[data-bagtab].primary']);

// v235: on a narrow screen the detail is held at the bottom, just above Close; the dialog's scroll padding leaves
// room for it, so a picked cell (or one a controller moves to) scrolls into view above it, not under it.
function placeSide() {
  const card = $('#modal .card'), side = $('#mbody .bagside'), main = $('#mbody .bagmain');
  card.style.scrollPaddingBottom = '';
  if (!side || getComputedStyle(main).display === 'grid') return;
  const b = Math.max(0, $('#mact').offsetHeight - 16);   // .actions sticks at bottom:-16px
  side.style.bottom = `${b}px`;
  card.style.scrollPaddingBottom = `${b + parseFloat(getComputedStyle(card).paddingBottom) + side.offsetHeight + 8}px`;   // sticky offsets count from inside the padding
}

function bag() {
  const pr = G.S.profile;   // 325: on the Skills tab, so the tabs stand in one place and every tab has the room
  const who = pr && V.tab === 'skills' ? `<p class="role">${esc(pr.name)} of ${esc(pr.farm)} Farm. Favourite thing: ${esc(pr.favourite)}. Pet: ${PETS[pr.pet].toLowerCase()}, waiting to move in.</p>${personaLine(pr)}` : '';
  const tabs = Object.entries(TABS).map(([k, n]) => `<button data-bagtab="${k}" ${V.tab === k ? `class="primary" aria-pressed="true"${k === 'gear' ? '' : ' data-autofocus'}` : 'aria-pressed="false"'}>${tabLabel(k, n)}</button>`).join('');   // v400: focus starts on the tab shown (the Gear tab: its main hand)
  const sc = $('#modal .card').scrollTop, same = bagOpen() && drawnTab === V.tab, keys = same && focusKey();   // v400: a new tab starts at its own focus, not the old tab's
  openModal(`<h2>Bag</h2><div class="btns bagtabs" role="tablist" aria-label="Bag tabs">${tabs}</div>${who}${V.tab === 'items' ? itemsTab() : otherTab(V.tab)}`, [['Close', closeModal, true]], { size: 'frame', fit: V.tab === 'gear' });
  $('#bagItems')?.classList.toggle('whole', same);   // 369: drawn again in place, every row at its real height, so the scroll stays where it was
  for (const b of $$('#mbody .bagtabs [aria-pressed="true"], #mbody .bagcats [aria-pressed="true"]')) b.scrollIntoView({ block: 'nearest', inline: 'center' });   // 213: the open one, on a phone's scrolling rows
  if (same) { $('#modal .card').scrollTop = sc; refocus(keys); }   // re-drawing after a click keeps your place
  placeSide();
  onDrop(bagDrop);
  mountEquipment($('#mbody .armory'));   // v400: the Gear tab's screen updates itself in place from here (ui/equipment.js)
  drawnTab = V.tab;
}
let drawnTab = null;   // v400: the tab last drawn (a change of tab drops the old focus)
function bagDrop(id, from, to) {
  if (/^hot\d$/.test(to)) { if (ITEMS[id]) assignItem(+to.slice(3), id); bag(); return; }   // v300: onto an item slot
  if (to === 'pins' && !pinned(id)) togglePin(id);
  else if (to === 'bag' && from === 'pins') togglePin(id);
  else if (to === 'chest' && !stash(id)) return;
  bag();
}
const bagOpen = () => !$('#modal').hidden && !!$('#mbody .bagtabs');
// Opening the Bag starts with no search, every kind and no comparison (v235); an action inside it (Eat, Wear)
// re-draws it through the same event and keeps them.
on('ui:inventory', () => { if (!bagOpen()) Object.assign(V, { cmp: null, q: '', cat: 'all' }); bag(); });

// 312: a full bag's hundred pictures were all drawn as it first opened, half a second on a phone. They are drawn ahead, one
// at a time in what frames leave over, once the sheets they come from are here.
function* iconsAhead() { for (const [k, n] of Object.entries(TABS)) { tabLabel(k, n); yield; } for (const e of bagEntries()) { iconURL(e.id, e.kind); yield; } }
let ahead = null;
function drawAhead(ms) { if (ahead && slice(ahead, ms).done) ahead = null; if (ahead) whenIdle(drawAhead); }
on('game:loaded', () => whenLoaded(() => { const idle = !ahead; ahead = iconsAhead(); if (idle) whenIdle(drawAhead); }));

// Typing in the search box re-draws only the items, so the box keeps its focus.
$('#mbody').addEventListener('input', (e) => {
  if (e.target.id !== 'bagSearch') return;
  V.q = e.target.value;
  $('#bagItems').innerHTML = itemsGrid();
});
$('#mbody').addEventListener('change', (e) => {
  if (e.target.id !== 'bagSort') return;
  G.S.bagView.sort = e.target.value; bag();
});
$('#mbody').addEventListener('click', (e) => {
  if (e.target.closest('[data-p2look]')) { emit('ui:partnerLook'); return; }   // v334 (roadmap 116c): their own name and look
  const t = e.target.closest('[data-bagtab]'); if (t) { V.tab = t.dataset.bagtab; bag(); return; }
  const fish = e.target.closest('[data-fish]');   // 213: what the cell's hover says, for touch, keys and controllers
  if (fish) { $('#mbody .fishsay').textContent = fish.title; return; }
  const it = e.target.closest('[data-bagitem]');
  if (it) { V.sel = V.sel === it.dataset.bagitem && !V.cmp ? null : it.dataset.bagitem; bag(); $(`#mbody [data-bagitem="${CSS.escape(it.dataset.bagitem)}"]`)?.scrollIntoView({ block: 'nearest' }); return; }   // v235: the detail is in view beside or under the grid; the cell stays in view
  const c = e.target.closest('[data-bagcat]'); if (c) { V.cat = c.dataset.bagcat; bag(); return; }
  const v = e.target.closest('[data-bagview]'); if (v) { G.S.bagView.view = v.dataset.bagview; bag(); return; }
  const p = e.target.closest('[data-pin]'); if (p) { togglePin(p.dataset.pin); bag(); return; }
  const cm = e.target.closest('[data-cmp]'); if (cm) { V.cmp = cm.dataset.cmp; V.sel = null; bag(); return; }
  if (e.target.closest('[data-cmpoff]')) { V.cmp = null; bag(); return; }
  const st = e.target.closest('[data-stash]'); if (st && stash(st.dataset.stash)) { bag(); }
  const ht = e.target.closest('[data-hot]'); if (ht) { assignItem(+ht.dataset.hot, ht.dataset.hotitem); bag(); return; }   // v300
  const ho = e.target.closest('[data-hotoff]'); if (ho) { clearItem(+ho.dataset.hotoff); bag(); }
});

// v300: with an item picked in the Bag, its item slot key (0, - or =) puts it there, as in Stardew.
addEventListener('keydown', (e) => {
  if (!bagOpen() || V.tab !== 'items' || !V.sel || !ITEMS[V.sel] || e.target.id === 'bagSearch') return;
  const a = actionOf(e.code), n = /^slot(\d+)$/.test(a || '') ? +a.slice(4) - HOTBAR.length - 1 : -1;
  if (!(n >= 0 && n < ITEM_SLOTS)) return;
  e.preventDefault(); e.stopImmediatePropagation();
  assignItem(n, V.sel); bag();
}, true);

// v34: a profession choice that waits opens from the bag.
document.querySelector('#mbody').addEventListener('click', (e) => {
  if (e.target.closest('[data-profs]')) { closeModal(); emit('ui:profession'); }
  const bt = e.target.closest('[data-bait]'); if (bt && !bt.disabled) { G.S.bait = bt.dataset.bait; emit('ui:inventory'); return; }   // v41
  const tk = e.target.closest('[data-tackle]'); if (tk && !tk.disabled) { fixTackle(tk.dataset.tackle); emit('ui:inventory'); return; }
  const bb = e.target.closest('[data-bobber]'); if (bb) { G.S.bobber = +bb.dataset.bobber; emit('ui:inventory'); return; }
  if (e.target.closest('[data-openbox]') && openBox()) { emit('ui:inventory'); return; }   // v69
  const rd = e.target.closest('[data-read]'); if (rd && readBook(rd.dataset.read)) { emit('ui:inventory'); return; }   // v40
  const ea = e.target.closest('[data-eat]');   // v35: eating from the bag
  if (ea && eat(ea.dataset.eat)) emit('ui:inventory');
});

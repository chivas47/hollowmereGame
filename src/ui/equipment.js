// v399 (roadmap 128c): the equipment screen, inside the bag's Gear tab: Diablo IV's shape in Hollowmere's look. The
// farmer stands between two columns of slots (armor and the main hand on the left, jewellery, the trinket and the off
// hand on the right); your numbers under them; the piece you pick shown as a card (its rarity's colour, base stats,
// affixes, what it does, how it compares with what you wear); the gear bag as a grid.
// v400: a mounted view that updates in place. The bag draws it once (equipmentHTML, then mountEquipment); after that
// a pick changes two buttons and the card, and wearing or taking off changes only the slots, bag cells and numbers
// that differ (each keyed by its slot or piece, so images already decoded are kept). Nothing redraws the dialog.
// How it is worked, the same with a mouse, a finger, keys or a controller:
//   hover (a mouse) or focus (keys, a controller's stick) shows a piece on the card; touch has no hover, so the
//   first tap shows it. Pressing the piece the card shows wears it (Use, A, a click, a second tap). Pressing a worn
//   slot moves focus to the card's Take off, so nothing comes off by a slip. Wearing or taking off keeps focus at
//   the same place in the grid, so the stick never loses its place.
import { esc } from './dom.js';
import { GEAR_SLOTS, SLOT_NAMES, SLOT_KIND, GEAR_BAG } from '../data/gear.js';
import { wornIn, carried, piece, isWorn, describePiece, compareWith, critChance, critPower, equip, unequip } from '../systems/gear.js';
import { salvage } from '../systems/reforge.js';
import { damageOf } from '../systems/monsters.js';
import { armor } from '../systems/health.js';
import { value } from '../systems/status/index.js';
import { speedMult } from '../systems/buffs.js';
import { slotOutline } from '../render/gearArt.js';
import { pieceIconURL, portraitURL } from './picture.js';

let sel = 'slot:mainHand';   // what the card shows: slot:<slot> or piece:<uid>
let view = null;             // the mounted screen's parts
let armed = null;            // v401: the piece whose Salvage was pressed once (a second press breaks it)
export const pickSlotOf = (slot) => { if (slot) sel = `slot:${slot}`; };

// v400: Diablo IV's order: each column ends in a hand, so up and down run straight along a column and left and right
// cross between them (a controller's stick never meets a gap under the portrait).
const LEFT = ['helmet', 'chest', 'gloves', 'boots', 'mainHand'], RIGHT = ['amulet', 'ring1', 'ring2', 'trinket', 'offHand'];

// ---- What each part shows (pure: strings and plain values) ----
function slotLook(slot) {
  const u = wornIn(slot), p = piece(u), d = u ? describePiece(u) : null;
  return { cls: p ? `r-${p.rarity}` : 'empty', img: u ? pieceIconURL(u) : slotOutline(SLOT_KIND[slot]), label: `${SLOT_NAMES[slot]}: ${d ? d.name : 'empty'}`, title: `${SLOT_NAMES[slot]}${d ? `: ${d.name}` : ''}` };
}
const pct = (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;
const statRows = () => [
  ['Damage', `${Math.round(damageOf() * 10) / 10}`],
  ['Critical hits', `${Math.round(critChance() * 100)}% for ×${Math.round(critPower() * 10) / 10}`],
  ['Armor', `${armor()} off each hit`],
  ['Speed', pct(speedMult() - 1)],
  ['Attack speed', pct(value('attackSpeed') - 1)],
];
const shownUid = () => { const [kind, id] = sel.split(':'); return kind === 'slot' ? wornIn(id) : id; };
function cardHTML() {
  const [kind, id] = sel.split(':'), uid = shownUid();
  if (!uid || !piece(uid)) {
    const slot = kind === 'slot' ? id : null;
    return `<div class="gcard empty"><b>${slot ? SLOT_NAMES[slot] : 'Gear'}</b><p class="role">${slot ? 'Nothing worn here yet. Pick a piece from the gear bag to wear it.' : 'Pick a slot or a piece.'}</p></div>`;
  }
  const d = describePiece(uid), cmp = compareWith(uid), slotNow = GEAR_SLOTS.find((s) => wornIn(s) === uid);
  const lines = d.lines.map((l) => `<li class="g${l.kind}">${esc(l.text)}</li>`).join('');
  const compare = cmp ? `<div class="gcompare"><span class="role">Against your ${esc(cmp.against.toLowerCase())}:</span>${cmp.changes.length ? cmp.changes.map((c) => `<span class="${c.better ? 'up' : 'down'}">${c.delta > 0 ? '+' : '−'}${c.pct ? `${Math.round(Math.abs(c.delta) * 100)}%` : Math.abs(c.delta)} ${c.label}</span>`).join('') : '<span class="role">no change in numbers</span>'}</div>` : '';
  const act = isWorn(uid)
    ? (slotNow === 'mainHand' ? '<span class="role">In your main hand (slot 5). Wield another to change it.</span>' : `<button data-unequip="${slotNow}">Take off</button>`)
    : `<button class="primary" data-equip="${esc(uid)}">${d.slot === 'mainHand' ? 'Wield' : 'Wear'}</button>`
      + `<button data-salvage="${esc(uid)}">${armed === uid ? `Salvage it? +${d.salvage} cinder` : 'Salvage'}</button>`;   // v401: two presses, as breaking it cannot be undone
  return `<div class="gcard r-${d.rarity}"><b class="gcardname">${esc(d.name)}</b><span class="gtype">${d.rarityName} ${esc(d.type.toLowerCase())}${d.level > 1 ? `, item level ${d.level}` : ''}</span>
    <ul class="glines">${lines}</ul>${compare}<div class="btns">${act}</div></div>`;
}

// ---- The first draw (inside the bag's Gear tab) ----
function slotHTML(slot) {
  const l = slotLook(slot), on = sel === `slot:${slot}`;
  return `<button class="gslot ${l.cls}${on ? ' sel' : ''}" data-gpick="slot:${slot}"${slot === 'mainHand' ? ' data-autofocus' : ''} data-sig="${esc(l.img)}|${l.cls}" aria-label="${esc(l.label)}" title="${esc(l.title)}" aria-pressed="${on}"><img src="${l.img}" alt=""></button>`;
}
function cellHTML(u) {
  const p = piece(u), d = describePiece(u), on = sel === `piece:${u}`;
  return `<button class="gcell r-${p.rarity}${on ? ' sel' : ''}" data-gpick="piece:${esc(u)}" aria-label="${esc(d.name)}" title="${esc(d.name)}" aria-pressed="${on}"><img src="${pieceIconURL(u)}" alt=""></button>`;
}
const EMPTY_CELL = '<span class="gcell none" aria-hidden="true"></span>';
export function equipmentHTML() {
  if (sel.startsWith('piece:') && !piece(sel.slice(6))) sel = 'slot:mainHand';
  const list = carried();
  return `<div class="gearfit"><div class="armory">
    <div class="gdoll">
      <div class="gcol">${LEFT.map(slotHTML).join('')}</div>
      <div class="gmid"><img class="gportrait" src="${portraitURL()}" alt="Your farmer"></div>
      <div class="gcol">${RIGHT.map(slotHTML).join('')}</div>
    </div>
    <div class="gside"><div class="gcardbox" aria-live="polite">${cardHTML()}</div><dl class="gstats">${statRows().map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>
    <div class="gbagwrap"><h3>Gear bag <span class="role gcount">${list.length} of ${GEAR_BAG}</span></h3><div class="gbag">${list.map(cellHTML).join('')}${EMPTY_CELL.repeat(Math.max(0, GEAR_BAG - list.length))}</div></div>
  </div></div>`;
}

// ---- After that: changes in place ----
// Focus without scrolling: scrolling forces the whole dialog's layout; a controller's step scrolls what it reaches itself.
const focusOn = (el) => { if (el && document.activeElement !== el) el.focus({ preventScroll: true }); };
const pickEl = (key) => view?.root.querySelector(`[data-gpick="${CSS.escape(key)}"]`);
function select(key) {
  if (key === sel) return;
  armed = null;
  for (const el of [pickEl(sel), pickEl(key)]) if (el) { const on = el.dataset.gpick === key; el.classList.toggle('sel', on); el.setAttribute('aria-pressed', String(on)); }
  sel = key;
  view.card.innerHTML = cardHTML();
}
function refresh() {
  const { root, bag, stats, count } = view, focused = document.activeElement, cells = [...bag.querySelectorAll('[data-gpick]')], at = cells.indexOf(focused);
  for (const slot of GEAR_SLOTS) {   // only the slots whose piece changed
    const el = pickEl(`slot:${slot}`), l = slotLook(slot), sig = `${l.img}|${l.cls}`;
    if (!el || el.dataset.sig === sig) continue;
    el.dataset.sig = sig; el.className = `gslot ${l.cls}${sel === `slot:${slot}` ? ' sel' : ''}`;
    el.setAttribute('aria-label', l.label); el.title = l.title; el.firstElementChild.src = l.img;
  }
  // the bag: keep each piece's cell (keyed by uid), add the new ones, drop the gone ones, then empty cells to 36
  const want = carried(), have = new Map(cells.map((c) => [c.dataset.gpick.slice(6), c]));
  for (const [u, c] of have) if (!want.includes(u)) c.remove();
  want.forEach((u, i) => {
    const node = bag.children[i], keep = have.get(u);
    if (keep && node === keep) return;
    const c = keep || Object.assign(document.createElement('template'), { innerHTML: cellHTML(u) }).content.firstElementChild;
    bag.insertBefore(c, node || null);
  });
  const blanks = [...bag.querySelectorAll('.none')], need = Math.max(0, GEAR_BAG - want.length);
  for (let i = blanks.length; i > need; i--) blanks[i - 1].remove();
  for (let i = blanks.length; i < need; i++) bag.insertAdjacentHTML('beforeend', EMPTY_CELL);
  count.textContent = `${want.length} of ${GEAR_BAG}`;
  statRows().forEach(([, v], i) => { if (stats[i].textContent !== v) stats[i].textContent = v; });
  view.card.innerHTML = cardHTML();
  // focus stays where it was in the grid: on the piece now in that place, or the one before it
  if (at >= 0 && !root.contains(focused)) { const now = [...bag.querySelectorAll('[data-gpick]')]; focusOn(now[at] || now[now.length - 1] || pickEl(sel)); }
}

function onClick(e) {
  const sv = e.target.closest('[data-salvage]');
  if (sv) {   // v401: the first press asks, the second breaks it into cinder shards; focus goes to the cell now in its place
    e.stopPropagation();
    const uid = sv.dataset.salvage;
    if (armed !== uid) { armed = uid; view.card.innerHTML = cardHTML(); focusOn(view.card.querySelector('[data-salvage]')); return; }
    const at = [...view.bag.querySelectorAll('[data-gpick]')].findIndex((c) => c.dataset.gpick === `piece:${uid}`);
    armed = null;
    if (!salvage(uid)) return;
    const now = () => [...view.bag.querySelectorAll('[data-gpick]')];
    refresh();
    const next = now()[at] || now()[now().length - 1];
    if (next) { select(next.dataset.gpick); focusOn(next); } else { select('slot:mainHand'); focusOn(pickEl('slot:mainHand')); }
    return;
  }
  const act = e.target.closest('[data-equip], [data-unequip]');
  if (act) {
    e.stopPropagation();
    if (act.dataset.equip) { const to = equip(act.dataset.equip); if (to) { select(`slot:${to}`); refresh(); focusOn(pickEl(`slot:${to}`)); } }
    else if (unequip(act.dataset.unequip)) { refresh(); focusOn(pickEl(sel)); }
    return;
  }
  const pick = e.target.closest('[data-gpick]');
  if (!pick) return;
  e.stopPropagation();
  const key = pick.dataset.gpick;
  if (key !== sel) { select(key); return; }   // a first tap shows it
  if (key.startsWith('piece:')) {   // pressing the piece shown wears it; refresh() puts focus (and so the card) on the piece now in its place
    const to = equip(key.slice(6));
    if (!to) return;
    if (document.activeElement !== pick) focusOn(pick);   // so refresh() knows where in the grid you were (a pad's A already has it there)
    refresh();
    if (!view.bag.querySelector('[data-gpick]')) { select(`slot:${to}`); focusOn(pickEl(`slot:${to}`)); }
  } else focusOn(view.card.querySelector("button"));   // a worn slot: to its Take off
}
const onFocus = (e) => { const p = e.target.closest?.('[data-gpick]'); if (p) select(p.dataset.gpick); };
const onHover = (e) => { if (e.pointerType !== 'mouse') return; const p = e.target.closest('[data-gpick]'); if (p) select(p.dataset.gpick); };

// Called by the bag each time it draws the Gear tab (a new dialog body each time).
export function mountEquipment(root) {
  if (!root) { view = null; return; }
  view = { root, bag: root.querySelector('.gbag'), card: root.querySelector('.gcardbox'), stats: [...root.querySelectorAll('.gstats dd')], count: root.querySelector('.gcount') };
  root.addEventListener('click', onClick);
  root.addEventListener('focusin', onFocus);
  root.addEventListener('pointerover', onHover);
  const a = document.activeElement;   // focus may have started inside before we listened (data-autofocus): the card follows it
  if (root.contains(a) && a.dataset.gpick) select(a.dataset.gpick);
}

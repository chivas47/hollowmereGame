// Dialogs for the sewing machine, the dye pots and mannequins, and the wardrobe in the bag.
import { pictureCell, pictureGrid, clothesIcon, outfitIcon } from './picture.js';
import { OUTFIT_SLOTS, OUTFIT_NAME_MAX, saveOutfit, wearOutfit, renameOutfit, forgetOutfit, setSeasonOutfit } from '../systems/outfits.js';
import { SEASONS } from '../data/seasons.js';
import { G, me, lookOwner } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { ITEMS } from '../data/items.js';
import { CLOTHES, CLOTH, SLOTS, DYEABLE } from '../data/clothing.js';
import { weaveCloth, tailor, dye, dyeOf, dressMannequin, pieceColor, wear, piecePattern, patternPiece, PATTERNABLE, PATTERN_COST, adorn } from '../systems/clothing.js';
import { PATTERNS, GLASSES, EARRINGS, NECKLACES } from '../data/people.js';
import { LOOKS } from '../data/profile.js';
import { pickUp } from '../systems/placeables.js';
import { turnFurniture, canTurn } from '../systems/house.js';
import { openModal, closeModal } from './modal.js';
import { $, own } from './dom.js';

const D = own(() => ({ at: null, dyeing: null }));   // 444
const chip = (c) => `<span class="decor" style="background:${c}"></span>`;
const pickUpAction = () => ['Pick up', () => { if (pickUp(D.at.x, D.at.y)) closeModal(); }];
const turnAction = () => (canTurn(D.at.x, D.at.y) ? [['Turn', () => turnFurniture(D.at.x, D.at.y)]] : []);   // v99

function sewing() {
  const S = me(), cloth = S.bag.cloth || 0;
  const rows = Object.entries(CLOTHES).filter(([, c]) => c.from).map(([k, c]) => {
    const have = c.from === 'cloth' ? cloth >= 2 : S.bag[c.from] > 0, owned = S.wardrobe[k];
    return `<div class="shoprow"><div class="furnrow">${chip(c.color)}<div><b>${c.name}</b><span>${SLOTS[c.slot]}${c.def ? `, the look only (as gear, in the bag: defense ${c.def})` : ''}. Cloth + ${ITEMS[c.from].name}${owned ? '. You have it.' : ''}</span></div></div>
      <div class="btns"><button data-sew="${c.from}" ${owned || !cloth || !have ? 'disabled' : ''}>Sew</button></div></div>`;
  }).join('');
  openModal(`<h2>Sewing machine</h2><p class="role">Cloth: <b>${cloth}</b>. Fiber: <b>${S.bag.fiber}</b>. One cloth plus an item makes the piece that item belongs to.</p>
    <div class="btns"><button data-weave="1" ${S.bag.fiber < CLOTH.fiber ? 'disabled' : ''}>Weave 1 cloth (${CLOTH.fiber} fiber)</button><button data-weave="5" ${S.bag.fiber < CLOTH.fiber * 5 ? 'disabled' : ''}>Weave 5</button></div>${rows}`,
  [...turnAction(), pickUpAction(), ['Close', closeModal, true]]);
}

function dyePots() {
  const S = me();
  const pieces = Object.keys(S.wardrobe).filter((k) => DYEABLE.includes(CLOTHES[k]?.slot));
  let html = '<h2>Dye pots</h2>';
  if (!D.dyeing) {
    html += pieces.length ? `<p class="role">Pick a shirt, a jacket, trousers or an accessory to dye, or a shirt, jacket or trousers to pattern.</p>${pieces.map((k) => `<div class="shoprow"><div class="furnrow">${chip(pieceColor(k))}<div><b>${CLOTHES[k].name}</b>${piecePattern(k) ? `<span>${PATTERNS[piecePattern(k)].name}</span>` : ''}</div></div><div class="btns"><button data-dye-piece="${k}">${PATTERNABLE.includes(CLOTHES[k].slot) ? 'Dye or pattern' : 'Dye'}</button></div></div>`).join('')}`
      : '<p class="role">You have nothing to dye yet: shirts, jackets, trousers and accessories take dye. Sew some first.</p>';
  } else {
    const items = Object.keys(S.bag).filter((k) => S.bag[k] > 0 && dyeOf(k));
    if (PATTERNABLE.includes(CLOTHES[D.dyeing].slot)) {   // 180e2: a pattern, for a cloth
      const cur = piecePattern(D.dyeing), cloth = S.bag.cloth || 0;
      html += `<p class="role">Pattern (${PATTERN_COST.cloth} cloth; you have ${cloth}). It shows a shade darker, or lighter on a dark cloth.</p><div class="btns">${[['', 'Plain'], ...Object.entries(PATTERNS).map(([k, p]) => [k, p.name])].map(([k, n]) => `<button data-pattern="${k}" aria-pressed="${cur === k}" ${cur === k || (k && cloth < PATTERN_COST.cloth) ? 'disabled' : ''}>${n}</button>`).join('')}</div>`;
    }
    html += `<p class="role">Dye the ${CLOTHES[D.dyeing].name.toLowerCase()} with one of these (it is used up):</p>`;
    html += items.length ? items.map((k) => `<div class="shoprow"><div class="furnrow">${chip(dyeOf(k))}<div><b>${ITEMS[k].name} x ${S.bag[k]}</b></div></div><div class="btns"><button data-dye-item="${k}">Use</button></div></div>`).join('')
      : '<p class="role">Crops, fruit and fish give colour. You have none with you.</p>';
  }
  openModal(html, [...turnAction(), pickUpAction(), ['Close', () => { D.dyeing = null; closeModal(); }, true]]);
}

function mannequin() {
  openModal('<h2>Mannequin</h2><p>It can wear a copy of what you have on.</p><div class="btns"><button data-dress>Dress it like me</button></div>', [...turnAction(), pickUpAction(), ['Close', closeModal, true]]);
}

on('ui:tailor', (p) => { D.at = p; sewing(); });
on('ui:dye', (p) => { D.at = p; D.dyeing = null; dyePots(); });
on('ui:mannequin', (p) => { D.at = p; mannequin(); });

// The wardrobe section of the bag (ui/inventory.js asks for it).
// v405 (roadmap 125a): the wardrobe in pictures: for each slot, your farmer wearing each piece you own (and without
// one), the worn one marked; picking one wears it (the same data-outfit as before).
export function wardrobeGrid() {
  const S = me();
  return `<div class="cols">${Object.entries(SLOTS).map(([slot, label]) => {
    const own = Object.keys(S.wardrobe).filter((k) => CLOTHES[k]?.slot === slot), cur = S.outfit[slot] || null;
    if (!own.length) return `<section><h4 class="wslot">${label}</h4><p class="role">None yet.</p></section>`;
    const none = slot === 'hat' ? 'No hat' : slot === 'shoes' ? 'Barefoot' : slot === 'accessory' || (slot === 'jacket' && !lookOwner()?.look?.jacket) ? 'None' : 'Your own';
    const cells = [[null, none], ...own.map((k) => [k, CLOTHES[k].name])].map(([k, name]) => pictureCell({ icon: clothesIcon(slot, k), label: `${name}${cur === k ? ' (worn)' : ''}`, attrs: `data-outfit="${slot}:${k || ''}" aria-pressed="${cur === k}"`, cls: cur === k ? 'sel' : '', tall: true }));
    return `<section><h4 class="wslot">${label}</h4>${pictureGrid(cells)}</section>`;
  }).join('')}</div>` + adornments() + outfitsPanel();
}

// 180f: saved outfits, at the foot of the wardrobe and at a placed wardrobe: wear, save over, rename, forget; and the
// outfit for each season's first morning.
export function outfitsPanel() {
  const S = me(), list = S.outfits || [];
  const rows = Array.from({ length: OUTFIT_SLOTS }, (_, i) => {
    const o = list[i];
    if (!o) return `<div class="shoprow"><div class="furnrow"><div><b>Empty</b><span>Save what you have on now.</span></div></div><div class="btns"><button data-outfit-save="${i}">Save here</button></div></div>`;
    return `<div class="shoprow"><div class="furnrow"><img class="pic" src="${outfitIcon(o)}" alt="" draggable="false"><div><input data-outfit-name="${i}" maxlength="${OUTFIT_NAME_MAX}" value="${o.name.replace(/"/g, '&quot;')}" aria-label="Outfit ${i + 1} name"></div></div>
      <div class="btns"><button data-outfit-wear="${i}">Wear</button><button data-outfit-save="${i}">Save over</button><button data-outfit-forget="${i}">Forget</button></div></div>`;
  }).join('');
  const saved = list.map((o, i) => [i, o]).filter(([, o]) => o);
  const seasons = SEASONS.map((s) => `<label>${s} <select data-season-outfit="${s}"><option value="">As I am</option>${saved.map(([i, o]) => `<option value="${i}" ${S.seasonOutfits?.[s] === i ? 'selected' : ''}>${o.name.replace(/</g, '&lt;')}</option>`).join('')}</select></label>`).join(' ');
  return `<h4 class="wslot">Outfits</h4><p class="role">Save what you have on, then put it all on again in one go.</p><div class="cols">${rows}</div>
    <h4 class="wslot">Each season</h4><p class="role">Put on an outfit at the first morning of a season.</p><div class="fields">${seasons}</div>`;
}

function outfitsModal() {
  openModal(`<h2>Wardrobe</h2>${outfitsPanel()}`, [...turnAction(), pickUpAction(), ['Close', closeModal, true]]);
}
on('ui:outfits', (p) => { D.at = p; outfitsModal(); });
const refresh = () => (D.at && $('#mbody h2')?.textContent === 'Wardrobe' ? outfitsModal() : emit('ui:inventory'));
$('#mbody').addEventListener('change', (e) => {
  const n = e.target.closest('[data-outfit-name]'), so = e.target.closest('[data-season-outfit]');
  if (n) renameOutfit(+n.dataset.outfitName, n.value);
  else if (so) setSeasonOutfit(so.dataset.seasonOutfit, so.value === '' ? null : +so.value);
});

// 180e3: glasses and jewellery, part of your look: put on or taken off here at will.
function adornments() {
  const L = lookOwner()?.look || {}, g = L.glasses === true ? 'round' : L.glasses || '';
  const row = (field, label, opts, cur) => `<div class="pick"><span>${label}</span>${[['', 'None'], ...opts].map(([k, n]) => `<button data-adorn="${field}:${k}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
  return `<h4 class="wslot">Glasses and jewellery</h4>${row('glasses', 'Glasses', Object.entries(GLASSES).map(([k, [n]]) => [k, n]), g)}
    ${row('earrings', 'Earrings', Object.entries(EARRINGS), L.earrings || '')}${row('necklace', 'Necklace', Object.entries(NECKLACES), L.necklace || '')}
    <div class="pick"><span>Colour</span>${LOOKS.jewelColour.map((v, i) => `<button class="swatch" data-adorn="jewelColour:${v}" style="background:${v}" aria-label="Jewellery colour ${i + 1}" aria-pressed="${(L.jewelColour || LOOKS.jewelColour[0]) === v}"></button>`).join('')}</div>`;
}

$('#mbody').addEventListener('click', (e) => {
  const ad = e.target.closest('[data-adorn]'), pt = e.target.closest('[data-pattern]'), wv = e.target.closest('[data-weave]'), sw = e.target.closest('[data-sew]'), dp = e.target.closest('[data-dye-piece]'), di = e.target.closest('[data-dye-item]'), dr = e.target.closest('[data-dress]'), wr = e.target.closest('[data-outfit]');
  const ow = e.target.closest('[data-outfit-wear]'), os = e.target.closest('[data-outfit-save]'), of = e.target.closest('[data-outfit-forget]');
  if (ow) { wearOutfit(+ow.dataset.outfitWear); refresh(); }   // 180f
  else if (os) { saveOutfit(+os.dataset.outfitSave); refresh(); }
  else if (of) { forgetOutfit(+of.dataset.outfitForget); refresh(); }
  else if (ad) { const [f, v] = ad.dataset.adorn.split(':'); adorn(f, v); emit('ui:inventory'); }
  else if (pt && !pt.disabled && D.dyeing) { patternPiece(D.dyeing, pt.dataset.pattern); dyePots(); }
  else if (wv && !wv.disabled) { weaveCloth(+wv.dataset.weave); sewing(); }
  else if (sw && !sw.disabled) { tailor(sw.dataset.sew); sewing(); }
  else if (dp) { D.dyeing = dp.dataset.dyePiece; dyePots(); }
  else if (di) { dye(D.dyeing, di.dataset.dyeItem); D.dyeing = null; dyePots(); }
  else if (dr) { dressMannequin(D.at.x, D.at.y); closeModal(); }
  else if (wr) { const [slot, k] = wr.dataset.outfit.split(':'); wear(slot, k || null); emit('ui:inventory'); }
});

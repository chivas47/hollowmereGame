// v399 (roadmap 128c): the equipment screen, inside the bag's Gear tab: Diablo IV's shape in Hollowmere's look. The
// farmer stands between two columns of slots (armor on the left, jewellery and the trinket on the right), the two
// hands beneath; your numbers under them; the piece you pick shown as a card (its rarity's colour, base stats,
// affixes, what it does, and how it compares with what you wear); the gear bag as a grid. Picking is a click, a tap
// or a press of Use on a focused button; Equip and Take off are buttons on the card. ui/inventory.js wires the clicks.
import { esc } from './dom.js';
import { GEAR_SLOTS, SLOT_NAMES, SLOT_KIND, GEAR_BAG } from '../data/gear.js';
import { wornIn, carried, piece, isWorn, describePiece, compareWith, critChance, critPower } from '../systems/gear.js';
import { damageOf } from '../systems/monsters.js';
import { armor } from '../systems/health.js';
import { value } from '../systems/status/index.js';
import { speedMult } from '../systems/buffs.js';
import { slotOutline, pieceIconURL, portraitURL } from '../render/gearArt.js';

let sel = 'slot:mainHand';   // what the card shows: slot:<slot> or piece:<uid>
export const pickGear = (key) => { sel = key; };
export const pickSlotOf = (slot) => { if (slot) sel = `slot:${slot}`; };

const LEFT = ['helmet', 'chest', 'gloves', 'boots'], RIGHT = ['amulet', 'ring1', 'ring2', 'trinket'], HANDS = ['mainHand', 'offHand'];
function slotButton(slot) {
  const u = wornIn(slot), p = piece(u), d = u ? describePiece(u) : null, on = sel === `slot:${slot}`;
  const img = u ? pieceIconURL(u) : slotOutline(SLOT_KIND[slot]);
  return `<button class="gslot ${p ? `r-${p.rarity}` : 'empty'}${on ? ' sel' : ''}" data-gpick="slot:${slot}" aria-label="${SLOT_NAMES[slot]}: ${d ? esc(d.name) : 'empty'}" title="${SLOT_NAMES[slot]}${d ? `: ${esc(d.name)}` : ''}" aria-pressed="${on}"><img src="${img}" alt=""></button>`;   // the outline says which slot; its name on hover
}
const pct = (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;
function stats() {
  const rows = [
    ['Damage', `${Math.round(damageOf() * 10) / 10}`],
    ['Critical hits', `${Math.round(critChance() * 100)}% for ×${Math.round(critPower() * 10) / 10}`],
    ['Armor', `${armor()} off each hit`],
    ['Speed', pct(speedMult() - 1)],
    ['Attack speed', pct(value('attackSpeed') - 1)],
  ];
  return `<dl class="gstats">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}
function card() {
  const [kind, id] = sel.split(':'), uid = kind === 'slot' ? wornIn(id) : id;
  if (!uid || !piece(uid)) {
    const slot = kind === 'slot' ? id : null;
    return `<div class="gcard empty"><b>${slot ? SLOT_NAMES[slot] : 'Gear'}</b><p class="role">${slot ? 'Nothing worn here yet. Pick a piece from the gear bag to wear it.' : 'Pick a slot or a piece.'}</p></div>`;
  }
  const d = describePiece(uid), cmp = compareWith(uid), worn = isWorn(uid);
  const slotNow = GEAR_SLOTS.find((s) => wornIn(s) === uid);
  const lines = d.lines.map((l) => `<li class="g${l.kind}">${esc(l.text)}</li>`).join('');
  const compare = cmp ? `<div class="gcompare"><span class="role">Against your ${esc(cmp.against.toLowerCase())}:</span>${cmp.changes.length ? cmp.changes.map((c) => `<span class="${c.better ? 'up' : 'down'}">${c.delta > 0 ? '+' : ''}${c.delta} ${c.label}</span>`).join('') : '<span class="role">no change in numbers</span>'}</div>` : '';
  const act = worn
    ? (slotNow === 'mainHand' ? '<span class="role">In your main hand (slot 5)</span>' : `<button data-unequip="${slotNow}">Take off</button>`)
    : `<button class="primary" data-equip="${esc(uid)}">${d.slot === 'mainHand' ? 'Wield' : 'Wear'}</button>`;
  return `<div class="gcard r-${d.rarity}"><b class="gcardname">${esc(d.name)}</b><span class="gtype">${d.rarityName} ${esc(d.type.toLowerCase())}</span>
    <ul class="glines">${lines}</ul>${compare}<div class="btns">${act}</div></div>`;
}
function bag() {
  const list = carried(), cells = list.map((u) => {
    const p = piece(u), d = describePiece(u), on = sel === `piece:${u}`;
    return `<button class="gcell r-${p.rarity}${on ? ' sel' : ''}" data-gpick="piece:${esc(u)}" aria-label="${esc(d.name)}" title="${esc(d.name)}" aria-pressed="${on}"><img src="${pieceIconURL(u)}" alt=""></button>`;
  });
  for (let i = list.length; i < GEAR_BAG; i++) cells.push('<span class="gcell none" aria-hidden="true"></span>');
  return `<h3>Gear bag <span class="role">${list.length} of ${GEAR_BAG}</span></h3><div class="gbag">${cells.join('')}</div>`;
}

export function equipmentHTML() {
  return `<div class="armory">
    <div class="gdoll">
      <div class="gcol">${LEFT.map(slotButton).join('')}</div>
      <div class="gmid"><img class="gportrait" src="${portraitURL()}" alt="Your farmer"><div class="ghands">${HANDS.map(slotButton).join('')}</div></div>
      <div class="gcol">${RIGHT.map(slotButton).join('')}</div>
    </div>
    <div class="gside">${card()}${stats()}</div>
    <div class="gbagwrap">${bag()}</div>
  </div>`;
}

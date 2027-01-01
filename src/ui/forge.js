// The forge dialog (v39): forge gems into a weapon, enchant a weapon or a tool.
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { WEAPONS } from '../data/weapons.js';
import { UPGRADES } from '../data/upgrades.js';
import { FORGE_GEMS, FORGE_MAX, ENCHANT_COST, WEAPON_ENCHANTS, TOOL_ENCHANTS, ENCHANT_TOOLS } from '../data/forge.js';
import { gemsOn, gemCount, weaponLabel, weaponPieces, mainUid } from '../systems/gear.js';
import { forgeGem, enchantWeapon, enchantTool, toolEnchantsLeft, gemCost, canPay } from '../systems/forge.js';
import { openModal, closeModal } from './modal.js';
import { shopRow, itemIcon } from './picture.js';
import { $, own } from './dom.js';
import { countedAll } from '../data/items.js';   // 420

// the weapon being worked on
const D = own(() => ({ sel: null }));   // 444
const costText = (c) => countedAll(c);

function forge() {
  const S = me();
  if (!weaponPieces().includes(D.sel)) D.sel = mainUid();
  const gems = gemsOn(D.sel), n = gemCount(D.sel);
  const picker = weaponPieces().map((k) => `<button data-fw="${k}" aria-pressed="${k === D.sel}">${weaponLabel(k)}</button>`).join('');
  const has = Object.entries(gems).map(([k, c]) => `${c} ${FORGE_GEMS[k].name}`).join(', ') || 'no gems';
  const gemRows = Object.entries(FORGE_GEMS).map(([k, g]) => shopRow({ icon: itemIcon(k), title: g.name, detail: `${g.desc}. You have ${S.bag[k] || 0}.`,   // 125b
    btns: `<button data-fg="${k}" ${n < FORGE_MAX && canPay(gemCost(D.sel, k)) ? '' : 'disabled'}>Forge</button>` })).join('');
  const we = S.weaponEnch[D.sel];
  const toolRows = ENCHANT_TOOLS.map((t) => { const e = S.toolEnch[t]; return `<div class="shoprow"><div><b>${UPGRADES[t]?.name || 'Pickaxe'}</b><span>${e ? `${TOOL_ENCHANTS[e].name}: ${TOOL_ENCHANTS[e].desc}` : 'No enchantment.'}</span></div>
    <div class="btns"><button data-ft="${t}" ${toolEnchantsLeft(t).length && canPay(ENCHANT_COST) ? '' : 'disabled'}>${toolEnchantsLeft(t).length ? 'Enchant' : 'Nothing else fits'}</button></div></div>`; }).join('');
  openModal(`<h2>The forge</h2><p class="role">Heat rises from the vent below. Cinder shards: <b>${S.bag.cinder || 0}</b>. Starstones: <b>${S.bag.starstone || 0}</b>.</p>
    <h3>Weapon</h3><div class="btns">${picker}</div>
    <p>${weaponLabel(D.sel)}: ${has} (${n} of ${FORGE_MAX}). ${we ? `Enchanted: <b>${WEAPON_ENCHANTS[we].name}</b>, ${WEAPON_ENCHANTS[we].desc.toLowerCase()}` : 'Not enchanted.'}</p>
    <h3>Forge a gem <span class="role">the gem and ${n < FORGE_MAX ? gemCost(D.sel, 'heartstone').cinder : '-'} cinder shards</span></h3>${gemRows}
    <div class="shoprow"><div><b>Enchant the ${weaponLabel(D.sel).toLowerCase()}</b><span>A random enchantment, replacing the old one. ${costText(ENCHANT_COST)}.</span></div>
    <div class="btns"><button data-fe="1" ${canPay(ENCHANT_COST) ? '' : 'disabled'}>Enchant</button></div></div>
    <h3>Tools <span class="role">${costText(ENCHANT_COST)} each</span></h3>${toolRows}`,
  [['Leave', closeModal, true]]);
}

on('ui:forge', () => { D.sel = mainUid(); forge(); });

$('#mbody').addEventListener('click', (e) => {
  const w = e.target.closest('[data-fw]'); if (w) { D.sel = w.dataset.fw; forge(); return; }
  const g = e.target.closest('[data-fg]'); if (g && !g.disabled) { if (forgeGem(D.sel, g.dataset.fg)) forge(); return; }
  const en = e.target.closest('[data-fe]'); if (en && !en.disabled) { if (enchantWeapon(D.sel)) forge(); return; }
  const t = e.target.closest('[data-ft]'); if (t && !t.disabled) { if (enchantTool(t.dataset.ft)) forge(); }
});

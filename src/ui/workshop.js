// Dialogs for the town's smithy and carpentry (v46: Bram's workbench split in two) and the chicken coop.
import { G, me } from '../core/game.js';
import { on, notify, emit } from '../core/events.js';
import { UPGRADES, COOP, BARN, GREENHOUSE, STABLE, COAL_COST, MATERIAL_COST, tier } from '../data/upgrades.js';
import { orderStable } from '../systems/stable.js';
import { SITES, startSiting } from '../systems/sites.js';
import { RENOVATIONS } from '../data/furniture.js';
import { buyRenovation } from '../systems/house.js';
import { ITEMS } from '../data/items.js';
import { nextTier, buyUpgrade, orderCoop, affordable, buyCoal, buyMaterial } from '../systems/upgrades.js';
import { collectEggs, buyFeed } from '../systems/coop.js';
import { HOMES, nextLevel, orderLevel, buyLivestock, noRoom, kindOf, hearts, room, level, temperOf } from '../systems/livestock.js';
import { TEMPERAMENTS } from '../data/temperament.js';   // 146: each animal's temperament on its row
import { orderBarn } from '../systems/barn.js';
import { orderGreenhouse } from '../systems/greenhouse.js';
import { GEODES, crackGeode } from '../systems/treasure.js';
import { CRACK_COST } from '../data/guild.js';
import { SHOPS } from '../data/town.js';
import { openModal, closeModal } from './modal.js';
import { shopRow, itemIcon, pictureRow, chip, animalIcon, goodsGrid } from './picture.js';
import { $, esc } from './dom.js';
import { PressKey } from '../core/controls.js';
import { fmtGold, an } from '../core/format.js';
import { counted } from '../data/names.js';   // 420

const needsText = (needs) => Object.entries(needs || {})
  .map(([k, n]) => `${counted(k, n)} (you have ${G.S.bag[k]})`).join(', ');

const offer = (title, detail, attr, cost, needs) => `
  <div class="shoprow"><div><b>${title}</b><span>${detail}${needs ? `<br>Needs ${needsText(needs)}` : ''}</span></div>
  <div class="btns">${attr ? `<button ${attr} ${affordable(cost, needs) ? '' : 'disabled'}>Buy</button>` : ''}</div></div>`;

let cracked = '';   // what the last geode held, shown once
let shop = 'smithy';   // the dialog open: 'smithy' (tools, geodes, coal) or 'carpenter' (house, buildings, materials)
function workbench(kind = shop) {
  const S = me();
  shop = kind;
  const finished = [], done = (name) => { finished.push(name); return ''; };   // 236: what is finished is one line at the end, not a row each before what you can buy
  const rows = Object.keys(UPGRADES).filter((k) => (k === 'house') === (kind === 'carpenter')).map((k) => {
    const next = nextTier(k);
    return next
      ? offer(next.label, `${next.desc} ${fmtGold(next.cost)}`, `data-upgrade="${k}"`, next.cost, next.needs)
      : done(tier(S, k).label);
  }).join('');
  const coop = S.built.coop === true ? ''   // its upgrade row, or its last level below, speaks for it
    : S.built.coop === 'pending' ? offer('Chicken coop', 'Bram builds it tonight')
      : offer('Chicken coop', `${COOP.desc} ${fmtGold(COOP.cost)}`, 'data-upgrade="coop"', COOP.cost, COOP.needs);
  const barn = S.built.barn === true ? ''
    : S.built.barn === 'pending' ? offer('Barn', 'Bram builds it tonight')
      : offer('Barn', `${BARN.desc} ${fmtGold(BARN.cost)}`, 'data-upgrade="barn"', BARN.cost, BARN.needs);
  const gh = S.built.greenhouse === true ? done('Greenhouse')
    : S.built.greenhouse === 'pending' ? offer('Greenhouse', 'Bram builds it tonight')
      : offer('Greenhouse', `${GREENHOUSE.desc} ${fmtGold(GREENHOUSE.cost)}`, 'data-upgrade="greenhouse"', GREENHOUSE.cost, GREENHOUSE.needs);
  const st = S.built.stable === true ? done('Stable')
    : S.built.stable === 'pending' ? offer('Stable', 'Bram builds it tonight')
      : offer('Stable', `${STABLE.desc} ${fmtGold(STABLE.cost)}`, 'data-upgrade="stable"', STABLE.cost, STABLE.needs);
  // v28: big and deluxe coop and barn, once the building stands.
  const ups = Object.entries(HOMES).map(([home, H]) => {
    if (S.built[H.place] !== true) return '';
    const next = nextLevel(home);
    if (S.levelUp[home]) return offer(next.label, 'Bram builds it tonight');
    if (!next) return done(H.def.levels[level(home)].label);
    return offer(next.label, `${next.desc} ${fmtGold(next.cost)}`, `data-level="${home}"`, next.cost, next.needs);
  }).join('');
  // v30: buildings you place yourself, and moving any building that stands.
  const placedRows = Object.entries(SITES).filter(([, s]) => s.placed).map(([k, s]) => {
    const st = S.built[k];
    if (st === 'pending') return offer(s.name, 'Bram builds it tonight');
    if (st === true) return done(s.name);
    return `<div class="shoprow"><div><b>${s.name}</b><span>${s.def.desc} ${fmtGold(s.def.cost)}. You choose the spot (${s.def.footprint.w} by ${s.def.footprint.h} tiles).${Object.keys(s.def.needs).length ? `<br>Needs ${needsText(s.def.needs)}` : ''}</span></div><div class="btns"><button data-site="new:${k}" ${affordable(s.def.cost, s.def.needs) ? '' : 'disabled'}>Choose a spot</button></div></div>`;
  }).join('');
  const movable = Object.entries(SITES).filter(([k]) => S.built[k] === true);
  const moveRow = movable.length ? `<div class="shoprow"><div><b>Move a building</b><span>Free. Choose the new spot on the farm; animals and the horse come along.</span></div><div class="btns">${movable.map(([k, s]) => `<button data-site="move:${k}">${s.name}</button>`).join('')}</div></div>` : '';
  const renos = Object.entries(RENOVATIONS).map(([k, r]) => (S.house.renos.includes(k) ? done(r.name)
    : offer(r.name, `${r.desc} ${fmtGold(r.cost)}`, `data-reno="${k}"`, r.cost))).join('');
  const mats = Object.entries(MATERIAL_COST).map(([k, c]) => shopRow({ icon: itemIcon(k), title: ITEMS[k].name, detail: `Each. You have ${S.bag[k] || 0}.`, price: c,   // 125b
    btns: [10, 50].map((n) => `<button data-mat="${k}:${n}" ${S.gold < c * n ? 'disabled' : ''}>Buy ${n}</button>`).join('') })).join('');
  // v37: Bram cracks geodes open.
  const held = GEODES.filter((k) => S.bag[k] > 0);
  const geodes = `<h3>Geodes</h3>${held.length ? held.map((k) => shopRow({ icon: itemIcon(k), title: ITEMS[k].name, detail: `You have ${S.bag[k]}. ${SHOPS.smithy.keeper} cracks one.`, price: CRACK_COST, btns: `<button data-crack="${k}" ${S.gold < CRACK_COST ? 'disabled' : ''}>Crack one</button>` })).join('') : `<p class="role">Bring geodes from the Hollow and ${SHOPS.smithy.keeper} cracks them open for ${fmtGold(CRACK_COST)} each.</p>`}${cracked ? `<p>Inside: <b>${cracked}</b>.</p>` : ''}`;
  cracked = '';
  const coal = `<h3>Coal</h3>${shopRow({ icon: itemIcon('coal'), title: 'Coal', detail: `Each. You have ${S.bag.coal || 0}. The furnace needs 1 per bar.`, price: COAL_COST, btns: `<button data-coal="1" ${S.gold < COAL_COST ? 'disabled' : ''}>Buy 1</button><button data-coal="5" ${S.gold < COAL_COST * 5 ? 'disabled' : ''}>Buy 5</button>` })}`;
  const s = SHOPS[kind];
  // v403 (roadmap 128e): the way to Corvin's bench: reforge affixes, sell gear
  const bench = `<h3>Your gear</h3><div class="shoprow"><div><b>${SHOPS.smithy.keeper}'s bench</b><span>Reforge a piece's affixes for cinder shards and gold, or sell gear you do not wear.</span></div><div class="btns"><button data-bench>Open the bench</button></div></div>`;
  const body = kind === 'smithy'
    ? `<p class="role">${s.keeper} wipes soot from his hands. "Bring the bars and I'll make your tools better." You have <b>${fmtGold(S.gold)}</b>. ${PressKey('craft')} anywhere to craft; a furnace smelts ore into the bars upgrades need.</p>${rows}${bench}${geodes}${coal}`
    : `<p class="role">Bram takes orders here and builds overnight. You have <b>${fmtGold(S.gold)}</b>.</p>${rows}${coop}${barn}${ups}${gh}${st}${placedRows}${moveRow}${renos ? `<h3>Farmhouse renovations</h3>${renos}` : ''}<h3>Materials</h3>${mats}`;
  openModal(`<h2>${s.name}</h2>${body}${finished.length ? `<h3>Finished</h3><p class="role">${finished.join(', ')}.</p>` : ''}`, [['Leave', closeModal, true]]);
}

// Shared by the coop and barn dialogs: the animals living there, with hearts, and what can be bought.
export function herdRows(home) {
  const S = me(), H = HOMES[home], list = H.list();
  const rows = list.length
    ? list.map((a) => { const k = kindOf(a), def = H.def.animals[k]; return pictureRow({ icon: animalIcon(k), title: esc(a.name), cls: 'animal-row beastrow',   // 125e: each animal's picture
      sub: `${def.name}, ${TEMPERAMENTS[temperOf(a)].name.toLowerCase()} <span class="hearts" aria-label="${hearts(a)} of 5 hearts">${'♥'.repeat(hearts(a))}${'♡'.repeat(5 - hearts(a))}</span>`,
      right: a.pet === S.day ? chip('Petted today', 'good') : chip('Wants a pet', 'warn') }); }).join('')
    : '<p class="role">No animals yet.</p>';
  const buy = Object.entries(H.def.animals).filter(([, d]) => !d.hatched).map(([k, d]) => {
    const why = noRoom(k);
    return `<button data-animal="${k}" ${why || S.gold < d.cost ? 'disabled' : ''} title="${why || ''}">Buy ${an(d.name.toLowerCase())} (${fmtGold(d.cost)})</button>`;
  }).join('');
  const locked = Object.values(H.def.animals).filter((d) => d.level > level(home) && !d.hatched).map((d) => `${d.name === 'Sheep' ? 'sheep' : `${d.name.toLowerCase()}s`} need ${an(H.def.levels[d.level].label.toLowerCase())}`);
  return `${rows}<p class="role" style="margin-top:8px">${list.length} of ${room(home)} places taken.${locked.length ? ` ${locked.join('; ')} (Bram's Carpentry).` : ''}</p><div class="btns">${buy}</div>`;
}

function coopDialog() {
  const S = me(), n = S.chickens.length;
  const nights = n ? Math.floor(S.feed / n) : 0;
  const waiting = Object.entries(S.coopGoods).filter(([, c]) => c).map(([k, c]) => `${c} ${ITEMS[k].name}`);
  let html = `<h2>${COOP.levels[level('coop')].label}</h2><p class="role">Each animal eats 1 feed a night, or grazes a tuft of grass in the yard outside winter and rain. Pet a fed animal on the day it is due and it gives its product the next morning; a loved animal gives better ones. You have <b>${fmtGold(S.gold)}</b>.</p>${herdRows('coop')}`;
  html += `<p style="margin-top:12px">Feed: <b>${S.feed}</b>${n ? ` (${nights} night${nights === 1 ? '' : 's'})` : ''}.</p>`;
  html += `<div class="btns"><button data-coop="feed1" ${S.gold < COOP.feedCost ? 'disabled' : ''}>Buy 1 feed (${fmtGold(COOP.feedCost)})</button><button data-coop="feed10" ${S.gold < COOP.feedCost * 10 ? 'disabled' : ''}>Buy 10 (${fmtGold(COOP.feedCost * 10)})</button></div>`;
  html += goodsGrid(S.coopGoods, 'Waiting', 'Nothing waiting.');
  if (waiting.length) html += '<div class="btns"><button data-coop="collect">Collect</button></div>';
  openModal(html, [['Leave', closeModal, true]]);
}

on('ui:smithy', () => workbench('smithy'));
on('ui:carpenter', () => workbench('carpenter'));
on('ui:coop', coopDialog);

$('#mbody').addEventListener('click', (e) => {
  if (e.target.closest('[data-bench]')) { emit('ui:reforge'); return; }   // v403
  const up = e.target.closest('[data-upgrade]');
  if (up && !up.disabled) {
    const k = up.dataset.upgrade, ok = k === 'coop' ? orderCoop() : k === 'barn' ? orderBarn() : k === 'greenhouse' ? orderGreenhouse() : k === 'stable' ? orderStable() : buyUpgrade(k);
    if (ok) workbench();
    return;
  }
  const ck = e.target.closest('[data-crack]');
  if (ck && !ck.disabled) { const got = crackGeode(ck.dataset.crack); if (got) { cracked = counted(got.item, got.n); workbench(); } return; }
  const cl = e.target.closest('[data-coal]');
  if (cl && !cl.disabled) { if (buyCoal(+cl.dataset.coal)) workbench(); return; }
  const si = e.target.closest('[data-site]');
  if (si && !si.disabled) { const [mode, k] = si.dataset.site.split(':'); closeModal(); startSiting(k, mode); return; }
  const lv = e.target.closest('[data-level]');
  if (lv && !lv.disabled) { if (orderLevel(lv.dataset.level)) workbench(); return; }
  const mt = e.target.closest('[data-mat]');
  if (mt && !mt.disabled) { const [k, n] = mt.dataset.mat.split(':'); if (buyMaterial(k, +n)) workbench(); return; }
  const rn = e.target.closest('[data-reno]');
  if (rn && !rn.disabled) { if (buyRenovation(rn.dataset.reno)) workbench(); return; }
  const an = e.target.closest('[data-animal]');
  if (an && !an.disabled && HOMES.coop.def.animals[an.dataset.animal]) {
    const name = buyLivestock(an.dataset.animal); if (name) notify(`${name} joined the flock.`);
    coopDialog(); return;
  }
  const cp = e.target.closest('[data-coop]');
  if (!cp || cp.disabled) return;
  if (cp.dataset.coop === 'feed1') buyFeed(1);
  if (cp.dataset.coop === 'feed10') buyFeed(10);
  if (cp.dataset.coop === 'collect') { const got = collectEggs(); if (got.length) notify(`Collected ${got.join(' and ')}.`); }
  coopDialog();
});

// Dialogs for crafting (C key) and for crafted objects placed on the farm or in the greenhouse.
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { ITEMS } from '../data/items.js';
import { RECIPES, RECIPE_KINDS, PLACEABLES, MACHINES, sprinklerTiles, POT_INDOORS } from '../data/crafting.js';
import { potDaysLeft, potHint } from '../systems/gardenpots.js';
import { craft, craftable, learnt, recipeList, recipeName } from '../systems/crafting.js';
import { SKILLS } from '../data/skills.js';
import { CROPS, seedsName } from '../data/crops.js';
import { placedAt, pickUp } from '../systems/placeables.js';
import { turnFurniture, canTurn } from '../systems/house.js';
import { seatAt, sit } from '../systems/seats.js';
import { accepted, loadMachine, collectMachine } from '../systems/artisan.js';
import { animalDef, homeOf } from '../systems/livestock.js';
import { openModal, closeModal, pageScroll } from './modal.js';
import { $, esc, pressedKey, refocusIn, own } from './dom.js';
import { keyHint } from '../core/controls.js';
import { fmtGold, an } from '../core/format.js';
import { recipeCard, need, itemIcon, seedIcon, kitIcon } from './picture.js';


// v101: Craft makes one batch; x5 and All (how many you can afford) appear once you can make more than one.
function craftButtons(k, rc) {
  if (!learnt(rc)) return `<button disabled title="Learnt at ${SKILLS[rc.skill[0]].name.toLowerCase()} level ${rc.skill[1]}">${SKILLS[rc.skill[0]].name} ${rc.skill[1]}</button>`;
  const n = craftable(k);
  let html = `<button data-craft="${k}" ${n ? '' : 'disabled'}>Craft</button>`;
  if (n >= 5) html += `<button data-craft="${k}" data-times="5">×5</button>`;
  if (n >= 2) html += `<button data-craft="${k}" data-times="${n}">All (${n * (rc.makes || 1)})</button>`;
  return html;
}

const V = own(() => ({ q: '', kind: 'all' }));   // 361: the search and the kind the menu shows, until it is closed
function recipeCards() {
  const S = me(), list = recipeList(V);
  if (!list.length) return `<p class="role">${V.kind === 'ready' && !V.q ? 'You do not have the materials for anything yet.' : 'Nothing matches.'}</p>`;
  return list.map((k) => [k, RECIPES[k]]).map(([k, rc]) => recipeCard({   // 125c: the result and its ingredients by picture
    icon: rc.seed ? seedIcon(k) : rc.item ? itemIcon(k) : kitIcon(rc.out || k),
    title: recipeName(k),
    detail: `${rc.desc}${rc.seed ? (S.seeds[k] ? ` Packets: ${S.seeds[k]}.` : '') : rc.item ? (S.bag[k] ? ` In your bag: ${S.bag[k]}.` : '') : S.kit[rc.out || k] ? ` In your kit: ${S.kit[rc.out || k]}.` : ''}`,
    needs: [...Object.entries(rc.needs).map(([i, n]) => need(itemIcon(i), ITEMS[i].name, n, S.bag[i] || 0)),
      ...Object.entries(rc.seeds || {}).map(([sd, n]) => need(seedIcon(sd), seedsName(sd), n, S.seeds[sd] || 0))],
    price: rc.cost || null, cls: learnt(rc) ? '' : 'locked', btns: craftButtons(k, rc) })).join('');
}
const KINDS = [['all', 'All'], ['ready', 'Can make now'], ...Object.entries(RECIPE_KINDS).map(([k, d]) => [k, d.name])];

// again: drawn over itself after a press, so the scroll and what was pressed stay where they were.
function craftMenu(again = false) {
  const S = me(), keys = again && pressedKey(), at = again ? pageScroll() : 0;
  const kinds = KINDS.map(([k, n]) => `<button data-craftkind="${k}" ${V.kind === k ? 'class="primary" aria-pressed="true"' : 'aria-pressed="false"'}>${n}</button>`).join('');
  openModal(`<h2>Crafting</h2><p class="role">Stone and ore from the Hollow, wood from the farm, plus Bram's fittings. You have <b>${fmtGold(S.gold)}</b>. Crafted things go to slot 7; face untilled farm grass or a greenhouse bed and press Use to place one.</p>
    <div class="bagbar"><input id="craftSearch" type="search" placeholder="Search recipes or materials" aria-label="Search recipes or materials" value="${esc(V.q)}"></div>
    <div class="btns bagcats">${kinds}</div><div class="cols" id="craftList">${recipeCards()}</div>`,
    [['Close', closeModal, true]], { size: 'frame' });
  if (again) { refocusIn(keys, ['[data-craftkind].primary']); pageScroll(at); }
}

// tile of the placed object whose dialog is open
const D = own(() => ({ at: null }));   // 444

function placedDialog() {
  const p = placedAt(D.at.x, D.at.y);
  if (!p) { closeModal(); return; }
  const def = PLACEABLES[p.kind];
  let html = `<h2>${def.name}</h2>`;
  if (def.kind === 'sprinkler') {
    html += `<p>Waters the ${sprinklerTiles(def, 0, 0).length} tiles around it every morning. Tilled soil only.</p>`;
  } else if (def.kind === 'furniture') {
    html += `<p>Part of the house now.${canTurn(D.at.x, D.at.y) ? ` Turn it to face another way${keyHint('turn')}.` : ''}</p>`;
  } else if (p.kind === 'silo') {
    html += `<p>Cutting grass gives hay half the time while a silo stands on the farm. Hay in the loft: <b>${G.S.hay}</b>.</p>`;
  } else if (def.kind === 'decor') {
    html += `<p>${def.blurb || 'It looks nice here.'}</p>`;   // v218: each decoration says its own
  } else if (def.kind === 'planter') {   // v217: a garden pot (systems/gardenpots.js)
    const c = p.crop, left = potDaysLeft(p), inside = POT_INDOORS.has(me().map);
    if (!c) html += `<p>Empty. ${potHint()} ${inside ? 'Indoors it grows in any season.' : 'Outdoors it keeps to the season and rain waters it.'}</p>`;
    else if (c.dead) html += '<p>The crop withered when the season turned. Face the pot to clear it.</p>';
    else html += `<p>${CROPS[c.type].name}: ${left ? `ripe in ${left} day${left === 1 ? '' : 's'}` : 'ripe, face the pot to pick it'}. ${p.w ? 'Watered today.' : 'Needs water today.'}${p.fert ? ` ${PLACEABLES[p.fert].name} in the soil.` : ''}</p>`;
    if (c && !c.dead) html += '<p>Pick it up once the pot is empty.</p>';
  } else {
    const m = MACHINES[p.kind];
    if (m.auto && !p.item) html += `<p>Makes ${ITEMS[m.auto.item].name.toLowerCase()} every ${m.auto.every} nights${m.auto.winter === false ? ', outside winter' : ''}${m.auto.flower ? `; a ripe flower within ${m.auto.flower} tiles makes it that flower's honey` : ''}. Next in ${p.timer ?? m.auto.every} night${(p.timer ?? m.auto.every) === 1 ? '' : 's'}.</p>`;
    else if (p.kind === 'lightningrod' && !p.item) html += '<p>Waits for a storm. When lightning strikes the farm it hits the rod first and leaves a storm cell (500g) to collect.</p>';
    else if (m.hatch && p.item && p.nights > 0) html += `<p>Keeping ${ITEMS[p.item].name.toLowerCase()} warm. It hatches in ${p.nights} night${p.nights === 1 ? '' : 's'}.</p>`;
    else if (m.hatch && p.item) html += `<p class="gift">The ${ITEMS[p.item].name.toLowerCase()} is hatching: ${an(m.hatch[p.item] === 'slime' ? 'slime' : animalDef(m.hatch[p.item]).name.toLowerCase())}!</p><div class="btns"><button data-collect>Move it in</button></div>`;
    else if (p.item?.startsWith('seed:')) html += `<p class="gift">${p.n || 1} ${CROPS[p.item.slice(5)].name.toLowerCase()} seed${(p.n || 1) === 1 ? '' : 's'}${p.mixed ? ` and ${p.mixed} mixed seeds` : ''} ready.</p><div class="btns"><button data-collect>Collect</button></div>`;   // v216
    else if (p.item && p.nights > 0) html += `<p>Working on ${ITEMS[p.item].name}. Ready in ${p.nights} night${p.nights === 1 ? '' : 's'}.</p>`;
    else if (p.item) html += `<p class="gift">${ITEMS[p.item].name} is ready (sells for ${fmtGold(ITEMS[p.item].sell)}).</p><div class="btns"><button data-collect>Collect</button></div>`;
    else {
      const items = accepted(D.at.x, D.at.y);
      html += `<p>Takes ${m.hint}. ${typeof m.nights === 'function' ? 'Ready in a few nights.' : m.nights ? `Ready in ${m.nights} night${m.nights === 1 ? '' : 's'}.` : 'Ready at once.'}</p>`;
      html += items.length
        ? items.map((k) => `<div class="shoprow"><div><b>${ITEMS[k].name} × ${G.S.bag[k]}</b><span>${m.hatch ? (m.hatch[k] === 'slime' ? 'Hatches a slime for the slime pen' : `Hatches ${an(animalDef(m.hatch[k]).name.toLowerCase())} for the ${homeOf(m.hatch[k])}`) : m.seeds ? `Becomes 1 to 3 ${CROPS[k].name.toLowerCase()} seeds (${fmtGold(CROPS[k].seed)} each at the stall)` : `Becomes ${ITEMS[m.product(k)].name}, ${fmtGold(ITEMS[m.product(k)].sell)}`}</span></div><div class="btns"><button data-load="${k}">Put in</button></div></div>`).join('')
        : `<p class="role">You have nothing it takes.</p>`;
    }
  }
  if (!p.item) html += '<p class="role" style="margin-top:12px">Picking it up puts it back in your kit.</p>';
  const actions = [];
  if (seatAt(me().map, D.at.x, D.at.y)) { const { x, y } = D.at; actions.push(['Sit', () => { closeModal(); sit(x, y); }]); }   // v305 (systems/seats.js)
  if (canTurn(D.at.x, D.at.y)) actions.push(['Turn', () => { turnFurniture(D.at.x, D.at.y); }]);
  if (!p.item && !(p.crop && !p.crop.dead)) actions.push(['Pick up', () => { if (pickUp(D.at.x, D.at.y)) closeModal(); }]);
  actions.push(['Close', closeModal, true]);
  openModal(html, actions);
}

on('ui:craft', () => { Object.assign(V, { q: '', kind: 'all' }); craftMenu(); });
on('ui:placed', ({ x, y }) => { D.at = { x, y }; placedDialog(); });

$('#mbody').addEventListener('click', (e) => {
  const c = e.target.closest('[data-craft]');
  if (c && !c.disabled) { if (craft(c.dataset.craft, +c.dataset.times || 1)) craftMenu(true); return; }
  const kind = e.target.closest('[data-craftkind]');
  if (kind) { V.kind = kind.dataset.craftkind; craftMenu(true); return; }
  const l = e.target.closest('[data-load]');
  if (l && D.at) { if (loadMachine(D.at.x, D.at.y, l.dataset.load)) placedDialog(); return; }
  if (e.target.closest('[data-collect]') && D.at) { if (collectMachine(D.at.x, D.at.y)) placedDialog(); }
});
// Typing re-draws only the recipes, so the box keeps its focus.
$('#mbody').addEventListener('input', (e) => { if (e.target.id === 'craftSearch') { V.q = e.target.value; $('#craftList').innerHTML = recipeCards(); } });

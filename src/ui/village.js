// Dialogs for the quest board and festivals in the village.
import { G, me } from '../core/game.js';
import { on, emit, notify } from '../core/events.js';
import { ITEMS, amount } from '../data/items.js';
import { NPCS } from '../data/npcs.js';
import { heartStr } from '../systems/npcs.js';
import { QUEST_NOTES } from '../data/quests.js';
import { canDeliver, deliver } from '../systems/quests.js';
import { PROJECTS } from '../data/projects.js';
import { funded, fundProject } from '../systems/projects.js';
import { affordable } from '../systems/upgrades.js';
import { nextFestival, contestItems, enterContest, buyStall, stallOwned, entry, festivalToday, hoursText, ACCEPT_TEXT, startHunt, potItems, addToPot, enterMaze, secretFriend, giveExchange, danceAsk, askDance, grangeItems, grangeKind, judgeGrange, bestTier, giftDue } from '../systems/festivals.js';
import { lookingForward, dateOf, inDays } from '../systems/wedding.js';   // 461
import { CLOTHES } from '../data/clothing.js';
import { markLabel, ORDERS } from '../data/orders.js';
import { SHOW, TEMPERAMENTS } from '../data/temperament.js';   // 146
import { showEntry, showable, showOpen, enterShow } from '../systems/show.js';
import { temperOf, hearts as livestockHearts, kindOf } from '../systems/livestock.js';
import { ordersOpen, orderLeft, orderItems, takeOrder, handIn } from '../systems/orders.js';
import { openModal, closeModal } from './modal.js';
import { shopRow, recipeCard, needsOf, offerIcon, faceIcon, itemIcon, animalIcon, pictureCell, pictureGrid, chip } from './picture.js';
import { unitValue } from '../systems/quality.js';
import { QUALITY } from '../data/quality.js';
import { $, own } from './dom.js';
import { fmtGold, an } from '../core/format.js';

const npcName = (id) => NPCS.find((d) => d.id === id).name;
// 458: an item of yours in a list, at its best quality: its picture, its name and a button at its right.
const bestName = (k) => `${bestTier(k) ? `${QUALITY[bestTier(k)].name} ` : ''}${ITEMS[k].name}`;
const worth = (k) => unitValue(k, bestTier(k));
const byWorth = (a, b) => worth(b) - worth(a);
const thing = (k, detail, btns) => shopRow({ icon: itemIcon(k), title: bestName(k), detail, btns });
// v59: the grange fair's display while you arrange it
const D = own(() => ({ display: [] }));   // 444

function board() {
  const S = me();
  const notes = S.quests.length ? S.quests.map((q) => {
    const left = q.due - S.day;
    const text = (QUEST_NOTES[q.npc] || `${npcName(q.npc)}: Could someone bring {n} {item}?`).replace('{n} {item}', amount(q.item, q.n));
    return shopRow({ icon: faceIcon(q.npc), title: text, cls: 'quest',   // 125e: who asks, and the thing they want
      detail: `<img class="inpic" src="${itemIcon(q.item)}" alt=""> ${S.bag[q.item] || 0} of ${q.n}. Pays ${npcName(q.npc)}'s friendship too. ${left ? `${left + 1} days left` : 'Last day'}.`,
      btns: `${chip(fmtGold(q.reward), 'good')}<button data-quest="${q.id}" ${canDeliver(q) ? '' : 'disabled'}>Deliver</button>` });
  }).join('') : '<p class="role">No requests today. A new one goes up most mornings.</p>';
  const n = nextFestival();
  const fest = n ? `<h3>Calendar</h3><p>${n.inDays === 0 ? `Today: the <b>${n.f.name}</b> at the festival table, ${hoursText()}.` : `Next: the <b>${n.f.name}</b>, ${n.f.season} ${n.f.day} (in ${n.inDays} day${n.inDays === 1 ? '' : 's'}).`} ${n.f.intro}</p>${giftDue() ? `<p class="gift">Your secret friend is ${giftDue().name}. Bring them a gift on the day.</p>` : ''}${lookingForward(S).map((e) => `<p class="gift"><b>${e.name}</b>: ${dateOf(e.day)}, ${inDays(e.day - S.day)}.</p>`).join('')}` : '';
  const projects = `<h3>Village projects</h3>` + Object.entries(PROJECTS).map(([k, p]) => (funded(k)
    ? `<div class="shoprow"><div><b>${p.name}</b><span>Built. ${p.desc}</span></div></div>`
    : recipeCard({ title: p.name, detail: p.desc, needs: needsOf(p.needs), price: p.cost, btns: `<button data-project="${k}" ${affordable(p.cost, p.needs) ? '' : 'disabled'}>Fund</button>` }))).join('');
  // v61: special orders, from Autumn of the first year.
  let orders = '';
  if (ordersOpen()) {
    const a = S.orders.active, what = (o) => (o.item ? amount(o.item, o.n) : `${o.n} ${o.kind === 'mineral' ? 'gem' : o.kind} item${o.n > 1 ? 's' : ''} of any kind`);
    orders = `<h3>Special orders</h3>`;
    if (a) {
      const o = ORDERS[a.key], left = a.due - S.day;
      orders += shopRow({ icon: faceIcon(o.npc), title: o.name, cls: 'quest', detail: `${npcName(o.npc)}: "${o.text}" ${a.given} of ${o.n} handed in. ${left ? `${left + 1} days left` : 'Last day'}. Pays ${fmtGold(o.gold)}.` })
        + (orderItems(a.key).map((k) => shopRow({ icon: itemIcon(k), title: ITEMS[k].name, detail: `You have ${S.bag[k]}.`, btns: `<button data-hand="${k}">Hand in ${Math.min(S.bag[k], orderLeft())}</button>` })).join('') || '<p class="role">Nothing in your bag for this order yet.</p>');
    }
    orders += S.orders.offer.length ? S.orders.offer.map((k) => { const o = ORDERS[k]; return shopRow({ icon: faceIcon(o.npc), title: o.name, cls: 'quest', detail: `${npcName(o.npc)} wants ${what(o)} within ${o.days} days. Pays ${fmtGold(o.gold)} and their thanks${o.mark && !S.orders.marks.includes(k) ? `, and the first time ${markLabel(o.mark)}` : ''}.`, btns: `<button data-order="${k}" ${a ? 'disabled' : ''}>Take</button>` }); }).join('') + (a ? '<p class="role">Finish your order before taking another.</p>' : '')
      : '<p class="role">New orders go up on Monday.</p>';
  }
  openModal(`<h2>Quest board</h2><p class="role">Requests from your neighbours. Requests completed: ${S.questsDone || 0}. You have <b>${fmtGold(S.gold)}</b>.</p>${notes}${orders}${fest}${projects}`, [['Close', closeModal, true]]);
}

const KIND_WORDS = { crop: 'Crop', fruit: 'Fruit', forage: 'Forage', fish: 'Fish', animal: 'Animal product', artisan: 'Artisan good', dish: 'Dish', mineral: 'Gem' };
// 146: the Grange Fair's livestock class: one animal, once a year (systems/show.js).
function livestockClass() {
  const done = showEntry(), list = showable();
  let h = `<h3>Livestock class</h3>`;
  if (done) return h + `<p class="gift">${done.name} took ${done.rank.toLowerCase()} (${done.score} points), ${fmtGold(done.gold)}.</p>`;
  h += `<p class="role">Show one animal. The judges look at how much it trusts you, whether it was petted today and its manner. Prizes: ${SHOW.ranks.map((r) => `${r.label} ${fmtGold(r.gold)}`).join(', ')}.</p>`;
  if (!list.length) return h + '<p class="role">You have no animals to show yet.</p>';
  return h + list.map(({ home, i, a }) => shopRow({ icon: animalIcon(kindOf(a)), title: a.name, cls: 'beastrow', detail: `${TEMPERAMENTS[temperOf(a)].name}, ${livestockHearts(a)} of 5 hearts${a.pet === G.S.day ? ', petted today' : ''}`, btns: `<button data-show="${home}:${i}" ${showOpen() ? '' : 'disabled'}>Show</button>` })).join('');
}

function festival() {
  const f = festivalToday(); if (!f) { closeModal(); return; }
  let html = `<h2>${f.name}</h2><p>${f.intro}</p>`;
  if (f.kind === 'contest') {
    const done = entry(f);
    html += `<p class="role">Prizes: ${f.ranks.map((rk) => `${rk.label} ${fmtGold(rk.gold)}${rk.min ? ` (worth ${fmtGold(rk.min)} or more)` : ''}`).join(', ')}.</p>`;
    if (done) html += `<p class="gift">You entered your ${ITEMS[done.item].name.toLowerCase()}. ${done.rank}, ${fmtGold(f.ranks.find((rk) => rk.label === done.rank)?.gold || 0)}! See you next year.</p>`;
    else {
      const items = contestItems(f).sort(byWorth);
      html += items.length
        ? `<p class="role">One entry a year. The best one you have of a kind goes in.</p>${items.map((k) => thing(k, `Worth ${fmtGold(worth(k))}.`, `<button data-enter="${k}">Enter</button>`)).join('')}`
        : `<p class="role">Bring ${ACCEPT_TEXT[f.accepts]} to enter. One entry per year.</p>`;
    }
  } else if (f.kind === 'grange') {   // v59
    const done = entry(f);
    if (done) html += `<p class="gift">Your display scored ${done.score} points: ${done.rank}, ${fmtGold(done.gold)}. Your things are back in your bag. See you next autumn.</p>`;
    else {
      const g = f.grange, have = grangeItems();
      D.display = D.display.filter((k) => have.includes(k));
      const shown = new Set(D.display.map(grangeKind)), kinds = shown.size;
      html += `<p class="role">Prizes: ${g.ranks.map((rk) => `${rk.label} ${fmtGold(rk.gold)}`).join(', ')}. The judges score variety (up to ${g.kinds} kinds of thing), quality and value, and dislike empty slots. You get everything back.</p>`
        + `<h3>Your display (${D.display.length}/${g.slots}, ${kinds} kind${kinds === 1 ? '' : 's'})</h3>`
        + pictureGrid(Array.from({ length: g.slots }, (_, i) => D.display[i]).map((k) => (k ? pictureCell({ icon: itemIcon(k), label: `Take back: ${bestName(k)}`, attrs: `data-gout="${k}"` }) : '<span class="pcell room" aria-hidden="true"></span>')))   // 458
        + `<p class="role">${D.display.length ? 'Press one to take it back.' : 'Empty. Add things from your bag below.'}</p>`
        + `<div class="btns"><button data-judge ${D.display.length ? '' : 'disabled'}>Call the judges</button></div><h3>Your bag</h3>`
        + (have.filter((k) => !D.display.includes(k)).sort(byWorth).map((k) => thing(k, `${KIND_WORDS[grangeKind(k)]}, worth ${fmtGold(worth(k))}.`,
          `${kinds < g.kinds && !shown.has(grangeKind(k)) ? chip('new kind', 'good') : ''}<button data-gin="${k}" ${D.display.length >= g.slots ? 'disabled' : ''}>Add</button>`)).join('') || '<p class="role">Nothing more to show: bring crops, fruit, forage, fish, animal products, artisan goods, dishes or gems.</p>');
    }
    html += livestockClass();   // 146
  } else if (f.kind === 'dance') {   // v58
    const done = entry(f);
    if (done?.with) html += `<p class="gift">You danced with ${npcName(done.with)} around the ribbon pole. See you next spring.</p>`;
    else {
      const who = danceAsk(), refused = done?.refused || [];
      html += `<p class="role">Ask someone to be your partner. They say yes once they like you enough (${f.dance.hearts} hearts), and dancing together brings you closer.</p>`
        + (who.length ? who.map((id) => shopRow({ icon: faceIcon(id), title: npcName(id), detail: `${refused.includes(id) ? 'Said no this year.' : `${heartStr(G.S.npcs[id])}`}`, btns: `<button data-dance="${id}" ${refused.includes(id) ? 'disabled' : ''}>Ask</button>` })).join('')
          : '<p class="role">You do not know anyone well enough to ask yet. Watch the dancers, and meet the villagers.</p>');
    }
  } else if (f.kind === 'exchange') {   // v57
    const done = entry(f), who = NPCS.find((n) => n.id === secretFriend())?.name;
    if (done) html += `<p class="gift">You gave ${NPCS.find((n) => n.id === done.to).name} your ${ITEMS[done.item].name.toLowerCase()}, and someone left you ${an(ITEMS[done.got].name.toLowerCase())}. Happy Longnight.</p>`;
    else {
      const items = Object.keys(G.S.bag).filter((k) => G.S.bag[k] > 0 && ITEMS[k] && !ITEMS[k].material).sort((a, b) => ITEMS[b].sell - ITEMS[a].sell);
      html += `<p class="role">Your secret friend is <b>${who}</b>. Your gift counts ${f.exchange.mult} times as much as usual, so choose well.</p>`
        + (items.length ? items.map((k) => shopRow({ icon: itemIcon(k), title: ITEMS[k].name, detail: `You have ${G.S.bag[k]}.`, btns: `<button data-xgift="${k}">Give</button>` })).join('') : '<p class="role">Bring something to give.</p>');
    }
  } else if (f.kind === 'maze') {   // v56
    const done = entry(f);
    html += `<p class="role">The maze is open ${hoursText()}. ${done ? 'You already found this year\'s prize, but you can walk it again.' : 'Find the chest at its heart.'}</p><div class="btns"><button data-maze>Enter the maze</button></div>`;
  } else if (f.kind === 'pot') {   // v55
    const done = entry(f);
    if (done) html += `<p class="gift">You added your ${ITEMS[done.item].name.toLowerCase()}. Hob's verdict: ${done.label}. See you next year.</p>`;
    else {
      const items = potItems().sort(byWorth);
      html += `<p class="role">The better the ingredient, the happier everyone is with you: a magnificent soup raises every neighbour's friendship, a poor one lowers it. Your best one goes in.</p>`
        + (items.length ? items.map((k) => thing(k, `Worth ${fmtGold(worth(k))}.`, `<button data-pot="${k}">Add</button>`)).join('') : '<p class="role">Bring something to eat: a crop, fish, forage, an animal product, an artisan good or a dish.</p>');
    }
  } else if (f.kind === 'hunt') {   // v54
    const done = entry(f);
    html += done ? `<p class="gift">You found ${done.found} eggs${done.won ? ' and won' : ''}. See you next year.</p>`
      : `<p class="role">Find ${f.hunt.need} of the ${f.hunt.eggs} eggs in ${f.hunt.seconds} seconds: walk over them to pick them up. The first win earns the ${CLOTHES[f.hunt.prize].name.toLowerCase()}, later wins ${fmtGold(f.hunt.gold)}.</p><div class="btns"><button data-hunt>Start the hunt</button></div>`;
  }
  if (f.stall) {   // v335: any festival with a stall (the market's, the egg hunt's seeds)
    html += `<p class="role">You have <b>${fmtGold(G.S.gold)}</b>.</p>` + f.stall.map((it) => shopRow({ icon: offerIcon(it), title: it.label, detail: it.desc, price: it.cost,   // 125b
      btns: stallOwned(it) ? '<span class="role">You have it.</span>' : `<button data-stall="${it.key}" ${G.S.gold < it.cost || (it.once && G.S.wish[it.once]) ? 'disabled' : ''}>Buy</button>` })).join('');   // 180i: a look, once
  }
  openModal(html, [['Leave', closeModal, true]]);
}

on('ui:board', board);
on('ui:festival', festival);

$('#mbody').addEventListener('click', (e) => {
  const q = e.target.closest('[data-quest]');
  if (q && !q.disabled) { if (deliver(q.dataset.quest)) board(); return; }
  const od = e.target.closest('[data-order]'), hd = e.target.closest('[data-hand]');   // v61
  if (od && !od.disabled) { if (takeOrder(od.dataset.order)) board(); return; }
  if (hd) { handIn(hd.dataset.hand); board(); return; }
  const pj = e.target.closest('[data-project]');
  if (pj && !pj.disabled) { if (fundProject(pj.dataset.project)) board(); return; }
  const en = e.target.closest('[data-enter]');
  if (en) {
    const res = enterContest(en.dataset.enter);
    if (res) notify(`${res.rank.label}! The judges award you ${fmtGold(res.rank.gold)}.`);
    festival(); return;
  }
  if (e.target.closest('[data-hunt]')) { closeModal(); startHunt(); return; }   // v54
  if (e.target.closest('[data-maze]')) { closeModal(); enterMaze(); return; }   // v56
  const gin = e.target.closest('[data-gin]'), gout = e.target.closest('[data-gout]');   // v59
  if (gin && !gin.disabled) { D.display.push(gin.dataset.gin); festival(); return; }
  if (gout) { D.display = D.display.filter((k) => k !== gout.dataset.gout); festival(); return; }
  const sh = e.target.closest('[data-show]');   // 146
  if (sh && !sh.disabled) {
    const [home, i] = sh.dataset.show.split(':'), r = enterShow(home, +i);
    if (r) emit('ui:message', { title: r.rank.label, text: `The judges walk round ${r.name}, check its coat and its manners, and make notes. ${r.score} points: ${r.rank.label.toLowerCase()}, and ${fmtGold(r.rank.gold)}.` });
    return;
  }
  if (e.target.closest('[data-judge]')) {
    const r = judgeGrange(D.display);
    if (r) { D.display = []; emit('ui:message', { title: r.rank.label, text: `The judges walk along your display, whispering and making notes. ${r.score} points: ${r.rank.label.toLowerCase()}, and ${fmtGold(r.rank.gold)}.` }); }
    return;
  }
  const dn = e.target.closest('[data-dance]');   // v58
  if (dn && !dn.disabled) {
    const r = askDance(dn.dataset.dance);
    if (r?.yes) emit('ui:message', { title: 'The Ribbon Dance', text: `${npcName(r.id)} takes your hand. The fiddles start, and the two of you weave your ribbons around the pole with everyone else. When the music stops, ${npcName(r.id)} is still smiling.` });
    else if (r) { notify(`${npcName(r.id)} smiles, but shakes their head. "Maybe next year."`); festival(); }
    return;
  }
  const xg = e.target.closest('[data-xgift]');   // v57
  if (xg) { const r = giveExchange(xg.dataset.xgift); if (r) emit('ui:message', { title: 'Happy Longnight', text: `${r.to} unwraps your gift: ${{ loved: 'they are overjoyed', liked: 'they are delighted', neutral: 'they thank you warmly', disliked: 'they try to look pleased', hated: 'an awkward silence' }[r.tier]}. Then a small parcel finds its way to you: ${an(ITEMS[r.got].name.toLowerCase())}.` }); return; }
  const pt = e.target.closest('[data-pot]');   // v55
  if (pt) { const v = addToPot(pt.dataset.pot); if (v) emit('ui:message', { title: v.label, text: `${v.text} ${v.pts > 0 ? `Everyone's friendship with you rises.` : v.pts < 0 ? `Everyone's friendship with you drops.` : ''}` }); return; }
  const st = e.target.closest('[data-stall]');
  if (st && !st.disabled) { buyStall(st.dataset.stall); festival(); }
});

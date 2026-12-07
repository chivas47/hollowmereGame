// Every dialog box in the game. Systems ask for them through ui:* events.
import { G } from '../core/game.js';
import { START } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { today, fmtTime } from '../core/time.js';
import { recapHTML } from './recap.js';
import { hoursOf } from '../data/festivals.js';
import { newState, save } from '../core/state.js';
import { CROPS } from '../data/crops.js';
import { ITEMS } from '../data/items.js';
import { bedtime } from '../systems/partner.js';   // v142: with farmer two in, you may wait for them in bed
import { LOOKS, finishName } from '../data/profile.js';
import { PARTNER } from '../data/partner.js';
import { letterPadHtml, wireLetterPad } from './letterpad.js';
import { HAIR_STYLES, BEARDS, lookOf } from '../data/people.js';
import { buy, canBuy, inSeason, buySupply, canBuySupply, buyGrocery, canBuyGrocery } from '../systems/economy.js';
import { SUPPLIES, PLACEABLES } from '../data/crafting.js';
import { BAIT_PRICE } from '../data/angling.js';
import { buyBait } from '../systems/fishing.js';
import { TREES, TREE_DAYS } from '../data/trees.js';
import { WEATHER } from '../data/weather.js';
import { PET, PET_HATS } from '../data/pets.js';
import { DISHES } from '../data/cooking.js';
import { fortune } from '../systems/cooking.js';
import { buyHat, hearts as petHearts } from '../systems/pets.js';

// v218: the night's surprise (systems/surprises.js).
const SURPRISE_LINES = {
  fairy: (x) => `A soft light drifted over the field in the night. ${x.crops === 1 ? 'A crop is' : `${x.crops} crops are`} suddenly ripe.`,
  meteorite: () => 'Something fell from the sky in the night and landed on the farm with a thud: a meteorite. Break it with the pickaxe.',
  owl: () => 'An owl hooted outside the window in the night. In the morning a stone owl sits by the house.',
  figure: () => 'In the night a low hum came from the field. Out there now stands an odd stone figure, warm to the touch.',
};
const WEATHER_LINES = {
  rain: 'It is raining. The farm is watered for you today.',
  storm: 'A storm is rolling in: rain all day, lightning tonight. The farm is watered.',
  snow: 'Snow is falling.',
  mist: 'Silvermist: a pale, warm mist over everything. The farm is watered, and mist lilies have opened in the Wilds.',
};
import { hearts, heartStr, giftOptions, giveGift, chooseScene, answerQuestion, lookOf as todaysLook } from '../systems/npcs.js';
import { drawPortrait, portraitSize, typeOut } from './talkbox.js';
import { TIER_NAMES } from '../data/gifts.js';
import { ITEM_KIND } from '../data/bag.js';
import { iconURL } from '../render/itemIcons.js';
import { shopRow, coinsFit, itemIcon, seedIcon, kitIcon, glyph } from './picture.js';
import { openModal, closeModal } from './modal.js';
import { $, $$, esc } from './dom.js';
import { SHOPS, GROCERIES } from '../data/town.js';
import { askingTonight, answerChild } from '../systems/family.js';
import { NPCS } from '../data/npcs.js';
import { BOUQUET } from '../data/romance.js';
import { bouquetOnSale, buyBouquet } from '../systems/town.js';
import { hintsNow, hintsOn } from '../systems/hints.js';
import { keyName } from '../core/controls.js';
import { fmtGold } from '../core/format.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

on('ui:sleep', () => {
  const late = G.S.time >= 22 * 60;   // roadmap 138a: after 2 am sanity drains (systems/sanity.js)
  if (askingTonight()) {   // v53: your spouse asks about a child at bedtime
    const who = NPCS.find((n) => n.id === G.S.spouse)?.name || 'Your spouse';
    openModal(`<h2>Before you sleep</h2><p>${esc(who)} sits on the edge of the bed. "Have you ever thought about having a child?"</p>`,
      [['Not now', () => { answerChild(false); closeModal(); bedtime(); }], ['Yes', () => { answerChild(true); closeModal(); bedtime(); }, true]]);
    return;
  }
  openModal(
    `<h2>Go to bed?</h2><p>Watered crops grow one day. Anything in the bin gets paid. ${late ? 'It is getting late.' : 'There is still daylight left.'}</p>`,
    [['Not yet', closeModal], ['Sleep', () => { closeModal(); bedtime(); }, true]],
  );
});

// v142: the first time farmer two joins on a farm they pick a shirt and hair (opened as them, in their half).
// v229 (polish 77n): and a hair style, a beard and glasses, as on the new game screen (data/people.js).
// v334 (roadmap 116c): and their name, typed on a letter pad their controller drives (ui/letterpad.js). It opens again
// from the Wardrobe tab of their Bag.
on('ui:partnerLook', () => {
  const P = G.S.partner, row = (part, label) => `<div class="pick"><span>${label}</span>${LOOKS[part].map((v) =>
    `<button class="swatch" aria-pressed="${P.look[part] === v}" data-plook="${part}" data-v="${v}" style="background:${v}" aria-label="${label} ${v}"></button>`).join('')}</div>`;
  const L = lookOf(P.look), styles = (field, label, options, now) => `<div class="pick"><span>${label}</span>${Object.entries(options).map(([k, n]) =>
    `<button aria-pressed="${now === k}" data-plook="${field}" data-v="${k}">${n}</button>`).join('')}</div>`;
  // The name is typed into a draft and kept on Done; the default name is a placeholder, so the pad starts empty.
  const was = P.name;
  let typed = P.name === PARTNER.name ? '' : P.name;
  openModal(`<h2 data-p2title>${esc(P.name)}</h2><p>A name and a look for the second farmer. They are kept with this farm.</p>${letterPadHtml('p2name', typed)}${row('shirt', 'Shirt')}${row('hair', 'Hair')}
    ${styles('hairStyle', 'Hair style', HAIR_STYLES, L.hair)}${styles('beard', 'Beard', { '': 'None', ...BEARDS }, L.beard || '')}${styles('glasses', 'Glasses', { '': 'No', yes: 'Yes' }, L.extras.includes('glasses') ? 'yes' : '')}`,
    [['Done', () => { P.name = finishName(typed, was || PARTNER.name); closeModal(); changed(); }, true]]);
  wireLetterPad(document, 'p2name', () => typed, (v) => { typed = v; $$('[data-p2title]').forEach((h) => { h.textContent = v || was || PARTNER.name; }); });
  $$('[data-plook]').forEach((b) => b.addEventListener('click', () => {
    const field = b.dataset.plook, v = b.dataset.v;
    if (field === 'hairStyle') Object.assign(P.look, { hairStyle: v, long: v === 'long' });   // long kept for older code
    else if (field === 'beard') P.look.beard = v || false;
    else if (field === 'glasses') P.look.glasses = v === 'yes';
    else P.look[field] = v;
    $$(`[data-plook="${field}"]`).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    changed();
  }));
});

function refreshShop() {
  const g = $('#shopGold'); if (g) g.textContent = `${fmtGold(G.S.gold)}`;
  $$('[data-buy]').forEach((b) => { b.disabled = !canBuy(b.dataset.buy, +b.dataset.n); });
  $$('[data-supply]').forEach((b) => { b.disabled = !canBuySupply(b.dataset.supply, +b.dataset.n); });
  $$('[data-grocery]').forEach((b) => { b.disabled = !canBuyGrocery(b.dataset.grocery, +b.dataset.n); });   // 138f
  coinsFit($('#mbody'));
}

const seedNote = (c) => (c.packet === 'wild' ? `grows a wild ${c.produce.map((k) => ITEMS[k].name.toLowerCase()).join(' or ')} in ${c.days} days`
  : c.packet === 'mixed' ? 'grows a random crop of the season'
    : `ready in ${c.days} days, sells for ${fmtGold(c.sell)}${c.yield ? ` x${c.yield}` : ''}${c.regrow ? `, then again every ${c.regrow} days` : ''}${c.seasons.length > 1 ? ` (${c.seasons.join(' and ')})` : ''}`);
const supplyText = (d) => (d.kind === 'grass' ? 'A tuft of grass for open farm grass or an animal yard. It spreads; animals graze it instead of eating feed or hay, and with a silo cutting it gives hay.'
  : d.quality ? `Raises harvest quality (level ${d.quality}). Before planting.`
  : d.speed ? `Crops grow ${Math.round(d.speed * 100)}% faster. Before planting.` : `${Math.round(d.retain * 100)}% chance the soil stays watered overnight.`);

on('ui:shop', () => {
  const season = today().season;
  const rows = Object.entries(CROPS).filter(([, c]) => !c.crafted && !c.shop).map(([k, c]) => shopRow({ icon: seedIcon(k), title: c.packet ? c.name : `${c.name} seeds`,
    detail: inSeason(k) ? `Each, ${seedNote(c)}` : `Back in ${c.seasons.join(' and ')}`, price: inSeason(k) ? c.seed : null, cls: inSeason(k) ? '' : 'short',
    btns: `<button data-buy="${k}" data-n="1">Buy 1</button><button data-buy="${k}" data-n="5">Buy 5</button>` })).join('');
  const note = season === 'Winter' ? '<p class="role">Winter stock is thin: frost kale, wild seeds and mixed seeds. The rest is back in spring.</p>' : '';
  const supplies = Object.entries(SUPPLIES).filter(([k]) => !TREES[k]).map(([k, cost]) => shopRow({ icon: kitIcon(k), title: PLACEABLES[k].name, price: cost,
    detail: `${supplyText(PLACEABLES[k])} Goes to slot 7; ${PLACEABLES[k].kind === 'grass' ? 'face open grass to plant it' : 'face tilled soil to spread it'}.`,
    btns: `<button data-supply="${k}" data-n="1">Buy 1</button><button data-supply="${k}" data-n="10">Buy 10</button>` })).join('');
  const kitchen = Object.entries(GROCERIES).map(([k, cost]) => shopRow({ icon: itemIcon(k), title: ITEMS[k].name, price: cost,   // 138f
    detail: `Each. You have ${G.S.bag[k] || 0}. For cooking: the Lamplighter's broth, and more.`,
    btns: `<button data-grocery="${k}" data-n="1">Buy 1</button><button data-grocery="${k}" data-n="5">Buy 5</button>` })).join('');
  const baitRow = shopRow({ icon: itemIcon('bait'), title: 'Bait', price: BAIT_PRICE, detail: `Each. You have ${G.S.bag.bait || 0}. For the rod (ashwood or better) and crab pots.`,
    btns: `<button data-bait-buy="10" ${G.S.gold < BAIT_PRICE * 10 ? 'disabled' : ''}>Buy 10</button>` });   // v42
  const saplings = Object.entries(TREES).map(([k, t]) => shopRow({ icon: kitIcon(k), title: t.name, price: t.cost,
    detail: `Grows for ${TREE_DAYS} days, then a ${ITEMS[t.fruit].name.toLowerCase()} (${fmtGold(ITEMS[t.fruit].sell)}) every ${t.season} morning. Slot 7; plant on open grass with a free tile around it.`,
    btns: `<button data-supply="${k}" data-n="1">Buy 1</button>` })).join('');
  const pet = G.S.pet, hats = pet ? Object.entries(PET_HATS).map(([k, h]) => shopRow({ icon: glyph('wardrobe'), title: h.name, price: pet.hats.includes(k) ? null : h.cost,
    detail: `For ${esc(pet.name)}.${pet.hats.includes(k) ? ' You have it.' : ''}`,
    btns: `<button data-hat="${k}" ${pet.hats.includes(k) || G.S.gold < h.cost ? 'disabled' : ''}>Buy</button>` })).join('') : '';
  const bouquet = shopRow({ icon: itemIcon('bouquet'), title: 'Bouquet', price: BOUQUET.cost, detail: `Give it to someone you love at ${BOUQUET.hearts} hearts or more to ask them out. You have ${G.S.bag.bouquet || 0}.`,
    btns: `<button data-bouquet ${G.S.gold < BOUQUET.cost ? 'disabled' : ''}>Buy</button>` });
  openModal(`<h2>${SHOPS.store.name}</h2><p>You have <b id="shopGold">${fmtGold(G.S.gold)}</b>.</p>${note}${rows}<h3>Farm supplies</h3>${supplies}<h3>Kitchen</h3>${kitchen}<h3>Fishing</h3>${baitRow}<h3>Fruit saplings</h3>${saplings}${hats ? `<h3>Pet hats</h3>${hats}` : ''}${bouquetOnSale() ? `<h3>Flowers</h3>${bouquet}` : ''}`, [['Leave', closeModal, true]]);
  refreshShop();
});

$('#mbody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-buy]');
  if (b && !b.disabled && buy(b.dataset.buy, +b.dataset.n)) refreshShop();
  const hat = e.target.closest('[data-hat]');
  if (hat && !hat.disabled && buyHat(hat.dataset.hat)) { notify(`${PET_HATS[hat.dataset.hat].name} bought. ${G.S.pet.name} is wearing it.`); emit('ui:shop'); return; }
  const sp = e.target.closest('[data-supply]');
  if (sp && !sp.disabled && buySupply(sp.dataset.supply, +sp.dataset.n)) refreshShop();
  const bq = e.target.closest('[data-bouquet]');   // v51
  if (bq && !bq.disabled && buyBouquet()) { emit('ui:shop'); return; }
  const gr = e.target.closest('[data-grocery]');   // 138f
  if (gr && !gr.disabled && buyGrocery(gr.dataset.grocery, +gr.dataset.n)) { emit('ui:shop'); return; }
  const bb = e.target.closest('[data-bait-buy]');   // v42
  if (bb && !bb.disabled && buyBait(+bb.dataset.baitBuy)) emit('ui:shop');
});

// v188 (polish 76i, Nuno's pick): one "Give a gift" button opens a picker, instead of a Give button per kind of
// thing carried, which on a phone pushed the neighbour's words out of view. Tastes you have learned sort first.
let talking = null;   // the conversation the picker goes back to
const TASTE_ORDER = ['loved', 'liked', 'neutral', 'disliked', 'hated'];
function giftPicker(npc) {
  const st = G.S.npcs[npc.id], known = st.known || {}, rank = (k) => (known[k] ? TASTE_ORDER.indexOf(known[k]) : 2.5);
  const keys = giftOptions(npc).sort((a, b) => rank(a) - rank(b) || ITEMS[a].name.localeCompare(ITEMS[b].name));
  const rows = keys.map((k) => `<div class="shoprow giftrow"><div><b><img src="${iconURL(k, ITEM_KIND[k])}" alt="" width="32" height="32"> ${esc(ITEMS[k].name)}</b>`
    + `<span>You have ${G.S.bag[k]}.${known[k] ? ` ${npc.def.name} ${TIER_NAMES[known[k]].toLowerCase()} it.` : ''}</span></div>`
    + `<div class="btns"><button data-gift="${k}">Give</button></div></div>`).join('');
  openModal(`<h2>A gift for ${npc.def.name}</h2><p class="role">One gift a day. What you have learned they like is at the top.</p>${rows}`,
    [['Back', () => emit('ui:talk', talking)], ['Goodbye', closeModal, true]]);
  $$('[data-gift]').forEach((b) => b.addEventListener('click', () => giveGift(npc, b.dataset.gift)));
}

// 134b: a portrait from their own look, and their words typed out in their voice (ui/talkbox.js).
on('ui:talk', ({ npc, text, extra, mood = null, question = null }) => {
  talking = { npc, text, extra, mood, question };
  const st = G.S.npcs[npc.id], d = npc.def, gifts = giftOptions(npc);
  const pr = G.S.profile, said = text.replace(/\{name\}/g, pr?.name || 'friend').replace(/\{fav\}/g, pr?.favourite || 'a good harvest');
  const [pw, ph] = portraitSize();
  let html = `<div class="talkhead"><canvas class="portrait" width="${pw}" height="${ph}" aria-hidden="true"></canvas><div><h2>${d.name}</h2><p class="role">${d.role}</p></div></div>`
    + `<p class="said" aria-label="${esc(said)}">“<span class="words"></span><span class="unsaid" aria-hidden="true"></span>”</p>`;
  if (extra) html += `<p class="gift">${extra}</p>`;
  html += `<p class="hearts" aria-label="${hearts(st)} of ${st.married ? 14 : 10} hearts">${heartStr(st)}</p>`;
  let actions;
  if (question) actions = question.replies.map((label, i) => [label, () => answerQuestion(npc, question.id, i), i === 0]);   // 134h: they asked you something
  else {
    if (st.gifted === G.S.day) html += `<p class="role">You already gave ${d.name} a gift today.</p>`;
    else if (!gifts.length) html += `<p class="role">Harvest or forage something to bring ${d.name} a gift.</p>`;
    actions = gifts.length ? [['Give a gift', () => giftPicker(npc)]] : [];
    actions.push(['Goodbye', closeModal, true]);
  }
  openModal(html, actions);
  drawPortrait($('#mbody .portrait'), todaysLook(d));
  typeOut($('#mbody .said .words'), said, d.id, mood);
});

// A heart scene: a short scene with a choice, then the neighbour's reply.
on('ui:scene', ({ npc, at, scene, extra }) => {
  const d = npc.def;
  let html = `<h2>${scene.title}</h2><p class="role">${d.name}, ${at} hearts</p>${scene.text.map((t) => `<p>${t}</p>`).join('')}`;
  if (extra) html += `<p class="gift">${extra}</p>`;
  openModal(html, scene.choices.map((c, i) => [c.label, () => {
    const reply = chooseScene(npc, at, i), st = G.S.npcs[npc.id];
    openModal(`<h2>${d.name}</h2><p>${reply}</p><p class="hearts" aria-label="${hearts(st)} of ${st.married ? 14 : 10} hearts">${heartStr(st)}</p>`, [['Goodbye', closeModal, true]]);
  }, i === 0]));
});

// 142: the day's recap first, when there is one (ui/recap.js), then the morning news
on('day:report', (r) => {
  const page = recapHTML(r.recap, G.S.day - 1);
  if (page) openModal(page, [['Next', () => morning(r), true]], { wide: true }); else morning(r);
});

function morning(r) {
  const d = today();
  const who = G.S.profile ? `, ${esc(G.S.profile.name)}` : '';
  let html = `<h2>${r.passedOut ? 'Your mind gave out' : r.awake ? 'Dawn, and no sleep' : `Good morning${who}`}</h2><p>${d.season} ${d.d}, Year ${d.year}.</p>`;
  if (r.newSeason) {
    html += `<p class="gift">${r.newSeason} has arrived.`;
    if (r.withered) html += ` ${plural(r.withered, 'crop')} withered with the change of season.`;
    if (r.newSeason === 'Winter') html += ' Nothing grows outside in winter. The ponds and the mere have frozen: fish through the ice holes, at the west edge of the Wilds pond and off the end of the dock on the mere.';
    html += '</p>';
  }
  if (r.festival) html += `<p class="gift">Today is the ${r.festival.name}! Head to the village square, ${fmtTime(hoursOf(r.festival).from)} to ${fmtTime(hoursOf(r.festival).to)}. Your neighbours will be there instead of the farm.</p>`;
  if (r.tradition) html += `<p class="gift">Tonight is the ${r.tradition.name}. ${r.tradition.intro}</p>`;   // v110
  if (r.festivalSoon) html += `<p class="role">The ${r.festivalSoon.f.name} is in ${plural(r.festivalSoon.inDays, 'day')} (${r.festivalSoon.f.season} ${r.festivalSoon.f.day}).</p>`;
  if (r.built) html += `<p class="gift">Bram finished your ${r.built}.</p>`;
  const made = (m) => Object.entries(m || {}).map(([k, n]) => `${n} ${ITEMS[k].name.toLowerCase()}`).join(', ');
  if (made(r.coop)) html += `<p class="gift">The coop has ${made(r.coop)} waiting for you.</p>`;
  if (made(r.barn)) html += `<p class="gift">The barn has ${made(r.barn)} waiting for you.</p>`;
  if (r.grazed) html += `<p class="role">Your animals grazed ${plural(r.grazed, 'tuft')} of grass in their yards.</p>`;
  if (r.noTool) html += `<p class="role">${r.noTool === 'pail' ? 'A cow or goat had milk for you, but you need a milk pail' : 'A sheep had wool for you, but you need shears'} from the barn.</p>`;
  if (r.hungryHens) html += `<p class="role">${plural(r.hungryHens, 'coop animal')} went hungry: the coop ran out of feed and grass. Buy more at the coop.</p>`;
  if (r.hungry) html += `<p class="role">${plural(r.hungry, 'animal')} went hungry: the loft ran out of hay and the yard of grass. Buy more at the barn.</p>`;
  if (r.milled) html += `<p class="gift">The mill ground ${plural(r.milled, 'load')} overnight. Collect it at the mill.</p>`;
  if (r.pondFish) html += '<p class="gift">A new fish hatched in the fish pond.</p>';
  if (r.pondAsk) html += '<p class="role">The fish pond is full. It wants something before it holds more: see the pond.</p>';
  if (r.helpers) html += `<p class="gift">The helpers harvested ${plural(r.helpers, 'crop')}. Collect them at the helper hut.</p>`;
  if (r.cave) html += '<p class="gift">Bram found a cave in the hill north of the farm, just above the bin. Go and have a look.</p>';
  if (r.profession) html += `<p class="gift">A profession is waiting to be chosen: open the bag (${keyName('bag')}).</p>`;
  if (r.luck !== undefined) html += `<p class="role">${fortune(r.luck)}</p>`;
  if (r.recipes) html += `<p class="gift">Recipes arrived in the post: ${r.recipes.join(', ')}.</p>`;
  if (r.wishfruit) html += '<p class="gift">Something special turned up for you: a wishfruit. Eat it from the bag.</p>';
  if (r.artisan) html += `<p class="gift">${plural(r.artisan, 'machine')} finished overnight.</p>`;
  if (r.fruit) html += `<p class="gift">Your fruit trees grew ${plural(r.fruit, 'fruit')}.</p>`;
  if (r.surprise) html += `<p class="gift">${SURPRISE_LINES[r.surprise.key](r.surprise)}</p>`;   // v218
  if (r.giants) html += `<p class="gift">Something huge happened in the field overnight: ${plural(r.giants, 'giant crop')}!</p>`;
  if (r.petGift) html += `<p class="gift">${esc(r.petGift.name)} left something by the water bowl: ${r.petGift.item}.</p>`;
  if (r.weather && r.weather !== 'sun') html += `<p class="gift">${WEATHER_LINES[r.weather]}</p>`;
  if (r.lightning?.caught) html += `<p class="gift">Lightning hit ${plural(r.lightning.caught, 'lightning rod')} in the night. Collect the storm ${r.lightning.caught > 1 ? 'cells' : 'cell'}.</p>`;
  if (r.lightning?.struck) html += `<p class="role">Lightning struck ${plural(r.lightning.struck, 'crop')} in the night. A lightning rod would have caught it.</p>`;
  if (r.sprinkled) html += `<p>Sprinklers watered ${plural(r.sprinkled, 'tile')}.</p>`;
  if (r.questsPosted) html += '<p class="role">A new request is up on the village quest board.</p>';
  if (r.forecast) html += `<p class="role">Forecast for tomorrow: ${WEATHER[r.forecast].name.toLowerCase()}.</p>`;
  if (hintsOn()) { const [tip] = hintsNow(1); if (tip && tip.id !== 'idle') html += `<p class="role">Tip: ${tip.text}</p>`; }   // v101
  html += `<p>${r.passedOut ? 'You woke up at home, shaken, with half your energy. ' : r.awake ? 'The night went by without sleep. Only sleep will bring your energy back, and tonight the dark will come for you faster. ' : ''}`;
  html += `${r.payout ? `The shipping bin paid out ${fmtGold(r.payout)}.` : 'Nothing was shipped yesterday.'} ${plural(r.grown, 'crop')} grew overnight.</p>`;
  openModal(html, [['Start the day', () => { closeModal(); emit('report:closed'); }, true]]);   // v128: ui/reckoning.js waits for it
}

on('ui:message', ({ title, text }) => openModal(`<h2>${title}</h2><p>${text}</p>`, [['OK', closeModal, true]]));

export function confirmReset() {
  openModal('<h2>Start a new farm?</h2><p>Your current farm, gold, crops and friendships will be replaced.</p>', [
    ['Keep playing', closeModal, true],
    ['Start over', () => {
      closeModal();   // v270 (89a): first, or it would close the new game screen game:loaded opens
      G.S = newState(); G.S.time = START;
      emit('game:reset'); emit('game:loaded');
      save({ night: true }); changed();   // v118: this morning is the new farm's
      notify('A fresh field. Till the grass below the path.');
    }],
  ]);
}

// The pet: hearts, and a hat to wear.
function petDialog() {
  const p = G.S.pet; if (!p) return;
  const h = petHearts(p), hats = p.hats.map((k) => `<button data-wear="${k}" ${p.hat === k ? 'aria-pressed="true"' : ''}>${PET_HATS[k].name}</button>`).join('');
  let html = `<h2>${esc(p.name)}</h2><p class="role">Your ${p.kind}. ${p.patDay === G.S.day ? 'Patted today.' : 'Wants a pat.'} ${p.bowlDay === G.S.day ? 'The water bowl is full.' : 'The water bowl is empty: fill it with the watering can.'}</p>`;
  html += `<p class="hearts" aria-label="${h} of ${PET.max / PET.heart} hearts">${'♥'.repeat(h)}${'♡'.repeat(PET.max / PET.heart - h)}</p>`;
  if (p.friend >= PET.giftFrom) html += `<p class="gift">${esc(p.name)} adores you and sometimes leaves gifts by the bowl.</p>`;
  html += p.hats.length ? `<h3>Hat</h3><div class="pick">${hats}<button data-wear="">No hat</button></div>` : '<p class="role">The general store in town sells pet hats.</p>';
  openModal(html, [['Goodbye', closeModal, true]]);
}
on('ui:pet', petDialog);
$('#mbody').addEventListener('click', (e) => {
  const w = e.target.closest('[data-wear]');
  if (!w || !G.S.pet) return;
  G.S.pet.hat = w.dataset.wear || null; changed(); petDialog();
});

// The tavern, the clinic and the farmhouse phone (v47); the old boatman (v52).
import { G, me } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { fmtTime } from '../core/time.js';
import { SHOPS, TAVERN, CLINIC, DAY_NAMES } from '../data/town.js';
import { DISHES } from '../data/cooking.js';
import { ITEMS } from '../data/items.js';
import { WEATHER } from '../data/weather.js';
import { isOpen, openToday, special, dishPrice, buyDish, buyClinic, tavernMenu } from '../systems/town.js';
import { knows, buyRecipe } from '../systems/cooking.js';
import { NPCS } from '../data/npcs.js';
import { seeing, andList } from '../systems/npcs.js';
import { PENDANT, BOATMAN, BOATMAN_SAYS } from '../data/romance.js';
import { buyPendant } from '../systems/marriage.js';
import { CHALLENGES, MOON_SHOP } from '../data/challenges.js';
import { sableHere, challengeLeft, challengeItems, takeChallenge, handInChallenge, buyMoon } from '../systems/challenges.js';
import { openModal, closeModal } from './modal.js';
import { $ } from './dom.js';
import { fmtGold } from '../core/format.js';
import { shopRow, itemIcon, offerIcon, glyph } from './picture.js';

const g = (n) => `${fmtGold(n)}`;
const row = (title, detail, button, icon = '', price = null, tag = '') => shopRow({ icon, title, detail, price, tag, btns: button });   // 125b

function tavern() {
  const S = me(), sp = special();
  const dish = (k) => row(DISHES[k].name, `+${DISHES[k].energy} energy.`, `<button data-dish="${k}" ${S.gold < dishPrice(k) ? 'disabled' : ''}>Buy</button>`, itemIcon(k), dishPrice(k));
  const recipes = Object.entries(DISHES).filter(([, d]) => d.from?.tavern).map(([k, d]) => row(`${d.name} recipe`, knows(k) ? 'You know it.' : '',
    `<button data-recipe="${k}" ${knows(k) || S.gold < d.from.tavern ? 'disabled' : ''}>Buy</button>`, glyph('notes'), knows(k) ? null : d.from.tavern)).join('');
  openModal(`<h2>${SHOPS.tavern.name}</h2><p class="role">${SHOPS.tavern.keeper} polishes a mug. "Sit, eat. Today's special is the ${DISHES[sp].name.toLowerCase()}." You have <b>${g(S.gold)}</b>.</p>
    <h3>Menu</h3>${tavernMenu().map(dish).join('')}<h3>Dish of the day</h3>${dish(sp)}<h3>Recipes</h3>${recipes}`, [...(sableHere() ? [['The stranger in the corner', sable]] : []), ['The arcade cabinets', () => emit('ui:arcade')], ['Leave', closeModal, true]]);   // v70: the cabinets
}

// v62: Sable, his challenges and his moonstone shop.
function sable() {
  const S = me(), c = S.challenge, a = c.active;
  const what = (ch) => `${ch.n} ${ch.kind === 'mineral' ? 'gem' : ch.kind} items, any kind, in ${ch.days} days`;
  let html = `<h2>Sable</h2><p class="role">A stranger in a grey coat, a cup of something dark in front of him. "You look like someone who finishes things. Let us see." You have <b>${c.gems} moonstone${c.gems === 1 ? '' : 's'}</b>.</p><h3>Challenges</h3>`;
  if (a) {
    const ch = CHALLENGES[a.key], left = a.due - S.day;
    html += row(ch.name, `"${ch.text}" ${a.given} of ${ch.n}. ${left ? `${left + 1} days left` : 'Last day'}. Pays ${ch.gems} moonstones.`, '')
      + (challengeItems(a.key).map((k) => row(ITEMS[k].name, `You have ${S.bag[k]}.`, `<button data-chand="${k}">Hand in ${Math.min(S.bag[k], challengeLeft())}</button>`)).join('') || '<p class="role">Nothing in your bag for this challenge.</p>');
  }
  html += c.offer.map((k) => { const ch = CHALLENGES[k]; return row(ch.name, `${what(ch)}. Pays ${ch.gems} moonstones.`, `<button data-chal="${k}" ${a ? 'disabled' : ''}>Accept</button>`); }).join('') || '<p class="role">"Come back next week."</p>';
  html += '<h3>Moonstone shop</h3>' + MOON_SHOP.map((o) => { const owned = o.once && c.bought.includes(o.key); return row(o.label, owned ? 'You have it.' : '', `<button data-moon="${o.key}" ${owned || c.gems < o.gems ? 'disabled' : ''}>Buy</button>`, offerIcon(o), null, owned ? '' : `${o.gems} moonstones`); }).join('');
  openModal(html, [['Back', tavern], ['Leave', closeModal, true]]);
}

function clinic() {
  const S = me();
  const rows = CLINIC.stock.map((o) => row(ITEMS[o.key].name, `+${DISHES[o.key].energy} energy and most of your health. You have ${S.bag[o.key] || 0}.`,
    `<button data-clinic="${o.key}" ${S.gold < o.cost ? 'disabled' : ''}>Buy</button>`, itemIcon(o.key), o.cost)).join('');
  openModal(`<h2>${SHOPS.clinic.name}</h2><p class="role">${SHOPS.clinic.keeper} looks up from a ledger. "Try not to end up in one of my beds." You have <b>${g(S.gold)}</b>.</p>${rows}`, [['Leave', closeModal, true]]);
}

function phone() {
  const S = me();
  const lines = Object.entries(SHOPS).map(([k, s]) => {
    const state = isOpen(k) ? 'Open now' : !openToday(k) ? 'Closed today' : S.time < s.open ? `Opens at ${fmtTime(s.open)}` : 'Closed for the day';
    const shut = s.closed.length ? ` Closed ${s.closed.map((d) => `${DAY_NAMES[d]}s`).join(' and ')}.` : '';
    const order = s.phone ? `<button data-phone="${k}" ${isOpen(k) ? '' : 'disabled'}>Order from ${s.keeper}</button>` : '';
    return row(`${s.name} (${s.keeper})`, `${state}. ${fmtTime(s.open)} to ${fmtTime(s.close)}.${shut}`, order);
  }).join('');
  openModal(`<h2>The phone</h2><p class="role">Call a shop to hear its hours. Bram takes building orders by phone while his carpentry is open.</p>${lines}
    <h3>The weather line</h3><p>Tomorrow: <b>${(WEATHER[S.forecast] || WEATHER.sun).name.toLowerCase()}</b>.</p>`, [['Hang up', closeModal, true]]);
}

on('ui:tavern', tavern);
on('ui:sable', sable);
on('ui:clinic', clinic);
on('ui:phone', phone);

$('#mbody').addEventListener('click', (e) => {
  const d = e.target.closest('[data-dish]');
  if (d && !d.disabled) { if (buyDish(d.dataset.dish)) tavern(); return; }
  const rc = e.target.closest('[data-recipe]');
  if (rc && !rc.disabled) { if (buyRecipe(rc.dataset.recipe)) tavern(); return; }
  const c = e.target.closest('[data-clinic]');
  if (c && !c.disabled) { if (buyClinic(c.dataset.clinic)) clinic(); return; }
  const p = e.target.closest('[data-phone]');
  if (p && !p.disabled) emit(SHOPS[p.dataset.phone].ui);
});

// v52: the old boatman on the pier in the rain sells the pendant.
function boatman() {
  const S = me(), B = BOATMAN_SAYS, hoping = seeing(S).map((id) => NPCS.find((d) => d.id === id).name);
  const no = S.spouse ? B.home : S.wedding ? B.asked : S.bag.pendant > 0 ? B.have : null, can = !no && S.gold >= PENDANT.cost;   // 462: why not, in his own words
  const says = no || (hoping.length > 1 ? B.several.replace('{names}', andList(hoping)) : B.offer);
  openModal(`<h2>${BOATMAN.name}</h2><p class="role">An old man in oilskins sits at the end of the pier, rain dripping off his hat. "${says}"</p>
    ${shopRow({ icon: itemIcon('pendant'), title: 'Sea-glass pendant', cls: 'recipe', detail: `Give it to your partner at ${PENDANT.hearts} hearts to propose (the farmhouse needs its first upgrade).`, price: PENDANT.cost, btns: `<button data-pendant ${can ? '' : 'disabled'}>Buy</button>` })}<p class="role">You have <b>${g(S.gold)}</b>.</p>`, [['Leave', closeModal, true]]);
}
on('ui:boatman', boatman);
$('#mbody').addEventListener('click', (e) => { const b = e.target.closest('[data-pendant]'); if (b && !b.disabled && buyPendant()) boatman(); });
$('#mbody').addEventListener('click', (e) => {   // v62: Sable
  const ch = e.target.closest('[data-chal]'), hd = e.target.closest('[data-chand]'), mn = e.target.closest('[data-moon]');
  if (ch && !ch.disabled) { if (takeChallenge(ch.dataset.chal)) sable(); return; }
  if (hd) { handInChallenge(hd.dataset.chand); sable(); return; }
  if (mn && !mn.disabled) { buyMoon(mn.dataset.moon); sable(); }
});

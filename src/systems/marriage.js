// Marriage (v52): the old boatman who sells the pendant on the beach in the rain, the wedding three days after a
// yes (G.S.wedding = { id, day }), and the spouse's morning chores. G.S.spouse is the spouse's villager id.
import { G, mapNow, me } from '../core/game.js';
import { playCutscene } from './cutscene.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction, addEntities } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { NPCS } from '../data/npcs.js';
import { PENDANT, CHORE_CHANCE, BREAKFASTS, BOATMAN, WEDDING_VOWS, WEDDING_VOW } from '../data/romance.js';
import { drawPerson } from '../render/sprites.js';
import { syncBeds } from './beds.js';
import { freeDay, inDays } from './wedding.js';
import { weatherNow } from './weather.js';
import { addItem } from './quality.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it

const nameOf = (id) => NPCS.find((d) => d.id === id)?.name || id;
const rainy = () => !!weatherNow().waters && G.S.weather !== 'mist';

// ---- The old boatman: at the end of the pier on rainy days ----
export const boatmanHere = () => mapNow() === PENDANT.seller.map && rainy();
export function buyPendant() {
  const S = me();
  if (S.gold < PENDANT.cost || S.bag.pendant > 0 || S.spouse || S.wedding) return false;
  pay(PENDANT.cost);
  addItem('pendant', 1);
  changed();
  return true;
}
addInteraction(USE.mariner, ({ tx, ty, mapId }) => {
  const at = PENDANT.seller;
  if (mapId !== at.map || tx !== at.x || ty !== at.y || !rainy()) return false;
  emit('ui:boatman');
  return true;
});
addEntities(() => (!boatmanHere() ? [] : [{ y: PENDANT.seller.y * T + 12, shadow: casterOf('person', PENDANT.seller.x * T + 8, PENDANT.seller.y * T + 12), draw: (c) => drawPerson(c, PENDANT.seller.x * T + 8, PENDANT.seller.y * T + 12, 'up', false, 0, BOATMAN.look) }]));

// ---- The wedding ----
on('day:start', () => {
  const S = me(), w = S.wedding;
  if (!w || S.day < w.day) return;
  if (!w.roommate && freeDay(S.day) !== S.day) { w.day = freeDay(S.day); notify(`The festival has the square today. Your wedding is ${inDays(w.day - S.day)}.`); changed(); return; }   // 461: a promise from before the square's days were kept clear
  S.wedding = null;
  S.spouse = w.id; S.roommate = !!w.roommate;   // v53: a roommate lives like a spouse, without romance or children
  const st = S.npcs[w.id];
  st.married = true; st.dating = !w.roommate;
  syncBeds();   // 463
  if (w.roommate) emit('ui:message', { title: 'A new roommate', text: `${nameOf(w.id)} arrives at dusk with a single trunk and a lantern, and takes the quiet corner of the farmhouse. "Thank you," he says. "For the light."` });
  else if (!playCutscene('wedding', { replay: true, cast: { spouse: w.id }, vars: { vow: WEDDING_VOWS[w.id] || WEDDING_VOW } })) {   // v248: their own vow   // v242 (84c): played in the square
    emit('ui:message', { title: 'Your wedding', text: `The whole valley gathers in the square. ${nameOf(w.id)} is waiting under an arch of flowers, and when you say the words, the square cheers. ${nameOf(w.id)} moves into the farmhouse today.` });
  }
  changed();
});

// ---- Morning chores (Stardew: a spouse sometimes waters the crops, feeds the animals, fills the pet's bowl or makes breakfast) ----
export function spouseChore(roll = Math.random) {
  const S = me();
  if (!S.spouse || roll() >= CHORE_CHANCE) return null;
  const options = [];
  if (!weatherNow().waters && Object.values(S.soil).some((s) => s.crop && !s.w)) options.push('water');
  if (S.chickens?.length) options.push('feed');
  if (S.pet && S.pet.bowlDay !== S.day) options.push('bowl');
  options.push('breakfast');
  const pick = options[Math.floor(roll() * options.length)], who = nameOf(S.spouse);
  if (pick === 'water') { for (const s of Object.values(S.soil)) if (s.crop) s.w = true; notify(`${who} watered the crops this morning.`); }
  if (pick === 'feed') { S.feed += S.chickens.length; notify(`${who} filled the coop's feed this morning.`); }
  if (pick === 'bowl') { S.pet.bowlDay = S.day; notify(`${who} filled ${S.pet.name}'s water bowl.`); }
  if (pick === 'breakfast') { const k = BREAKFASTS[Math.floor(roll() * BREAKFASTS.length)]; addItem(k, 1); notify(`${who} made you breakfast. It is in your bag.`); }
  changed();
  return pick;
}
on('day:start', () => spouseChore());

// v311 (roadmap 103): first-time tips (data/tips.js). G.S.tips: the ids already shown on this farm, so each shows once.
// Each moment the bag is compared with a moment ago, so "came into the bag" means just now, never a stack you already
// had. Tips that trigger wait in a queue and show one at a time for TIP_SHOW seconds of play (hidden, not counted,
// while a dialog or cutscene is up). G.tip is the card to show: { id, title, text, aim: {tx, ty} | null } or null.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit } from '../core/events.js';
import { addUpdater, addLayer } from '../core/registry.js';
import { bossFight } from './bossFights.js';
import { hunting } from './festivals.js';
import { doorOf, exitToward } from './wayfind.js';
import { parsePlaceKey } from '../core/tilekey.js';
import { CROPS } from '../data/crops.js';
import { SEASONS, SEASON_LENGTH } from '../data/seasons.js';
import { TIPS, TIP_SHOW } from '../data/tips.js';
import { energyOf, edible } from './cooking.js';
import { guideOn } from './guide.js';
import { drawPointer } from '../render/guide.js';
import { outward } from './guide.js';
import { dateParts } from '../core/time.js';

let last = null;            // the bag a moment ago
const queue = [];           // { id, tip, f, title, aim, pulse, food } waiting their turn; f: the facts as it fired
let shown = null, left = 0; // the card up now and its seconds left

// What tips check. got(k): k came into the bag since last time; has(test): any of it in the bag now.
export function tipFacts(S, before) {
  const bag = S.bag || {}, gained = before ? Object.keys(bag).filter((k) => bag[k] > (before[k] || 0)) : [];   // no earlier bag: nothing is new yet
  const { season, d } = dateParts(S.day), next = SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length];
  const f = {
    got: (k) => gained.includes(k),
    gotAny: (test) => gained.some(test),
    has: (test) => Object.keys(bag).some((k) => bag[k] > 0 && test(k)),
    energy: (k) => energyOf(k),
    food: gained.find((k) => energyOf(k) > 0) || null,
    seasonLeft: SEASON_LENGTH - d + 1, next, guiding: guideOn(S),
    // v316: the food in the bag that gives the most energy (to suggest eating)
    bestFood: Object.keys(bag).filter((k) => bag[k] > 0 && edible(k) && energyOf(k) > 0).sort((a, b) => energyOf(b) - energyOf(a))[0] || null,
    placed: (kind) => Object.values(S.placed || {}).some((p) => p.kind === kind),   // v315
    dying: Object.values(S.soil || {}).filter((t) => t.crop && !t.crop.dead && !CROPS[t.crop.type]?.seasons.includes(next)).length,
  };
  return f;
}

// The tips that should fire now: not shown before, not waiting already.
export function dueTips(S, f) {
  return TIPS.filter((t) => !S.tips.includes(t.id) && !queue.some((q) => q.id === t.id) && shown?.id !== t.id && t.when(S, f));
}

// 440: whether a tip that waited its turn is still worth saying: the facts as they are now, but the food it was about.
// One that is not goes unsaid and unmarked, so it comes at the next such moment ("Selling" showed after the first sale).
export const stillDue = (S, q, f) => (q.tip.still || q.tip.when)(S, { ...f, food: q.f.food });

// Where a tip's arrow goes on the map you are on: a building's door ({ map, tile }) or yours of a placed kind
// ({ placed }, v315: the first one set down on this map), else nowhere.
export function aimOf(S, aim) {
  if (!aim) return null;
  if (aim.placed) {
    const k = Object.keys(S.placed || {}).find((key) => S.placed[key].kind === aim.placed && parsePlaceKey(key).map === S.map);
    if (!k) return null;
    const { x, y } = parsePlaceKey(k);
    return { tx: x, ty: y };
  }
  if (S.map === aim.map) return doorOf(S.map, aim.tile);
  return aim.route ? exitToward(S.map, aim.map) : null;   // v316: the way there from elsewhere
}

// 207: on a phone the card is a line with Read, which opens the words in a dialog (ui/tips.js). Once read, the line
// goes but the tip's arrow and pulse lead on for the rest of its time.
export function readTip() { if (shown) shown.read = true; return shown; }
export function dismissTip() { shown = null; left = 0; G.tip = null; }

let t = 0;
addUpdater((dt) => {
  const S = me();
  if (!S?.tips || !S.firstWeek?.arrived) return;
  G.tipPulse = shown?.pulse ? { pulse: shown.pulse, food: shown.food } : null;   // v316: kept while the Bag is open, so its Eat button can pulse
  if (G.cut || G.dialog?.you || bossFight(S.map) || hunting(S.map)) { G.tip = null; return; }   // wait, without counting down; 264: nor over a guardian's fight; 457: or the egg hunt
  if ((t -= dt) <= 0) {
    t = 0.3;
    const f = tipFacts(S, last);
    for (const tip of dueTips(S, f)) queue.push({ id: tip.id, tip, f, title: tip.title, aim: tip.aim || null, pulse: tip.pulse || null, food: tip.food?.(S, f) || null });
    last = { ...S.bag };
  }
  if (!shown && queue.length) {
    const q = queue.shift();
    if (!stillDue(S, q, tipFacts(S, last))) return;
    shown = q; left = TIP_SHOW;
    if (!S.tips.includes(shown.id)) S.tips.push(shown.id);   // once: a reload does not show it again
    emit('sfx', 'ui');
  }
  if (shown && (left -= dt) <= 0) dismissTip();
  G.tip = shown && { id: shown.id, title: shown.title, text: shown.tip.text(S, shown.f), read: shown.read, aim: aimOf(S, shown.aim) };
});
// 434: a tip ends with the day: one still up at bedtime was read out the next morning, "Getting late" at 6 am.
on('day:end', () => { dismissTip(); for (let i = queue.length; i--;) if (TIPS.find((x) => x.id === queue[i].id)?.tonight) queue.splice(i, 1); });
on('game:loaded', () => { last = G.S?.bag ? { ...G.S.bag } : null; queue.length = 0; dismissTip(); });

// The tip's arrow, like the guide's, when you are on the map it points into.
addLayer(1001, (c) => { const a = G.tip?.aim; if (a && (!G.view || G.view === G.S)) drawPointer(c, a.tx * T + T / 2, a.ty * T, outward(mapNow(), a.tx, a.ty)); });

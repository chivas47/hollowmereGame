// v287 (roadmap 95a, Nuno: "the goal is occupying the screen and sometimes is over my character"). Two things keep
// the field clear on a phone:
// - Held upright, the goal and your notices move out of the field into #fieldNotes, under the hotbar, in the room
//   above the thumb controls; they go back over the field in any other layout (and with a second farmer in).
//   324: a guardian's panel is too tall for that room: it takes the clock's place (#bossTop) while you fight.
// - Anywhere, the goal and a farmer's notices turn see-through (.dodge) while that farmer stands under them.
// - 207: so do the guide's line and a tip's; notices never cover a phone's field, whatever its size (#phoneNotes).
// - v322 (roadmap 115): with the HUD over the field, so do the clock, meters, menus and hotbar.
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { onPhoneLayout } from '../core/touch.js';
import { addUpdater } from '../core/registry.js';
import { views, past } from '../render/views.js';

const media = typeof matchMedia === 'function' ? matchMedia('(max-width: 600px) and (orientation: portrait)') : null;
const byId = (id) => globalThis.document?.getElementById(id);
const back = {};   // each element's parent over the field (all are placed there by position, so their order is free)
const LINES = ['guide', 'tip', 'goal', 'toast'];

// v287: the room between the hotbar and the d-pad must hold the goal and a notice (ROOM px); short phones (640 px
// tall) have none, so there the notes stay over the field and only turn see-through under your farmer.
// v288 (roadmap 95b): the goal line alone needs GOAL_ROOM, so on a short phone (its HUD made smaller in styles.css)
// it can move under the hotbar while notices stay over the field.
const ROOM = 110, GOAL_ROOM = 40;
function room() {
  const d = globalThis.document?.querySelector('.dpad'), b = globalThis.document?.getElementById('bar');
  return d && b ? d.getBoundingClientRect().top - b.getBoundingClientRect().bottom : 0;
}
// Whether the goal (id 'goal') or the notices ('toast') live under the hotbar now.
export const underBar = (id) => !!media?.matches && !G.P2 && room() >= (id === 'goal' ? GOAL_ROOM : ROOM);
// 324: whether a guardian's panel stands in the clock's place: a phone held upright, playing alone.
export const upright = () => !!media?.matches && !G.P2;
const bossOnTop = () => upright() && !!byId('goal')?.classList.contains('lair');
// 207: any phone, either way up (core/touch.js), playing alone.
export const phone = () => onPhoneLayout() && !G.P2;
// Where each note goes: under the hotbar where there is room; else, on any phone, notices leave the field for
// #phoneNotes (over the clock and menus) and the lines stay over the field.
function homeFor(id) {
  if (bossOnTop() && (id === 'goal' || id === 'toast')) return byId(id === 'goal' ? 'bossTop' : 'phoneNotes');
  if (underBar(id === 'toast' ? 'toast' : 'goal')) return byId('fieldNotes');
  return id === 'toast' && phone() ? byId('phoneNotes') : null;
}
// Where #toast goes back to when a dialog closes (ui/toast.js), or null for its place over the field.
export function notesHome() { const n = homeFor('toast'); return n ? { parent: n, next: null } : null; }

export function placeNotes() {
  const notes = byId('fieldNotes');
  if (!notes) return;
  for (const id of LINES) {
    const el = byId(id);
    if (!el || el.classList.contains('incard')) continue;   // a dialog has the notices for now (ui/toast.js)
    if (!back[id]) back[id] = el.parentElement;
    const to = homeFor(id) || back[id];
    if (el.parentElement !== to) to.append(el);
  }
  const inside = LINES.map(byId).filter((el) => el?.parentElement === notes);   // notices last, under the line
  if (inside.some((el, i) => notes.children[i] !== el)) notes.append(...inside);
}
media?.addEventListener?.('change', placeNotes);
globalThis.addEventListener?.('resize', placeNotes);
on('touch:changed', placeNotes);
on('state:changed', placeNotes);
on('game:loaded', placeNotes);

// The farmer's box on the page (from the feet: 16 px wide, 24 tall) as view v shows them.
function farmerBox(v) {
  const cv = byId('game'); if (!cv) return null;
  const r = cv.getBoundingClientRect(), k = r.width / cv.width, f = v.farmer;
  return { x: r.x + (v.x0 + f.x - v.cam - 8) * k, y: r.y + (f.y - v.camY - 24) * k, w: 16 * k, h: 24 * k };
}
export const overlaps = (a, b) => !!a && !!b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const rectOf = (el) => { const r = el.getBoundingClientRect(); return r.width && r.height ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; };

// 225: how much of the field's right side the clock and meters cover, in world px (field: the canvas on the page, panels:
// their boxes, k: page px per world px). render/views.js lets a room scroll that far out from under them.
export function covered(field, panels, k) {
  const on = panels.filter((p) => overlaps(field, p));
  return on.length ? Math.max(0, Math.ceil((field.x + field.w - Math.min(...on.map((p) => p.x))) / k)) : 0;
}

// 295: a guardian's panel over a farmer (you arrive under it in every mine lair) steps aside instead of fading, up to the
// clock. home: its box where it belongs, boxes: the farmers', limit: how far right it may reach. The x it moves to, or
// null: it stays (nobody is under it, or somebody would be there too, and then it fades).
export function stepAside(home, boxes, limit) {
  if (!home || !boxes.some((b) => overlaps(home, b))) return null;
  const x = limit - home.w;
  return x > home.x && !boxes.some((b) => overlaps({ ...home, x }, b)) ? x : null;
}
let homeX = 0;   // px from the field's edge
function panelAside(goal, boxes) {
  const box = goal.closest('.screen')?.getBoundingClientRect(), at = rectOf(goal);
  if (!goal.classList.contains('lair') || goal.hidden || !box || !at || G.P2) { goal.style.left = ''; return; }
  if (!goal.style.left) homeX = at.x - box.x;
  const home = { ...at, x: box.x + homeX }, clock = rectOf(globalThis.document.querySelector('.game > .clock')), over = clock && overlaps({ x: box.x, y: box.y, w: box.width, h: box.height }, clock);
  const x = stepAside(home, boxes, (over ? clock.x : box.right) - homeX);
  goal.style.left = x === null ? '' : `${Math.round(x - box.x)}px`;
}

const HUD_PANELS = ['.game > .clock', '.game > .meters', '.game > .menubar', '.game > .bottom'];   // v322: the panels that float over the field (children only: the cutscene has a .bottom bar too)
// 440: on a computer a tip's card moves to the foot of the field while at the top it would lie over your farmer or the
// words for Use, and back only when the foot is the worse place, so it does not hop about as you walk. styles.css places
// both (.tip.low); notices make room above it (--tiph).
export const tipLow = (low, atTop, atFoot) => (low ? !atFoot || atTop : atTop && !atFoot);
function placeTip(tip, box) {
  const clear = ['prompt', 'prompt2'].map(byId).filter((el) => el && !el.hidden).map(rectOf).concat(box).filter(Boolean);
  const hit = (low) => { tip.classList.toggle('low', low); const r = rectOf(tip); return clear.some((b) => overlaps(r, b)); };
  const low = tip.classList.contains('low'), atTop = hit(false), atFoot = hit(true);
  tip.classList.toggle('low', tipLow(low, atTop, atFoot));
  tip.closest('.screen')?.style.setProperty('--tiph', `${tip.offsetHeight}px`);
}
let wait = 0, tipUp = false;
addUpdater((dt) => {
  if ((wait -= dt) > 0 || !me() || !globalThis.document) return;
  wait = 0.1;   // ten checks a second is plenty for walking speed
  const boxes = views().map(farmerBox);
  const over = (el, list) => !!el && !el.hidden && el.closest('.screen') && list.some((b) => overlaps(rectOf(el), b));
  const goal = byId('goal'), mine = byId('toast'), theirs = byId('toast2');
  if (goal) panelAside(goal, boxes);
  goal?.classList.toggle('dodge', over(goal, boxes.slice(0, 1)));
  // 207: on a phone the guide's line and a tip's sit at the edge of the field away from you: faded, they could not be read.
  const field = phone() && byId('game')?.getBoundingClientRect(), low = !!field && !!boxes[0] && boxes[0].y + boxes[0].h / 2 < field.y + field.height * 0.5;
  for (const id of ['guide', 'bossLine', ...(phone() ? ['tip'] : [])]) byId(id)?.classList.toggle('low', low);
  const tip = byId('tip'), up = !!tip && !tip.hidden && !phone();
  if (up && !tipUp) tip.classList.remove('low');   // a new card starts at the top
  tipUp = up;
  if (up) placeTip(tip, boxes[0]);
  mine?.classList.toggle('dodge', !!mine && !mine.classList.contains('incard') && [...mine.children].some((c) => over(c, boxes.slice(0, 1))));
  theirs?.classList.toggle('dodge', !!theirs && !theirs.classList.contains('incard') && [...theirs.children].some((c) => over(c, boxes.slice(1, 2))));
  for (const id of ['held2', 'goal2']) { const el = byId(id); el?.classList.toggle('dodge', over(el, boxes.slice(1, 2))); }   // 445, 453: farmer two's own
  const floating = !!globalThis.document.querySelector('.game.over');
  const cv = byId('game'), shown = cv && rectOf(cv);
  past.right = floating && shown ? covered(shown, HUD_PANELS.slice(0, 2).map((s) => globalThis.document.querySelector(s)).map((el) => el && rectOf(el)).filter(Boolean), shown.w / cv.width) : 0;
  for (const sel of HUD_PANELS) {
    const el = globalThis.document.querySelector(sel);
    el?.classList.toggle('dodge', floating && boxes.some((b) => overlaps(rectOf(el), b)));
  }
});

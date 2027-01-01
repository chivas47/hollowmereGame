// Notifications over the field. v112: up to three stack and each fades out on its own, staying longer the
// longer it is; the same message again while it shows keeps it up instead of stacking a copy.
// v133: on a new farm, messages wait until the new game screen and the arrival scene are done, instead of
// covering them (toasts sit above dialogs so a shop can say what you bought).
// v176 (roadmap 75u): with a second farmer in, notices sit over the half of whoever caused them (#toast for
// you, #toast2 for farmer two), so one never covers the other's dialog buttons.
// v186 (polish 76g): on a phone-sized screen one notice shows at a time and the rest wait their turn, each a
// little shorter while others wait, so a morning's notices no longer cover half the field at once.
import { G } from '../core/game.js';
import { on } from '../core/events.js';
import { $ } from './dom.js';
import { fightQuiet } from '../systems/monsters.js';
import { onPhoneLayout, onSmallScreen } from '../core/touch.js';
import { notesHome } from './fieldnotes.js';

const MAX = 3, FADE = 400, QUEUED_STAY = 3200;
const stayFor = (msg) => Math.min(7000, Math.max(2600, 1800 + msg.length * 45));
// v287 (roadmap 95a): phones held sideways too (they are wider than 600 px): three notices covered almost all the field.
const narrow = () => onPhoneLayout() || onSmallScreen();   // core/touch.js
const waiting = { toast: [], toast2: [] };
const liveIn = (box) => [...box.children].filter((c) => !c.classList.contains('out'));

// The next notice waiting, passing over a count (about) that waited so long it may no longer be true.
const COUNT_KEEPS = 2500;
function nextUp(id) {
  let w;
  do w = waiting[id]?.shift(); while (w?.about && Date.now() - w.at > COUNT_KEEPS);
  return w;
}

function retire(t) {
  if (t.classList.contains('out')) return;
  clearTimeout(t.timer);
  t.classList.add('out');
  const id = t.parentElement?.id;
  setTimeout(() => { t.remove(); const next = nextUp(id); if (next) show(next.msg, id, next.about); }, FADE);
}

const held = new Set();
const settling = () => !G.S?.profile || !G.S.firstWeek?.arrived || !!G.cut;   // v244: and while a cutscene plays (shown when it ends)

export const toastBox = () => (G.P2 && G.partnerActing ? 'toast2' : 'toast');
function show(msg, id = toastBox(), about) {
  placeToasts();
  const box = document.getElementById(id);
  document.getElementById('toast').classList.toggle('split', !!G.P2);   // the guide and tips too: below
  // 445: what a notice is about (what you hold now): the newest takes the last one's place instead of joining it
  const live = liveIn(box), last = about && live.find((c) => c.about === about);
  if (last) last.textContent = msg;
  let t = last || live.find((c) => c.textContent === msg);
  if (!t && narrow() && (liveIn(box).length || box.querySelector('.out'))) {   // one at a time: wait for this one to go
    if (about) waiting[id] = waiting[id].filter((w) => w.about !== about);   // 434: the newest count only
    if (!waiting[id].some((w) => w.msg === msg)) waiting[id].push({ msg, about, at: Date.now() });
    const cur = liveIn(box)[0];
    if (cur && !cur.hurried) {   // others are waiting: cut its stay to QUEUED_STAY, never lengthen it
      cur.hurried = true; const left = Math.min(QUEUED_STAY, cur.until - Date.now());
      clearTimeout(cur.timer); cur.timer = setTimeout(() => retire(cur), Math.max(0, left));
    }
    return;
  }
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg; t.about = about;
    box.append(t);
    const up = liveIn(box); up.slice(0, Math.max(0, up.length - MAX)).forEach(retire);
  }
  clearTimeout(t.timer);
  const stay = waiting[id].length ? Math.min(QUEUED_STAY, stayFor(msg)) : stayFor(msg);
  t.until = Date.now() + stay; t.timer = setTimeout(() => retire(t), stay);
}

on('toast', (msg, about) => { if (fightQuiet(msg)) return; if (settling()) held.add(msg); else show(msg, undefined, about); });   // v272 (90a): pickups stay quiet in a fight
on('state:changed', () => { document.querySelector('.screen')?.classList.toggle('two', !!G.P2); if (!G.P2) document.getElementById('toast')?.classList.remove('split'); });   // back to the middle alone; 445: .two keeps the guide and tips, which speak to you, in your half
on('state:changed', () => { if (held.size && !settling()) { held.forEach((m) => show(m)); held.clear(); } });

// v193 (roadmap 76n): while a farmer's dialog is open, their notices sit at the top of its card instead of over
// the field, so a long one never covers the rows of the Bag, a shop or the journal. The whole box moves (its
// queue and timers with it) and goes back over the field when the dialog closes.
const PAIRS = [['toast', 'modal'], ['toast2', 'modal2']];
const home = {};
export function placeToasts() {
  for (const [tid, mid] of PAIRS) {
    const t = document.getElementById(tid), m = document.getElementById(mid);
    if (!t || !m) continue;
    if (!home[tid]) home[tid] = { parent: t.parentElement, next: t.nextSibling };
    const menu = tid === 'toast' && document.getElementById('menu');   // v273 (90b): the menu too, under its header
    const card = !m.hidden ? m.querySelector('.card') : menu && !menu.hidden ? menu.querySelector('.card') : null;
    if (card && t.parentElement !== card) { (card.querySelector('.cardhead') ? card.querySelector('.cardhead').after(t) : card.prepend(t)); t.classList.add('incard'); }
    else if (!card && t.classList.contains('incard')) { const h = (tid === 'toast' && notesHome()) || home[tid]; h.parent.insertBefore(t, h.next); t.classList.remove('incard'); }   // v287: back under the hotbar on an upright phone
  }
}
if (typeof MutationObserver !== 'undefined') {
  const watch = new MutationObserver(placeToasts);
  for (const id of [...PAIRS.map(([, mid]) => mid), 'menu']) { const m = document.getElementById(id); if (m) watch.observe(m, { attributes: true, attributeFilter: ['hidden'] }); }
}

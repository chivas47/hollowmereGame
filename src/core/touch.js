// 333: whether this player plays by touch, decided here and nowhere else. A browser that says its main pointer is a
// mouse can still be a phone (a stylus phone, a mouse left connected, some "desktop site" modes): there the arrows and
// Use were hidden, and nothing could be used. So the browser's word counts, and so does what the player last did: a
// tap brings the touch controls, a mouse click or a key takes them away again. Without a mouse they always show.
// styles.css reads it from classes on <html>, never from pointer or hover queries:
//   touch   plays by touch: the arrows, Use, Special and Whistle show, and messages say what to tap (core/controls.js)
//   phone   a phone's layout: a narrow window, or a touch screen held sideways
import { emit } from './events.js';

const KEY = 'hollowmere-touch';   // for this tab only: the morning's reload (ui/morningUpdate.js) must not take the controls away
const query = (q) => (typeof matchMedia === 'function' ? matchMedia(q) : null);
const mouse = query('(hover: hover) and (pointer: fine)'), narrow = query('(max-width: 600px)'), low = query('(max-height: 600px)'), wide = query('(orientation: landscape)');

// The rules, apart from the browser. last: 'touch' or 'mouse', what the player used last.
export const playsByTouch = (hasMouse, last) => !hasMouse || last === 'touch';
export const phoneLayout = (touch, s) => s.narrow || (touch && s.low && s.wide);
export const smallScreen = (touch, s) => touch && (s.narrow || s.low);

let last = null, touch = false, phone = false;
const size = () => ({ narrow: !!narrow?.matches, low: !!low?.matches, wide: !!wide?.matches });
export const onTouch = () => touch;
export const onPhoneLayout = () => phone;
export const onSmallScreen = () => smallScreen(touch, size());   // the near camera (ui/hudPrefs.js) and shorter notices (ui/toast.js)

function update() {
  const t = !!mouse && playsByTouch(mouse.matches, last), p = phoneLayout(t, size()), html = globalThis.document?.documentElement;
  html?.classList.toggle('touch', t);
  html?.classList.toggle('phone', p);
  const moved = t !== touch || p !== phone;
  touch = t; phone = p;
  if (moved) emit('touch:changed', t);
}
function used(kind) {
  if (kind === last) return;
  last = kind;
  try { sessionStorage.setItem(KEY, kind); } catch (e) { /* storage unavailable */ }
  update();
}

if (globalThis.document && mouse) {
  try { last = sessionStorage.getItem(KEY); } catch (e) { /* storage unavailable */ }
  let kind = null;
  addEventListener('pointerdown', (e) => { kind = e.pointerType === 'mouse' ? 'mouse' : 'touch'; }, true);
  // Only once the tap is over: the layout must not move under a finger still pressing a button or a tile.
  addEventListener('click', () => { const k = kind; kind = null; if (k) setTimeout(() => used(k)); }, true);
  // A phone's own keyboard types into a field, and sends keys with no code: neither is a real keyboard.
  addEventListener('keydown', (e) => { if (e.isTrusted && e.code && !e.target.closest?.('input,textarea,select')) used('mouse'); }, true);
  for (const q of [mouse, narrow, low, wide]) q.addEventListener?.('change', update);
  update();
}

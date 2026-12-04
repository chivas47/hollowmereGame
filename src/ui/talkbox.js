// 134b (Nuno's call: keep the talk box, add a portrait, typing and voice): what a neighbour says types out letter by
// letter in step with their babble voice (audio/babble.js), beside a portrait drawn from their own look (the person
// sprite's head and shoulders, large, in today's clothes). Pressing Space, Enter, the pad's A or any key, or clicking
// the words, shows the rest at once; the next press then works the buttons as before. A click with the mouse on a
// button always works the button. The voice stops whenever the dialog's words go away.
import { drawPerson } from '../render/sprites.js';
import { timeline, speak, voiceOf } from '../audio/babble.js';
import { onDialogEnd } from './modal.js';

const PORTRAIT = { x: -7, y: -19, w: 14, h: 14 };   // from the feet: the hat's top down to the shoulders

// Draws a neighbour's portrait into a canvas PORTRAIT.w x PORTRAIT.h (CSS scales it up, pixelated).
export function drawPortrait(canvas, look) {
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, canvas.width, canvas.height);
  drawPerson(c, -PORTRAIT.x, -PORTRAIT.y, 'down', false, 0, look);
}
export const portraitSize = () => [PORTRAIT.w, PORTRAIT.h];

let current = null;   // { finish() } while words are typing
export const typing = () => !!current;
export function finishTyping() { current?.finish(); }

// Types text into el (as text, never HTML) in the voice of neighbour id. mood: 'happy', 'glum' or null. A
// following .unsaid element holds the rest of the words unseen, so the box keeps its size while they type.
export function typeOut(el, text, id, mood = null) {
  finishTyping();
  const times = timeline(text, voiceOf(id), mood), chars = [...text], voice = speak(id, text, mood), start = performance.now();
  const rest = el.nextElementSibling?.classList.contains('unsaid') ? el.nextElementSibling : null;
  const show = (n) => { el.textContent = chars.slice(0, n).join(''); if (rest) rest.textContent = chars.slice(n).join(''); };
  let shown = 0, frame = 0;
  show(0);
  el.classList.add('typing');
  const done = () => {
    cancelAnimationFrame(frame); voice.stop();
    show(chars.length); el.classList.remove('typing');
    if (current === me) current = null;
  };
  const me = { finish: done };
  current = me;
  const tick = () => {
    const t = (performance.now() - start) / 1000;
    while (shown < chars.length && times[shown] <= t) shown++;
    show(shown);
    if (shown >= chars.length) { done(); return; }
    frame = requestAnimationFrame(tick);
  };
  tick();
  return me;
}

onDialogEnd(finishTyping);

// While words type: a keyboard or pad press of a dialog button (a click with no pointer, detail 0) shows the words
// instead of pressing it; any other key does too. Escape still closes.
if (typeof addEventListener === 'function') {
  addEventListener('click', (e) => {
    if (!current || e.detail !== 0 || !e.target.closest?.('#mact')) return;
    e.preventDefault(); e.stopImmediatePropagation(); finishTyping();
  }, true);
  addEventListener('keydown', (e) => {
    if (!current || ['Space', 'Enter', 'NumpadEnter', 'Escape', 'Tab'].includes(e.code) || e.repeat) return;
    finishTyping();
  }, true);
  addEventListener('pointerdown', (e) => { if (current && e.target.closest?.('.said')) finishTyping(); }, true);
}

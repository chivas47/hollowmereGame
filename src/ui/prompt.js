// v112: the Use prompt. Above the tile you face, what Use will do there ("Space Talk to Mara", with the key Use is bound to), from the prompts
// systems register (core/registry.js addPrompt). On touch screens the Use button takes the verb instead of a key.
// v139: in split screen each prompt sits in its farmer's half, where that half's camera shows the tile.
// v131: the second farmer's own, over the tile they face (systems/partner.js partnerPrompt).
// 184a: over the head of a neighbour you face, and under the tile when above it would cover your own farmer
// (ui/promptSpot.js).
import { G, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { addUpdater, promptFor } from '../core/registry.js';
import { on } from '../core/events.js';
import { keyName } from '../core/controls.js';
import { PAD_LABELS } from '../data/gamepad.js';
import { usingPad } from './gamepad.js';
import { slotKind } from '../data/hotbar.js';
import { sizeOf } from '../data/maps.js';
import { facing, tileAt } from '../systems/world.js';
import { partnerPrompt } from '../systems/partner.js';
import { hud } from './hudPrefs.js';
import { views, onScreen, screen } from '../render/views.js';
import { NPCRT } from '../systems/npcs.js';
import { TOP } from '../render/anchors.js';
import { promptSpot } from './promptSpot.js';
import { $ } from './dom.js';

const touch = matchMedia('(pointer:coarse)');
let shown = null, shown2 = null, wait = 0;

// The top of a neighbour whose feet are on tile tx, ty of map, as drawn (world y), or null; MARK above the frame
// keeps their talk bubble or emote clear too (render/sprites.js drawBubble, drawEmote: 6 to 8 px over TOP).
const MARK = 8;
function figureTop(map, tx, ty) {
  const n = NPCRT.find((r) => r.visible && r.map === map && Math.floor(r.x / T) === tx && Math.floor(r.y / T) === ty);
  return n ? n.y + TOP - MARK : null;
}

// Puts a prompt by tile tx, ty as view v shows it (ui/promptSpot.js says above or below); hidden if that half cannot.
function place(el, v, tx, ty, html) {
  if (!html || !onScreen(v, (tx + 0.5) * T, ty * T)) { el.hidden = true; return; }   // v156: through the camera, both ways
  el.innerHTML = html;
  el.hidden = false;
  const box = el.offsetParent, k = box ? screen.w / box.clientWidth : 0;   // world px per page px
  const spot = promptSpot({ tx, ty, figTop: figureTop(v.map, tx, ty), farmer: v.farmer, w: el.offsetWidth * k, h: el.offsetHeight * k,
    view: { top: v.camY, bottom: v.camY + v.h } });
  el.style.left = `${(v.x0 + spot.x - v.cam) / screen.w * 100}%`;
  el.style.top = `${(spot.y - v.camY) / screen.h * 100}%`;
  el.classList.toggle('below', spot.below);
}

function update() {
  const { tx, ty } = G.target || facing();   // v306: the tile Use would reach (systems/reach.js)
  const size = sizeOf(me().map), inside = tx >= 0 && ty >= 0 && tx < size.w && ty < size.h, on = hud.prompts && hud.mode !== 'hidden' && !G.siting;
  const text = inside && on
    ? promptFor({ tx, ty, tile: tileAt(tx, ty), mapId: me().map, item: slotKind(me()) }) : null;
  const useKey = usingPad() ? PAD_LABELS.use : keyName('use');   // v126: the pad's A once a controller is in use
  const [mine, theirs] = views(), where = (v, x, y) => `${figureTop(v?.map, x, y)}|${Math.floor((v?.farmer.x || 0) / T)},${Math.floor((v?.farmer.y || 0) / T)}`;   // 184a: who stands there, where you stand
  const key = text && `${text}|${tx},${ty}|${touch.matches}|${useKey}|${mine.cam},${mine.camY}|${where(mine, tx, ty)}`;
  const p2 = on && theirs ? partnerPrompt() : null, key2 = p2?.text && `${p2.text}|${p2.tx},${p2.ty}|${theirs?.cam},${theirs?.camY}|${where(theirs, p2.tx, p2.ty)}`;   // v131: the second farmer's, always A; none while a scene has the whole screen (201)
  if (key2 !== shown2) { shown2 = key2; place($('#prompt2'), theirs, p2?.tx, p2?.ty, key2 && `<kbd>${PAD_LABELS.use}</kbd> ${p2.text}`); }
  if (key === shown) return;
  shown = key;
  $('#use').textContent = text && touch.matches ? text.split(' ')[0] : 'Use';
  place($('#prompt'), mine, tx, ty, text && (touch.matches ? text : `<kbd>${useKey}</kbd> ${text}`));
}

addUpdater((dt) => { wait -= dt; if (wait > 0) return; wait = 0.1; update(); });
for (const ev of ['map:changed', 'hud:prefs', 'state:changed']) on(ev, () => { wait = 0; });

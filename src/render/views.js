// v139 (item 73d): split screen. With a second farmer in, the screen splits into two halves side by side, you on
// the left and them on the right; each half shows its farmer's map through a camera that follows them across
// the part of the map the half cannot show. Alone, one view covers the whole screen.
// v156 (roadmap 75g): the camera moves both ways and over each farmer's own map, so a map larger than the screen
// (W x H tiles) scrolls with them and stops at its edges. A map the size of the screen draws exactly as before.
import { G } from '../core/game.js';
import { T, W, H } from '../core/constants.js';
import { MAPS, sizeOf } from '../data/maps.js';
import { CAMERAS } from '../data/camera.js';

// v289 (roadmap 95d): the screen's size in world px follows the Camera setting (data/camera.js); far is 24 x 16 tiles.
// setCamera resizes the game canvas to match; the page keeps its size, so a near camera draws every tile bigger.
export const screen = { w: W * T, h: H * T, kind: 'far' };
export function setCamera(kind) {
  const c = CAMERAS[kind] || CAMERAS.far;
  Object.assign(screen, { w: c.cols * T, h: c.rows * T, kind: CAMERAS[kind] ? kind : 'far' });
  const cv = globalThis.document?.getElementById('game');
  if (cv && (cv.width !== screen.w || cv.height !== screen.h)) { cv.width = screen.w; cv.height = screen.h; }
}

// Where a camera of width `view` sits over a world `world` wide to keep `x` centred, held inside the world.
// A world narrower than the view is centred in it.
// past: how far beyond the world's right edge it may go as x nears it (225).
export function camera(x, view, world, past = 0) {
  const from = world <= view ? (world - view) / 2 : 0, to = Math.max(from, world - view) + past;
  return Math.round(Math.max(from, Math.min(to, x - view / 2)));
}

// 225: with the HUD over the field, the clock and meters hide a room's top right corner, and a room the size of the
// screen could not scroll out from under them. Indoors the camera now goes this far (world px) past the right wall as
// you walk that way. Set from the panels' place on the page (ui/fieldnotes.js); 0 when nothing covers the field.
export const past = { right: 0 };
const pastOf = (map, x0, w) => (!G.cut && MAPS[map]?.base === 'house' && x0 + w >= screen.w ? past.right : 0);

function viewOf(who, farmer, x0, w) {
  const at = (who === 'you' && G.cut?.cam) || farmer;   // v240: a cutscene holds the camera (systems/cutscene.js)
  const map = farmer.map || G.S.map, s = sizeOf(map), cam = camera(at.x, w, s.w * T, pastOf(map, x0, w)), camY = camera(at.y, screen.h, s.h * T);
  return { who, farmer, map, x0, w, h: screen.h, cam, camY };
}

// The views on screen: { who: 'you' | 'p2', farmer, map (the map it shows), x0 (left edge on screen), w, h, cam and camY (the world point
// at the view's top left) }.
export function views() {
  if (!G.P2 || G.cut) return [viewOf('you', G.S, 0, screen.w)];   // v240: a cutscene fills the screen
  const w = screen.w / 2;
  return [viewOf('you', G.S, 0, w), viewOf('p2', G.P2, w, w)];
}

// The world rectangle being drawn (the view a frame is drawing, else yours), for layers that cover the screen:
// the light of the hour, rain, the mine's dark.
export function visible() {
  const v = G.drawing || views()[0];
  return { x: v.cam, y: v.camY, w: v.w, h: v.h };
}

// 364: what several systems ask while a view draws (what is placed on its map, what clutter is in sight), worked out by the
// first and shared by the rest. Kept for that one drawing only (each view of each frame is a new one: render/renderer.js),
// so nothing has to say when it changed and it is never out of date. Outside a drawing it is worked out at each call.
export function perView(fn) {
  let of = null, value;
  return () => {
    if (!G.drawing) return fn();
    if (of !== G.drawing) { value = fn(); of = G.drawing; }
    return value;
  };
}

// 307: whether a box (world px) shows in the view being drawn. Whatever a map holds many of (people, clutter, grass, water)
// asks this before it is gathered or drawn, so a large map costs what is on screen, not what is on the map.
export function inSight(x0, y0, x1, y1) {
  const v = G.drawing || views()[0];
  return x1 > v.cam && x0 < v.cam + v.w && y1 > v.camY && y0 < v.camY + v.h;
}

// A world point seen in view v, as a fraction of the screen (0 to 1 across and down), or null outside that view.
export function onScreen(v, px, py) {
  const sx = px - v.cam, sy = py - v.camY;
  if (sx < 0 || sx > v.w || sy < 0 || sy > v.h) return null;
  return { x: (v.x0 + sx) / screen.w, y: sy / screen.h };
}

// The world point under a screen fraction (fx, fy), and which view it falls in.
export function toWorld(fx, fy) {
  const sx = fx * screen.w, list = views(), v = list.find((o) => sx >= o.x0 && sx < o.x0 + o.w) || list[0];
  return { v, x: sx - v.x0 + v.cam, y: fy * screen.h + v.camY };
}

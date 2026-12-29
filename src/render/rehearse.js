// 363: a map's first frame, drawn once out of sight while the screen is dimmed. Whatever a frame draws for the first time
// it also makes for the first time (tinted sheets, stamps, strips, cards), and all of it landed in the one frame you
// arrive in: a quarter of a second at home on a phone. Everything on the map is drawn here first, a thing at a time
// (core/slices.js), by the same functions the frame uses, so new art needs no list of its own. Once a map and season: what
// it made is kept after that, and walking home again waits for nothing.
import { G } from '../core/game.js';
import { on } from '../core/events.js';
import { drawEntities, entitySteps, layerSteps } from '../core/registry.js';
import { onSheet } from './sheets.js';

const done = new Set();
const forget = () => done.clear();
onSheet(forget); on('game:loaded', forget); on('game:reset', forget);

// key: the map as it looks now. G.drawing is the view being drawn, a fresh one each time this is taken up again.
export function* rehearse(key) {
  if (done.has(key) || typeof document === 'undefined') return;
  const { cam, camY, w, h } = G.drawing, cv = Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
  const c = cv.getContext('2d', { alpha: false }), entities = yield* entitySteps();
  const steps = (function* () {
    yield* layerSteps(c, 0, 49);
    for (const e of entities) { drawEntities(c, [e]); yield; }
    yield* layerSteps(c, 50, 1999);
  })();
  c.imageSmoothingEnabled = false; c.translate(-cam, -camY);
  for (;;) {
    G.drawing.entities = entities;   // the shadows ask for them
    c.save();
    try { if (steps.next().done) break; } finally { c.restore(); }
    yield;
  }
  cv.width = cv.height = 0;   // its memory back at once
  done.add(key);
}

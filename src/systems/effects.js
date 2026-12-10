// Short visual feedback when a tool is used. v74: the player also swings the tool (systems/animation.js).
import { G } from '../core/game.js';
import { T } from '../core/constants.js';
import { emit } from '../core/events.js';
import { addUpdater, addLayer } from '../core/registry.js';
import { drawSwing } from '../render/sprites.js';
import { playAnim } from './animation.js';
import { defer } from '../core/landing.js';
import { mover } from './world.js';
import { asFarmer } from './partner.js';

// Swings tool kind at a tile. v425: then, the swing's outcome (what it does to the world), runs as the tool lands
// (core/landing.js), in the hands of whoever swung: farmer two's through asFarmer, as their Use was.
export function swingAt(tx, ty, kind, then = null) {
  G.swing = { tx, ty, kind, t: 0.3 }; emit('sfx', kind);
  const who = mover(), land = then && defer(who, who === 'p2' ? () => asFarmer('p2', then) : then);
  playAnim(kind, { at: { x: tx * T + 8, y: ty * T + 10 }, land });
}

addUpdater((dt) => {
  if (!G.swing) return;
  G.swing.t -= dt;
  if (G.swing.t <= 0) G.swing = null;
});

addLayer(60, (c) => { if (G.swing) drawSwing(c, G.swing); });

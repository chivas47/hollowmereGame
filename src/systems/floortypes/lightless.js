// v380 (roadmap 121d; v379): a lightless floor (the Bone Crypts). No ladder rock; light `need` braziers (or all the
// floor has) and their light finds the way down by the last of them, with a chest.
import { G, mapNow } from '../../core/game.js';
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { CRYPT, BANDS } from '../../data/hollow.js';
import { MINE } from '../mine.js';
import { defineFloor } from '../floorTypes.js';
import { state, grid, finish } from '../floorKit.js';

const need = () => Math.min(FLOORS.lightless.need, state().braziers || FLOORS.lightless.need);
const lit = () => { const out = []; grid().forEach((row, y) => row.forEach((t, x) => { if (t === CRYPT.lit) out.push([x, y]); })); return out; };
defineFloor('lightless', {
  onFloor() {
    state().braziers = grid().flat().filter((t) => t === CRYPT.brazier).length;
    MINE.dark = MINE.dark || BANDS.find((b) => b.dark).dark;   // the crypts' own dark
  },
  update() {
    if (MINE.exits.length || mapNow() !== 'mine') return;
    const on = lit();
    if (on.length < need()) return;
    finish(...on[on.length - 1], 'The braziers roar up together, and their light finds a ladder in the dark!');
  },
  ready: () => state().braziers > 0,
  goal: () => `Light the braziers: ${lit().length} of ${need()} lit.`,
  icon: (c, x, y) => { r(c, x - 2, y + 1, 4, 2, '#5a544c'); r(c, x - 1, y - 2, 2, 3, '#e9862a'); r(c, x, y - 3, 1, 1, '#ffd98a'); },   // a brazier
});

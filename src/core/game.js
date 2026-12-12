// Shared runtime object. G.S is the saved state; everything else is per-session.
export const G = {
  S: null,          // saved game state (see state.js)
  keys: {},         // held directions
  paused: false,    // true while a dialog is open
  lock: false,      // true while a minigame holds the player in place (fishing)
  fishing: null,    // current fishing attempt, see systems/fishing.js
  hurtT: 0,         // seconds of invulnerability left after being hit
  graceT: 0,        // seconds of grace after a cutscene: no harm to either farmer, no blink (systems/health.js)
  talking: null,    // id of the NPC in conversation
  swing: null,      // current tool effect {tx, ty, kind, t}
  anim: null,       // v74: the player's current action pose (systems/animation.js)
  fx: { parts: [], floats: [], pickups: [] },   // v74: particles, labels and flying pickups
  view: null,       // v139: while the renderer draws a view, the farmer it follows (render/views.js)
  drawing: null,    // the view being drawn, with its map (render/views.js); null outside a draw
  dialog: { you: false, p2: false },   // v144: whose dialog is open (ui/modal.js; one each in two-player)
  shake: null,      // v74: screen shake {mag, t}
  bounce: 0,        // v74: the little hop when a pickup lands
  moving: false,
  walkT: 0,
  clockAcc: 0,
};

// 176: the map in play. While a view draws, the map that view shows (the second farmer's half may show another
// map than yours); otherwise your map. Draw code and the rules it shares read the map with this, never G.S.map:
// G.S.map is your own map, always, and nothing swaps it to draw.
export const mapNow = () => G.drawing?.map ?? G.S?.map;


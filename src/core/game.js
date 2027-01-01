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
  // anim: the acting farmer's action pose (systems/animation.js), defined below
  partnerActing: false,   // v130: farmer two is acting (systems/partner.js asPartner); see me() below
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

// 178: who is acting. One save holds both farmers: your place (map, x, y, dir, slot) and your own stats (OWN_STATS)
// at its root, farmer two's place in G.P2 and their stats in G.S.partner; everything else (gold, the bag, tools,
// the farm) is shared. me() is the acting farmer seen through the save: G.S itself for you, and while farmer two acts
// (actAs, systems/partner.js asFarmer) a view of G.S whose place and own stats are theirs. Nothing is moved or
// swapped, so a save, a cache or an error mid-action always finds each farmer's own values where they belong.
// Code that acts (tools, talk, harm, skills, dialogs) reads and writes the actor's place and stats through me();
// G.S.<one of those> means you, whoever acts (tests/actor.test.mjs keeps it so).
export const PLACE = ['map', 'x', 'y', 'dir', 'slot'];
export const OWN_STATS = ['skills', 'professions', 'energyBonus', 'maxEnergy', 'maxHp', 'energy', 'hp', 'sanity', 'seedSel', 'kitSel'];   // v332; 138e: sanity; 442: what their seed and kit slots hold
const PLACED = new Set(PLACE), OWNED = new Set(OWN_STATS);
let self = null;
export const me = () => self || G.S;
// fn as a farmer whose place is in `place` (G.P2, or G.S: their stats alone) and own stats in `stats`; nested calls
// for the same farmer run as they are.
export function actAs(place, stats, fn) {
  const was = self, S = G.S;
  self = new Proxy(S, {
    get: (t, k) => (PLACED.has(k) ? place[k] : OWNED.has(k) ? stats[k] : t[k]),
    set: (t, k, v) => { if (PLACED.has(k)) place[k] = v; else if (OWNED.has(k)) stats[k] = v; else t[k] = v; return true; },
  });
  try { return fn(); } finally { self = was; }
}
// The acting farmer's action pose: yours on G, farmer two's on G.P2 while they act.
let anim = null;
Object.defineProperty(G, 'anim', {
  enumerable: true,
  get: () => (G.partnerActing && G.P2 ? G.P2.anim : anim),
  set: (v) => { if (G.partnerActing && G.P2) G.P2.anim = v; else anim = v; },
});

// 176: the map in play. While a view draws, the map that view shows (the second farmer's half may show another
// map than yours); otherwise the acting farmer's (178). Draw code and the rules it shares read the map with this:
// G.S.map is your own map, always, and nothing swaps it.
export const mapNow = () => G.drawing?.map ?? me()?.map;

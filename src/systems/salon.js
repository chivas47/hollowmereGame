// 180i: Esme's mirror (data/salon.js). Talk to the mirror in her cottage while she is home and the new game screen's
// look and face tabs open on your own look (ui/creation.js openSalon); keep the change for SALON.cost, once a visit,
// or leave as you came for nothing. Style cards from festival stalls (G.S.looksOwned) open the locked hairstyles.
import { G, me, lookOwner } from '../core/game.js';
import { on, emit, notify, changed } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { piecesOf } from '../data/interiors.js';
import { NPCS } from '../data/npcs.js';
import { SALON, LOCKED_HAIR, lookKey } from '../data/salon.js';
import { HAIR_STYLES } from '../data/people.js';
import { NPCRT } from './npcs.js';
import { fmtGold } from '../core/format.js';

// Whether a hairstyle is yours to pick: every style but the locked ones, and those once you hold the card.
export const hairOpen = (k, S = me()) => !!HAIR_STYLES[k] && (!LOCKED_HAIR.includes(k) || !!S?.looksOwned?.includes(lookKey('hair', k)));
// The styles the new game screen and Randomise may use (no cards yet).
export const startingHair = () => Object.keys(HAIR_STYLES).filter((k) => !LOCKED_HAIR.includes(k));

// Two looks the same (the parts the mirror changes: everything in the look).
export const sameLook = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Keep a new look from the mirror: SALON.cost, unless nothing changed (then free). A locked style needs its card.
// Returns 'same', 'poor', 'locked' or 'done'.
export function keepLook(S, look) {
  const own = lookOwner(S), old = own.look;   // 447: farmer two at the mirror keeps their own
  if (sameLook(old, look)) return 'same';
  if (look.hairStyle !== old.hairStyle && !hairOpen(look.hairStyle, S)) return 'locked';
  if (S.gold < SALON.cost) return 'poor';
  pay(SALON.cost);
  own.look = structuredClone(look);
  return 'done';
}

// Whether Esme is at home, where her mirror is.
const esmeHome = (mapId) => NPCRT.some((n) => n.id === SALON.who && n.visible && n.map === mapId);
const who = () => NPCS.find((d) => d.id === SALON.who)?.name || 'Esme';

addInteraction(USE.fixture, ({ tx, ty, mapId }) => {
  const m = MAPS[mapId];
  if (m?.plan !== SALON.who) return false;
  const p = piecesOf(SALON.who).find((q) => q.salon && tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h);
  if (!p) return false;
  if (!esmeHome(mapId)) { notify(`${who()}'s mirror. She does hair and faces here when she is home.`); return true; }
  emit('ui:salon');
  return true;
});

on('game:loaded', () => {   // only cards that are cards
  const S = G.S;
  if (S) S.looksOwned = [...new Set(Array.isArray(S.looksOwned) ? S.looksOwned : [])].filter((k) => typeof k === 'string' && LOCKED_HAIR.some((h) => k === lookKey('hair', h)));
});
export const SALON_TEXT = { done: () => `${who()} steps back. "There. That is you." (${fmtGold(SALON.cost)})`, same: () => `${who()} shrugs. "No change, no charge."`,
  poor: () => `"${fmtGold(SALON.cost)} for a visit," ${who()} says. "Come back with it."`, locked: () => `"I need the style card for that one," ${who()} says.` };
export function finishSalon(look) {
  const r = keepLook(me(), look);
  notify(SALON_TEXT[r]());
  if (r === 'done') changed();
  return r;
}

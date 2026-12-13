// 180h: your face (data/bodyLanguage.js FACES, PLAYER_FACES): happy, sad or surprised for a moment after something
// happens to you, drawn by systems/player.js (render/bodyLanguage.js drawFace). Looks only, nothing saved.
// Neighbours' faces come from their emotes (EMOTE_FACE), so they need no state here.
import { FACES, PLAYER_FACES } from '../data/bodyLanguage.js';
import { FISH } from '../data/fish.js';
import { on } from '../core/events.js';
import { addUpdater } from '../core/registry.js';

const faces = new Map();   // who -> { kind, t, dur }

// Show a face on someone for its FACES duration; a new one replaces the last.
export function showFace(who, kind) {
  if (!FACES[kind]) return false;
  faces.set(who, { kind, t: 0, dur: FACES[kind].dur });
  return true;
}
// The face showing now: { kind, k } (k from 0 to 1 through it), or null.
export function faceOf(who) {
  const f = faces.get(who);
  return f ? { kind: f.kind, k: f.t / f.dur } : null;
}
export function tickFaces(dt) {
  for (const [who, f] of faces) if ((f.t += dt) >= f.dur) faces.delete(who);
}
export const clearFaces = () => faces.clear();

// The face an event brings you, or null. name: the event; data: what came with it.
export function faceFor(name, data) {
  if (name === 'fish:landed') return FISH[data?.fish]?.legendary ? PLAYER_FACES.legendary : null;
  if (name === 'gift:given') return data?.kind === 'hated' ? PLAYER_FACES.hated : null;
  return PLAYER_FACES[name] || null;
}

const YOU = 'player';
for (const name of ['skill:level', 'quest:done', 'order:done', 'challenge:done', 'monster:wake', 'player:fainted', 'fish:landed', 'gift:given'])
  on(name, (data) => { const k = faceFor(name, data); if (k) showFace(YOU, k); });
on('game:loaded', clearFaces);
addUpdater(tickFaces);

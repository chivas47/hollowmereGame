// v425: what a tool does to the world happens as it lands, not on the press. A system validates the press and spends
// its energy at once (a refusal is a message, never a swing), then hands the outcome (soil tilled, a rock broken, a
// tree felled) to swingAt (systems/effects.js), which keeps it here until the swing reaches contact
// (render/animation.js contactAt, run by systems/animation.js stepAnim).
// One landing waits per farmer ('you' or 'p2'). It never gets lost and never lands in a world that moved on: a new
// landing settles the one before it, and leaving a map (systems/world.js placePlayer), rebuilding a mine floor and
// the night (systems/days.js sleep) settle the farmer acting first. A landing also checks its target is still there
// (the other farmer may have broken that rock meanwhile). Loading or starting a game drops what waits: it belonged to
// the world being replaced.
import { on } from './events.js';

const waiting = { you: null, p2: null };

// Keeps fn as who's landing (after settling theirs before) and returns the ticket a swing carries to contact.
export function defer(who, fn) {
  settle(who);
  return (waiting[who] = { who, fn });
}
// Lands ticket if it is still the one waiting (a settle may have landed it already).
export function land(ticket) {
  if (!ticket || waiting[ticket.who] !== ticket) return;
  waiting[ticket.who] = null;
  ticket.fn();
}
// Lands whatever who has waiting, now.
export const settle = (who) => land(waiting[who]);
export const waitingFor = (who) => !!waiting[who];

// Forgets what waits, unlanded (a new world replaces the one it was swung in).
export function dropLandings() { waiting.you = waiting.p2 = null; }
on('game:loaded', dropLandings);
on('game:reset', dropLandings);

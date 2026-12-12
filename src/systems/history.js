// Roadmap 144: the history behind the artifacts (data/history.js). The donation that completes an era queues Aldous's
// scene for it (it plays once the museum's dialog closes, where you stand); an era an older farm had already completed
// plays on its next visit to the museum, one a visit. Nothing saved of its own: an era is complete when its artifacts
// are donated (G.S.museum.donated) and its scene seen when G.S.cutscenes has it.
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { ERAS } from '../data/history.js';
import { playCutscene, seen } from './cutscene.js';

export const eraDone = (era, S = me()) => era.items.every((k) => S.museum.donated.includes(k));
// The first complete era whose scene has not been seen, or null.
export const eraDue = (S = me()) => ERAS.find((e) => eraDone(e, S) && !seen(e.scene, S)) || null;

on('donated', (k) => { const era = ERAS.find((e) => e.items.includes(k)); if (era && eraDone(era)) playCutscene(era.scene); });
on('venue:entered', (id) => { if (id !== 'museum' || G.cut) return; const e = eraDue(); if (e) playCutscene(e.scene); });

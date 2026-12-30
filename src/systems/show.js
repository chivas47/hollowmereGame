// Roadmap 146: the Grange Fair's livestock class (data/temperament.js SHOW). While the fair is open you may show one of
// your coop or barn animals, once a year; the judges score its friendship, whether it was petted today and its manner.
// The entry is kept with the festival entries (G.S.festivals['grangefair-show-<year>']), so nothing new is saved.
import { G, me } from '../core/game.js';
import { changed, emit } from '../core/events.js';
import { today } from '../core/time.js';
import { SHOW } from '../data/temperament.js';
import { festivalOn, openAt } from '../data/festivals.js';
import { temperOf, kindOf, animalDef } from './livestock.js';

const showKey = () => `grangefair-show-${today().year}`;
export const showEntry = (S = me()) => S.festivals[showKey()] || null;
// Whether the class is open now: the Grange Fair, during its hours.
export const showOpen = () => { const f = festivalOn(today()); return f?.key === 'grangefair' && openAt(f, G.S.time); };
// Every animal you could show: { home, i, a }.
export const showable = (S = me()) => [...S.chickens.map((a, i) => ({ home: 'coop', i, a })), ...S.animals.map((a, i) => ({ home: 'barn', i, a }))];
export const showScore = (a, S = me()) => Math.max(0, Math.floor(Math.min(1000, a.love || 0) / 10) + (a.pet === S.day ? SHOW.petted : 0) + (SHOW.manner[temperOf(a)] || 0));
export const showRank = (score) => SHOW.ranks.find((r) => score >= r.min);
// 147: your animals as the neighbours know them (systems/topics.js): { name, kind, temper }.
export const talkedOfAnimals = (S = me()) => showable(S).map(({ a }) => ({ name: a.name, kind: animalDef(kindOf(a))?.name.toLowerCase() || 'animal', temper: temperOf(a) }));

// Shows the animal at index i of a home ('coop' or 'barn'). Returns { score, rank, name }, or null if it cannot.
export function enterShow(home, i) {
  const S = me(), a = (home === 'coop' ? S.chickens : S.animals)[i];
  if (!a || !showOpen() || showEntry(S)) return null;
  const score = showScore(a, S), rank = showRank(score);
  S.gold += rank.gold;
  S.festivals[showKey()] = { name: a.name, score, rank: rank.label, gold: rank.gold };
  emit('show:entered', { name: a.name, kind: animalDef(kindOf(a))?.name.toLowerCase() || 'animal', rank: rank.key });   // 147: tomorrow's news
  changed();
  return { score, rank, name: a.name };
}

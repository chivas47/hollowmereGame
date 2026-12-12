// Roadmap 143: the valley remembers (data/valley.js). Each morning the milestones you have reached are written into
// G.S.valley.got (id -> the day it was noticed); a new one joins yesterday's news, so the neighbours talk of it today,
// and after a week it is something they remember now and then (systems/topics.js). Festival top prizes are counted
// here from this version on (wins); 148: so is a Best in show at the Grange Fair's livestock class, one win a day at
// most. A guardian you have beaten (G.S.slain) is carved by Aurel and left in your kit the
// next morning, once each (carved).
// A save from before has nothing in got: its first check (seeded false) writes what it has already reached as day 0,
// with no news, so an old farm is not greeted by a week of congratulations. Its beaten guardians are still carved.
import { G, me } from '../core/game.js';
import { on, notify, changed } from '../core/events.js';
import { SKILLS, levelFor } from '../data/skills.js';
import { NPCS } from '../data/npcs.js';
import { MUSEUM_ITEMS } from '../data/museum.js';
import { MONSTERS } from '../data/monsters.js';
import { VALLEY, MILESTONES, BOSSES, CARVED, statueKey } from '../data/valley.js';
import { yesterday } from './news.js';

export const freshValley = () => ({ got: {}, carved: [], wins: 0, winDay: 0, seeded: false });

// What the milestones are judged on, from the save alone (pure, for tests and old saves).
export function facts(S) {
  const lv = Object.keys(SKILLS).filter((k) => levelFor(S.skills?.[k] || 0) >= 10);
  return {
    slain: S.slain || {}, earned: S.earned || 0, donated: S.museum?.donated?.length || 0, museumAll: MUSEUM_ITEMS.length,
    wins: S.valley?.wins || 0, spouse: S.spouse || null, children: S.children?.length || 0,
    orders: S.orders?.done || 0, restored: !!S.restore?.done, rival: !!S.restore?.rival, skills10: lv.length, skill: lv[0] || null,
  };
}

// The milestones reached but not yet written down, in MILESTONES order.
export const newlyMet = (S) => { const f = facts(S); return MILESTONES.filter((m) => !(m.id in S.valley.got) && m.test(f)).map((m) => m.id); };

// The morning's check. Returns the ids written today (for tests).
export function checkValley(S = me()) {
  const v = S.valley, y = yesterday(S);
  if ((y?.won || y?.show?.rank === 'best') && v.winDay !== S.day) { v.wins++; v.winDay = S.day; }   // 148: a Best in show is a win too, one a day at most
  const ids = newlyMet(S);
  const day = v.seeded ? S.day : 0;
  for (const id of ids) v.got[id] = day;
  if (v.seeded && ids.length && y) y.milestones = [...(y.milestones || []), ...ids];
  v.seeded = true;
  carve(S);
  if (ids.length) changed();
  return ids;
}

// Aurel's statues: one for each guardian beaten and not yet carved.
export function carve(S = me()) {
  const due = BOSSES.filter((k) => (S.slain?.[k] || 0) > 0 && !S.valley.carved.includes(k));
  for (const k of due) { S.valley.carved.push(k); S.kit[statueKey(k)] = (S.kit[statueKey(k)] || 0) + 1; }
  if (due.length === 1) notify(CARVED.one(MONSTERS[due[0]].name));
  else if (due.length > 1) notify(CARVED.many(due.length));
  return due;
}

on('day:start', () => checkValley());
on('game:loaded', () => { if (!G.S.valley.seeded) checkValley(); });

// What systems/topics.js needs to talk of the record: the milestones old enough to remember (with the words that fill
// them in), and whether the old wing is being neglected.
export function valleyTalk(S = me()) {
  const f = facts(S);
  // Only what is still true: after a divorce the wedding is not brought up (systems/family.js divorce).
  const memories = Object.entries(S.valley.got).filter(([, d]) => S.day - d >= VALLEY.memoryAfter).map(([id]) => id).filter((id) => MILESTONES.find((m) => m.id === id)?.test(f));
  const neglected = S.day >= VALLEY.neglectDay && !f.restored && !f.rival && !Object.keys(S.restore?.bundles || {}).length;
  return { memories, neglected, fill: fillFor(S, f) };
}

// The words a line fills in: {spouse}, {child}, {skill}. {boss} comes from the milestone itself.
export function fillFor(S, f = facts(S)) {
  return { spouseId: f.spouse, spouse: NPCS.find((n) => n.id === f.spouse)?.name || 'your other half', child: S.children?.[0]?.name || 'the little one',
    skill: (SKILLS[f.skill]?.name || 'your trade').toLowerCase() };
}


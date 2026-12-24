// 244: a neighbour's own story, told a part at a time as you become friends (data/stories.js), and 248: your part in it
// (data/storyTurns.js). Saved on the neighbour's record as story: { n: the parts told, day: when the last one was }, from
// the first part on; 248 adds, once they happen: asked (the day they said what was missing), helped (the item you
// brought), deed (the day they spoke of something you did) and spread (250: the day a friend told you they had heard). Pure: systems/npcs.js startTalk and giveGift ask and mark.
import { STORIES, STORY } from '../data/stories.js';
import { TURNS, DEEDS, ASK } from '../data/storyTurns.js';
import { ITEMS } from '../data/items.js';

const day0 = (v) => Math.max(0, Math.floor(+v) || 0);
// A saved record made sound (core/state.js merge). No record: nothing told yet.
export function cleanStory(id, s) {
  const r = { n: Math.min(STORIES[id]?.beats.length || 0, day0(s?.n)), day: day0(s?.day) };
  for (const k of ['asked', 'deed', 'spread']) if (day0(s?.[k])) r[k] = day0(s[k]);
  if (typeof s?.helped === 'string' && Object.hasOwn(ITEMS, s.helped)) r.helped = s.helped;
  return r;
}

export const storyTold = (id, st) => !!STORIES[id] && (st?.story?.n || 0) >= STORIES[id].beats.length;

// 248: whether something is missing in their story now and you have not brought it yet.
const open = (id, st) => { const t = TURNS[id], r = st?.story; return !!t && !!r && !r.helped && r.n >= t.from && r.n <= t.to; };
// What it is, once they have told you (the Neighbours page, the gift list): TURNS[id], or null.
export const storyNeeds = (id, st) => (open(id, st) && st.story.asked ? TURNS[id] : null);
export const fits = (t, item) => t.items.some((k) => (k.endsWith('*') ? item.startsWith(k.slice(0, -1)) : k === item));
// A gift that is what the story was missing: marks it and returns what they say. Null for any other gift.
export function helpStory(id, st, item) {
  if (!open(id, st) || !fits(TURNS[id], item)) return null;
  st.story = { ...st.story, helped: item };
  return TURNS[id].thanks;
}

// The next part, if it is time for it: their hearts are high enough and the last was a few days ago. Null otherwise.
export function storyFor(id, st, h, day) {
  const s = STORIES[id], { n, day: last, helped } = st.story || { n: 0, day: 0 };
  if (!s || n >= s.beats.length || h < STORY.hearts[n] || (n && day - last < STORY.gap)) return null;
  return helped && n === s.beats.length - 1 ? TURNS[id].end : s.beats[n];
}
export function tellStory(st, day) { st.story = { ...st.story, n: (st.story?.n || 0) + 1, day }; }

// 250: whether the valley has room for one more request today (ASK).
function mayAsk(npcs, day) {
  const asked = Object.entries(npcs).filter(([, st]) => st.story?.asked);
  return !asked.some(([, st]) => day - st.story.asked < ASK.gap) && asked.filter(([id, st]) => open(id, st) && day - st.story.asked < ASK.fresh).length < ASK.most;
}
// 250: a story you helped with that has ended, and that this friend of theirs has not spoken of yet: its owner, or none.
const toSpread = (id, npcs, day) => Object.keys(STORIES).find((who) => { const r = npcs[who]?.story; return STORIES[who].heard[0] === id && r?.helped && !r.spread && r.day < day && storyTold(who, npcs[who]); });

// 250: you have to talk before you can give, so while you carry what fits the story does not end under your nose (for a while).
const carrying = (t, S) => Object.keys(S.bag || {}).some((k) => S.bag[k] > 0 && fits(t, k));

// What their story has for you today: { line, tell } or null. tell() marks it as said. One thing a day: the next part;
// what is missing, always said before the part that would close the window, with a few days to bring it; what they heard about a friend
// you helped, the first quiet talk after it ends; or a word on something you did. S: the save.
export function storyToday(id, st, h, day, S) {
  const r = st.story || { n: 0, day: 0 }, t = TURNS[id], missing = open(id, st);
  const hold = missing && r.n === t.to && (!r.asked || day - r.asked < STORY.gap || (day - r.asked < ASK.fresh && carrying(t, S)));
  const part = !hold && storyFor(id, st, h, day);
  if (part) return { line: part, tell: () => tellStory(st, day) };
  const who = toSpread(id, S.npcs, day);
  if (who) return { line: TURNS[who].heard, tell: () => { const o = S.npcs[who]; o.story = { ...o.story, spread: day }; } };
  if (!t || day <= Math.max(r.day, r.asked || 0)) return null;
  if (missing && !r.asked && mayAsk(S.npcs, day)) return { line: t.wish, tell: () => { st.story = { ...r, asked: day }; } };
  if (!r.deed && !Object.values(S.npcs).some((o) => o.story?.deed === day) && r.n >= t.deed.from && DEEDS[t.deed.when](S)) return { line: t.deed.line, tell: () => { st.story = { ...r, deed: day }; } };
  return null;
}

// What id says about stories now and then: what theirs is still missing (248), how it ended (after), and a friend's they
// were part of (heard). npcs: the saved records, G.S.npcs.
export const talkOfStories = (id, npcs) => [
  ...(storyNeeds(id, npcs[id]) ? [TURNS[id].wish] : []),
  ...(storyTold(id, npcs[id]) ? [npcs[id].story.helped ? TURNS[id].after : STORIES[id].after] : []),
  ...Object.entries(STORIES).filter(([who, s]) => s.heard[0] === id && storyTold(who, npcs[who])).map(([who, s]) => (npcs[who].story.helped ? TURNS[who].heard : s.heard[1])),
];

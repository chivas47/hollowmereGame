// 244: a neighbour's own story, told a part at a time as you become friends (data/stories.js). Saved on the neighbour's
// record as story: { n: the parts told, day: when the last one was }, from the first part on. Pure: systems/npcs.js startTalk asks and marks.
import { STORIES, STORY } from '../data/stories.js';

// A saved record made sound (core/state.js merge). No record: nothing told yet.
export const cleanStory = (id, s) => ({ n: Math.max(0, Math.min(STORIES[id]?.beats.length || 0, Math.floor(+s?.n) || 0)), day: Math.max(0, Math.floor(+s?.day) || 0) });

export const storyTold = (id, st) => !!STORIES[id] && (st?.story?.n || 0) >= STORIES[id].beats.length;

// The next part, if it is time for it: their hearts are high enough and the last was a few days ago. Null otherwise.
export function storyFor(id, st, h, day) {
  const s = STORIES[id], { n, day: last } = st.story || { n: 0, day: 0 };
  if (!s || n >= s.beats.length || h < STORY.hearts[n] || (n && day - last < STORY.gap)) return null;
  return s.beats[n];
}
export function tellStory(st, day) { st.story = { n: (st.story?.n || 0) + 1, day }; }

// What id says about stories that have been told: their own (after), and a friend's they were part of (heard).
// npcs: the saved records, G.S.npcs.
export const talkOfStories = (id, npcs) => [
  ...(storyTold(id, npcs[id]) ? [STORIES[id].after] : []),
  ...Object.entries(STORIES).filter(([who, s]) => s.heard[0] === id && storyTold(who, npcs[who])).map(([, s]) => s.heard[1]),
];

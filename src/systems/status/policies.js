// v396 (roadmap 126): the stacking policies: what applying a status that is already active does. A definition names
// one in stack.policy (with stack.max, stack.maxDuration where they apply). Durations: rec.left in seconds, or
// rec.until a game minute; a policy treats both alike through `longer`.
import { definePolicy } from './registry.js';

const longer = (cur, inc) => {
  if (inc.left !== null && (cur.left === null || inc.left > cur.left)) cur.left = inc.left;
  if (inc.until !== null && (cur.until === null || inc.until > cur.until)) cur.until = inc.until;
};

// The newer one wins whole: a new meal replaces the last (its own bonuses and clock).
definePolicy('replace', () => 'replace');
// Kept, its time set to the longer of the two and its settings to the newest (a stun on a stunned creature).
definePolicy('refresh', (cur, inc) => { longer(cur, inc); cur.params = inc.params; cur.src = inc.src; return 'refreshed'; });
// Stacks build up to stack.max (default 99) and the time refreshes: each stack scales behaviors marked perStack.
definePolicy('stack', (cur, inc, def) => { cur.stacks = Math.min(def.stack.max ?? 99, cur.stacks + inc.stacks); longer(cur, inc); return 'stacked'; });
// The time adds up, to stack.maxDuration seconds at most.
definePolicy('extend', (cur, inc, def) => {
  if (cur.left !== null && inc.left !== null) cur.left = Math.min(def.stack.maxDuration ?? Infinity, cur.left + inc.left);
  else longer(cur, inc);
  return 'extended';
});
// Each application runs on its own (its own clock and source), up to stack.max at once; the oldest goes first.
definePolicy('independent', () => 'add');
// While it is active, applying it again does nothing.
definePolicy('ignore', () => 'ignored');

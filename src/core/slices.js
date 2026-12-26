// 307: long work in slices. Work written as a generator yields wherever it may stop for a moment; drain() runs it to the
// end at once, for whoever cannot wait, and slice() runs it until a time is up and says whether it finished. The same
// steps in the same order either way, so the result cannot differ.
export function drain(work) {
  let s;
  do s = work.next(); while (!s.done);
  return s.value;
}
export function slice(work, ms, now = () => performance.now()) {
  const end = now() + ms;
  let s;
  do s = work.next(); while (!s.done && now() < end);
  return s;   // { done, value }
}

// Runs fn(ms) when a frame leaves time over, with how many ms to use: SLICE at least, so a busy game loop still gets the
// work done, and no more than MOST, so the next frame is never late.
const SLICE = 3, MOST = 10;
export const whenIdle = globalThis.requestIdleCallback
  ? (fn) => requestIdleCallback((d) => fn(Math.min(MOST, Math.max(SLICE, d.timeRemaining() - 1))), { timeout: 50 })
  : (fn) => setTimeout(() => fn(SLICE), 16);

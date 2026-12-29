// 366: what tools/draws.mjs holds a frame to. A count may grow by SLACK and a little more before it is too much, so a new
// bench or neighbour passes and a system that draws everything on the map does not. Off-screen canvases and read-backs
// have no slack: each costs a phone's graphics chip dearly (docs/ARCHITECTURE.md, "Drawing speed").
export const SLACK = 0.15, SPARE = 15;
export const COUNTS = { images: 'images', rects: 'rectangles', canvases: 'canvases drawn on', reads: 'read-backs' };
export const allowed = (what, was) => (what === 'images' || what === 'rects' ? Math.round(was * (1 + SLACK)) + SPARE : was);

// budget, got: { 'farm, night': { images, rects, canvases, reads } }. over: what is past its limit; missing: stops with no
// budget yet; gone: budgets no stop answers to; under: stops now so far below that the budget should come down.
export function judge(budget, got) {
  const over = [], under = [];
  for (const [stop, now] of Object.entries(got)) {
    if (!budget[stop]) continue;
    for (const what of Object.keys(COUNTS)) {
      const was = budget[stop][what];
      if (now[what] > allowed(what, was)) over.push({ stop, what, was, now: now[what], limit: allowed(what, was) });
      else if (allowed(what, now[what]) < was) under.push({ stop, what, was, now: now[what] });
    }
  }
  return { over, under, missing: Object.keys(got).filter((s) => !budget[s]), gone: Object.keys(budget).filter((s) => !got[s]) };
}

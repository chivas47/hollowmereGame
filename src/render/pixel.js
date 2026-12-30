// Drawing primitives shared by all art.
export function r(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

export const blink = (ms, of = 3) => Math.floor(performance.now() / ms) % of === 0;

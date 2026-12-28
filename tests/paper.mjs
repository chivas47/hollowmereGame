// 239: what a drawing test needs in Node: a canvas context that writes down what is painted (fills: [x, y, w, h, colour,
// alpha]) and lets every other call pass, with Path2D and document standing in. drawn(minZ, maxZ) paints those layers.
import { drawLayers } from '../src/core/registry.js';

export function paper() {
  const fills = [], c = { fills, globalAlpha: 1, fillStyle: '' };
  c.fillRect = (x, y, w, h) => { fills.push([x, y, w, h, c.fillStyle, c.globalAlpha]); };
  c.fill = (path) => { for (const r of path?.rects || []) fills.push([...r, c.fillStyle, c.globalAlpha]); };   // 336: a path of rects, as the sea's surf is
  return new Proxy(c, { get: (o, k) => (k in o ? o[k] : k === 'getContext' ? () => paper() : typeof k === 'string' ? () => paper() : undefined) });
}
globalThis.Path2D ||= class { constructor() { this.rects = []; } rect(...r) { this.rects.push(r); } };
globalThis.document ||= { createElement: () => { const c = paper(); return { width: 0, height: 0, getContext: () => c }; } };
export function drawn(minZ, maxZ) { const c = paper(); drawLayers(c, minZ, maxZ); return c.fills; }

// Runs fn with the clock the drawings read set to `secs`.
export function atSecond(secs, fn) { const real = performance.now; performance.now = () => secs * 1000; try { return fn(); } finally { performance.now = real; } }

// 308: small art drawn once and copied (render/stamp.js): the same key is drawn once, another key anew, art that needs
// a sheet again when one arrives, and a view that asks for more than there is room for still gets all of it drawn.
import test from 'node:test';
import assert from 'node:assert/strict';

const ctx = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => { const c = ctx(); return { getContext: () => c }; } };
const { stamped } = await import('../src/render/stamp.js');
const screen = () => { const copies = []; return { copies, drawImage: (...a) => copies.push(a) }; };

test('drawn once for a key, copied every time, to where it is asked', () => {
  let n = 0;
  const c = screen(), art = () => n++;
  stamped(c, 'a', 10, 20, 8, 6, art); stamped(c, 'a', 30, 40, 8, 6, art);
  assert.equal(n, 1);
  assert.deepEqual(c.copies.map((a) => a.slice(5)), [[10, 20, 8, 6], [30, 40, 8, 6]]);
  stamped(c, 'b', 0, 0, 8, 6, art);
  assert.equal(n, 2);
  const [a, , b] = c.copies.map((k) => k.slice(1, 3).join());
  assert.notEqual(a, b, 'each has a place of its own');
});
test('more than fits: what has no room is drawn straight onto the screen, nothing is lost', () => {
  const c = screen(), n = 60;   // 60 of 256 x 256: six pages of 512 hold 24
  let straight = 0;
  for (let i = 0; i < n; i++) stamped(c, `big${i}`, 0, 0, 256, 256, (g) => { if (g === c) straight++; });
  assert.equal(c.copies.length + straight, n);
  assert.ok(straight > 0);
  stamped(c, 'huge', 0, 0, 2000, 10, (g, x, y) => { assert.equal(g, c); assert.deepEqual([x, y], [0, 0]); });
});

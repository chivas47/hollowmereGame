// 326: what a player picks in the farmer creator must show, and must not spoil what they picked before it. Read off the
// built sheet (assets/sprites/person3-*.png), so art painted on an older head is caught here, not by a player.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { PERSON3 as P } from '../src/data/personSheet3.js';
import { EYES, BROWS, NOSES, MOUTHS, FACES, MARKS, GLASSES, EARRINGS, NECKLACES, HAIR_STYLES, HAIR_TONES } from '../src/data/people.js';

function alphaOf(file) {   // { at(x, y): [r, g, b, a] } of a PNG as Pillow writes it (8 bits a channel or a palette)
  const b = readFileSync(new URL(`../assets/sprites/${file}.png`, import.meta.url)); let o = 8, w, h, type, plte, trns; const idat = [];
  while (o < b.length) {
    const n = b.readUInt32BE(o), k = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + n);
    if (k === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); assert.equal(d[8], 8, 'bit depth'); type = d[9]; }
    if (k === 'PLTE') plte = d; if (k === 'tRNS') trns = d; if (k === 'IDAT') idat.push(d);
    o += n + 12;
  }
  const bpp = { 6: 4, 4: 2, 3: 1 }[type], raw = inflateSync(Buffer.concat(idat)), row = w * bpp, px = Buffer.alloc(h * row);
  for (let y = 0; y < h; y++) for (let i = 0; i < row; i++) {
    const f = raw[y * (row + 1)], v = raw[y * (row + 1) + 1 + i], l = i >= bpp ? px[y * row + i - bpp] : 0, u = y ? px[(y - 1) * row + i] : 0, c = y && i >= bpp ? px[(y - 1) * row + i - bpp] : 0;
    const p = l + u - c, pl = Math.abs(p - l), pu = Math.abs(p - u), pc = Math.abs(p - c);
    px[y * row + i] = v + [0, l, u, (l + u) >> 1, pl <= pu && pl <= pc ? l : pu <= pc ? u : c][f];
  }
  return (x, y) => { const i = y * row + x * bpp; return type === 3 ? [...plte.subarray(px[i] * 3, px[i] * 3 + 3), trns?.[px[i]] ?? 255] : type === 4 ? [px[i], px[i], px[i], px[i + 1]] : [...px.subarray(i, i + 4)]; };
}
const pages = P.pages.map(alphaOf);
// { 'x,y': 'layer:colour' } a part paints on the farmer standing, its bands one over the other
function painted(part, dir) {
  const out = {};
  P.layers.forEach((band, n) => {
    const [name, layer] = band.split('|'); if (name !== part) return;
    const at = pages[Math.floor(n / P.pageBands)], y0 = (n % P.pageBands) * P.h, x0 = P.dirs[dir] * P.steps * P.w;
    for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const c = at(x0 + x, y0 + y); if (c[3]) out[`${x},${y}`] = `${layer}:${c.slice(0, 3)}`; }
  });
  return out;
}
const VIEWS = ['down', 'left', 'right'], over = (...parts) => (dir) => JSON.stringify(Object.entries(Object.assign({}, ...parts.map((p) => painted(p, dir)))).sort());
const isEye = (v) => v.startsWith('eye:') || v === 'ink:255,255,255' || v === 'ink:198,196,218';   // the iris and its white

test('a mark never paints over an eye, whichever eye is picked', () => {
  for (const m of Object.keys(MARKS)) for (const e of Object.keys(EYES)) for (const d of VIEWS) {
    const eye = painted(`eyes:${e}`, d);
    for (const q of Object.keys(painted(`mark:${m}`, d))) assert.ok(!eye[q] || !isEye(eye[q]), `${m} over ${e} eyes, facing ${d}, at ${q}`);
  }
});

test('every face option shows from the front and from at least one side', () => {
  for (const [kind, names] of Object.entries({ brows: BROWS, nose: NOSES, mouth: MOUTHS, face: FACES, mark: MARKS })) for (const k of Object.keys(names)) {
    // only what changes the plain face counts: the mole was once painted in the jaw line's own shade
    const n = VIEWS.map((d) => { const bare = { ...painted('body', d), ...painted('eyes:round', d) }; return Object.entries(painted(`${kind}:${k}`, d)).filter(([q, v]) => bare[q] !== v).length; });
    assert.ok(n[0] && (n[1] || n[2]), `${kind}:${k} paints ${n}`);
  }
});

// 329: the frames of 326 left the lens empty, and a narrow eye all but vanished behind their rim. Nuno's glasses have an eye of
// their own drawn on the lens, in the eye colour picked: what counts is that a whole eye is there, whichever style is under it.
test('an eye is whole behind every pair of glasses but sunglasses, whichever is picked', () => {
  for (const [g, [, extra]] of Object.entries(GLASSES)) for (const e of Object.keys(EYES)) {
    if (g === 'sun') continue;
    const px = Object.entries(Object.assign({}, painted('body', 'down'), painted(`eyes:${e}`, 'down'), painted(`extra:${extra}`, 'down')));
    for (const [side, has] of [['right', (x) => x < 12], ['left', (x) => x >= 12]]) {
      const eye = px.filter(([q, v]) => isEye(v) && has(+q.split(',')[0])).map(([q]) => q.split(',')[1]);
      if (g === 'monocle' && side === 'left') continue;   // the bare eye, as picked
      assert.ok(new Set(eye).size >= 2 && eye.length >= 4, `${g} over ${e} eyes: ${eye.length} pixels of the ${side} eye show`);
    }
  }
  assert.deepEqual(painted('extra:monocle', 'left'), {}, 'the monocle is on the other eye');
});

test('the jewellery colour picked colours every piece', () => {
  for (const k of [...Object.keys(EARRINGS), ...Object.keys(NECKLACES)]) for (const d of [...VIEWS, 'up']) {
    const px = Object.values(painted(`jewel:${k}`, d)), tinted = px.filter((v) => v.startsWith('jewel:')).length;
    assert.ok(px.length && tinted >= px.length / 2, `${k} facing ${d}: ${tinted} of ${px.length} take the colour`);
    if (k !== 'beads') assert.equal(tinted, px.length, `${k} facing ${d}: all of it`);   // beads keep plain cream ones between
  }
});

test('two-tone hair is one side of the head: all of it from the right, none from the left', () => {
  assert.ok(HAIR_TONES.split);
  for (const k of Object.keys(HAIR_STYLES)) {
    const n = (part, d, layer) => Object.values(painted(part, d)).filter((v) => v.startsWith(`${layer}:`)).length;
    const hair = (d) => n(`hair:${k}`, d, 'hair'), two = (d) => n(`tone:${k}~split`, d, 'hair2');
    assert.equal(two('right'), hair('right'), k); assert.equal(two('left'), 0, k);
    assert.ok(two('up') > 0 && two('up') < hair('up'), k);
  }
});

// what is left of the pixels painted once every one joined to the first, side by side, is taken
function loose(px) {
  const left = new Set(Object.keys(px)), todo = [[...left][0]]; left.delete(todo[0]);
  while (todo.length) { const [x, y] = todo.pop().split(',').map(Number); for (const q of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) if (left.delete(q)) todo.push(q); }
  return left;
}

// 327: Small and Long sat off centre, Small and Broad painted over the inner corner of an eye, and from the side they were beaks.
test('a nose is centred, one piece, clear of every eye, and stands one pixel out at most', () => {
  const line = { left: 4, right: 18 };   // the face's own line, from the side
  for (const n of Object.keys(NOSES)) for (const d of VIEWS) {
    const px = painted(`nose:${n}`, d), at = Object.keys(px).map((q) => q.split(',').map(Number)), where = `${n}, facing ${d}`;
    const left = loose(px);
    assert.equal(left.size, 0, `${where}: loose pixels ${[...left]}`);
    for (const [x, y] of at) assert.ok(!P.anchors.eyes[d].includes(x - P.w / 2), `${where}: ${x},${y} is in an eye's column`);
    if (d === 'down') for (const [x, y] of at) assert.equal(px[`${23 - x},${y}`], px[`${x},${y}`], `${where}: off centre at ${x},${y}`);
    else {
      const out = at.filter(([x]) => (d === 'right' ? x > line.right : x < line.left));
      assert.ok(out.every(([x]) => Math.abs(x - line[d]) === 1), `${where}: more than a pixel out`);
      assert.ok(out.length !== 1, `${where}: one row out alone is a beak`);
    }
  }
});

// 327: Smile was dots corner to corner (fangs) and covered part of an eye from the side, Small's halves were two shades,
// and Grin's teeth took the skin's colour.
test('a mouth is even, one piece and clear of the eyes, and a grin has white teeth', () => {
  for (const m of Object.keys(MOUTHS)) for (const d of VIEWS) {
    const px = painted(`mouth:${m}`, d), where = `${m}, facing ${d}`;
    assert.equal(loose(px).size, 0, `${where}: loose pixels ${[...loose(px)]}`);
    for (const [q, v] of Object.entries(px)) {
      const [x, y] = q.split(',').map(Number);
      assert.ok(y >= P.h + P.anchors.eye + P.anchors.eyeRows, `${where}: ${q} is on an eye's row`);
      if (d === 'down') assert.equal(px[`${23 - x},${y}`], v, `${where}: uneven at ${q}`);
    }
    if (m === 'grin') assert.ok(Object.values(px).includes('ink:255,255,255'), `${where}: white teeth`);
  }
});

// 327: both shapes lost the line under the chin, so the face ran into the collar, and a curl showed through the jaw.
test('a face shape is even, clear of the eyes, closed under the chin, and covers a curl on its jaw', () => {
  const LINE = 'skin:0,0,0', eyes = P.h + P.anchors.eye, chin = eyes + P.anchors.eyeRows + 1;
  for (const f of Object.keys(FACES)) {
    for (const d of VIEWS) for (const q of Object.keys(painted(`face:${f}`, d))) {
      const [x, y] = q.split(',').map(Number), where = `${f}, facing ${d}: ${q}`;
      assert.ok(y <= chin, `${where} is on the neck`);
      if (y < chin - 1) assert.ok(!P.anchors.eyes[d].includes(x - P.w / 2), `${where} is in an eye`);
    }
    const px = painted(`face:${f}`, 'down');
    for (const [q, v] of Object.entries(px)) { const [x, y] = q.split(',').map(Number); assert.equal(px[`${23 - x},${y}`], v, `${f}: uneven at ${q}`); if (y === chin) assert.equal(v, LINE, `${f}: the chin is open at ${q}`); }
    assert.ok(px[`8,${chin - 1}`] && px[`8,${chin - 1}`] !== LINE, `${f}: a curl shows through the jaw`);
  }
});

// how wide the farmer stands in each row, dressed in what is given: { y: [first column, last column] }
const outline = (...parts) => {
  const rows = {};
  for (const q of parts.flatMap((p) => Object.keys(painted(p, 'down')))) { const [x, y] = q.split(',').map(Number), r = rows[y] ??= [x, x]; r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); }
  return (y) => rows[y][1] - rows[y][0] + 1;
};
test('328: Broad is wide at the shoulders and Round at the belly and hips, dressed or not', () => {
  const [ARMS, WAIST, HIPS, FEET] = [25, 27, 28, 31];
  for (const o of ['', 'shorts', 'overalls', 'coat']) {
    const [plain, broad, round] = ['', '^broad', '^round'].map((t) => outline(`body${t}`, ...(o ? [`outfit:${o}${t}`] : [])));
    assert.ok(broad(ARMS) > plain(ARMS) && broad(WAIST) === plain(WAIST) && broad(HIPS) === plain(HIPS), `broad ${o}`);
    assert.ok(round(ARMS) === plain(ARMS) && round(WAIST) > plain(WAIST) && round(HIPS) > plain(HIPS) && round(FEET) === plain(FEET), `round ${o}`);
  }
});

test('328: a skirt is one piece of cloth to the ankle, shorts are two legs, bare below', () => {
  const skirt = painted('outfit:skirt', 'down'), shorts = painted('outfit:shorts', 'down'), SHIN = 30, kind = (px, y) => Object.keys(px).filter((q) => +q.split(',')[1] === y).map((q) => px[q].split(':')[0]);
  assert.ok(!Object.values(skirt).some((v) => v.startsWith('skin')), 'no bare shin under a skirt');
  assert.ok(kind(skirt, SHIN).filter((k) => k === 'pants').length >= 12, 'the hem');
  assert.ok(kind(shorts, SHIN).filter((k) => k === 'skin').length >= 6, 'bare shins');
  const lum = (x) => +shorts[`${x},${SHIN - 1}`].split(':')[1].split(',')[0];
  for (const x of [11, 12]) assert.ok(lum(x) < lum(9) && lum(x) < lum(14), 'a dark gap between the legs');
});

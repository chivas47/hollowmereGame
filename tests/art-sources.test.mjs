// The editable art (art/README.md): every monster shape and person style the sheets carry has its source PNG, in the
// size its build script reads, and the palettes give each key letter one colour. A missing or misshapen file would
// stop tools/sprites/person.py or monsters.py the next time someone rebuilds a sheet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { MONSTER_LAYERS } from '../src/data/monsterSheet.js';
import { PERSON } from '../src/data/personSheet.js';

const size = (path) => { const b = readFileSync(path); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };   // PNG IHDR
const gpl = (path) => readFileSync(path, 'utf8').split('\n').filter((l) => /^\s*\d+\s+\d+\s+\d+\s+\S/.test(l))
  .map((l) => { const [r, g, b, letter] = l.trim().split(/\s+/); return { rgb: `${r},${g},${b}`, letter }; });

test('every monster shape has its art, a strip of four 24 px frames', () => {
  const shapes = [...new Set(MONSTER_LAYERS.map((l) => l.split('.')[0]))];
  const files = readdirSync('art/monsters').filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4));
  assert.deepEqual(files.sort(), [...shapes].sort());
  for (const s of shapes) assert.deepEqual(size(`art/monsters/${s}.png`), [96, 24], s);
});

test('every person style has its art: three rows of 16x20 frames, one or four columns (bodies five)', () => {
  for (const b of ['body', 'body-child']) assert.deepEqual(size(`art/person/${b}.png`), [80, 60], b);
  for (const [kind, styles] of Object.entries(PERSON.styles)) {
    if (kind === 'arms' || kind === 'tone' || kind === 'body') continue;   // worked out from the body's hands (180c: tones from the hair's pixels; 180d: body types from the adult's frames)
    for (const s of styles) {
      const path = `art/person/${kind}-${s}.png`;
      assert.ok(existsSync(path), path);
      const [w, h] = size(path);
      assert.ok(h === 60 && (w === 16 || w === 64), `${path} is ${w}x${h}`);
    }
  }
});

test('the palettes give each letter one colour and each colour one letter', () => {
  for (const p of ['art/person.gpl', 'art/monsters.gpl']) {
    const rows = gpl(p);
    assert.ok(rows.length > 0, p);
    assert.equal(new Set(rows.map((r) => r.rgb)).size, rows.length, `${p}: a colour twice`);
    assert.equal(new Set(rows.map((r) => r.letter)).size, rows.length, `${p}: a letter twice`);
  }
  assert.deepEqual(gpl('art/monsters.gpl').map((r) => r.letter).sort(), ['B', 'G', 'L', 'W', 'b', 'c', 'g', 'x']);
});

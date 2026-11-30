// Roadmap 122c: the delve simulator (tools/delve.mjs) runs the game's own floors; this keeps it running (CI fails if
// it crashes or stalls, as tools/balance.mjs does for the economy) and its reports sane.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { delve, summarise, report, MODEL, GEAR } from '../tools/delve.mjs';

const ENDS = ['day', 'health', 'energy', 'cap', 'stuck', 'top'];

test('a descent of the Sunken Cavern ends for a reason, deeper than it began, band by band', () => {
  for (const policy of ['fast', 'greedy']) for (let day = 1; day <= 4; day++) {
    const r = delve({ zone: 'cavern', from: 1, policy, gear: 'mid', day });
    assert.ok(ENDS.includes(r.end), `${policy} day ${day}: ended by ${r.end}`);
    assert.notEqual(r.end, 'stuck', `${policy} day ${day}: never stuck`);
    assert.ok(r.deepest > 1, `${policy} day ${day}: reached floor ${r.deepest}`);
    assert.ok(r.bands.drifts?.floors > 0 && r.bands.drifts.minutes > 0);
    assert.ok(r.gold >= 0);
  }
});

test('the Hollow plays through too, its puzzle floors counted, never stuck', () => {
  for (const from of [1, 41, 81]) {
    const r = delve({ zone: 'hollow', from, policy: 'fast', gear: 'late', day: 2 });
    assert.ok(ENDS.includes(r.end) && r.end !== 'stuck', `from ${from}: ${r.end}`);
    assert.ok(r.deepest >= from);
  }
});

test('the report prints its assumptions and a row a band', () => {
  const runs = [1, 2, 3].map((day) => delve({ zone: 'cavern', policy: 'fast', day }));
  const s = summarise(runs), md = report({ fast: s }, { zone: 'cavern', from: 1, gear: 'mid' });
  assert.ok(md.includes(JSON.stringify(MODEL)) && md.includes(JSON.stringify(GEAR.mid)), 'the model is stated');
  assert.match(md, /\| drifts \| \d+ \|/);
  assert.ok(s.median >= s.p25 && s.p75 >= s.median);
});

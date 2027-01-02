// Roadmap 465: what you hear under the music, from the farm as it stands (systems/ambienceDirector.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ambienceContext, ambienceScene } from '../src/systems/ambienceDirector.js';
import { enterMine } from '../src/systems/mine.js';
import { freshFarm } from './setup.mjs';

const at = (fields) => { const s = ambienceScene(ambienceContext(freshFarm(fields))); return { ...s.beds, calls: s.calls.map((c) => c.call) }; };
test('rain and storms are heard on the farm, and the birds are quiet in them', () => {
  const storm = at({ map: 'farm', weather: 'storm', time: 600 }), rain = at({ map: 'farm', weather: 'rain', time: 600 });
  assert.equal(storm.rain, 1); assert.ok(storm.wind > rain.wind && rain.rain > 0); assert.deepEqual(rain.calls, []);
});
test('a dry day has birds, its night crickets, the village its bell, the shore its gulls, the mine its drips', () => {
  assert.ok(at({ map: 'farm', weather: 'sun', time: 600 }).calls.includes('bird'));
  assert.ok(at({ map: 'farm', weather: 'sun', time: 22 * 60 }).calls.includes('cricket'));
  assert.ok(at({ map: 'village', weather: 'sun', time: 600 }).calls.includes('bell'));
  assert.ok(at({ map: 'beach', weather: 'sun', time: 600 }).calls.includes('gull'));
  freshFarm({ weather: 'sun' }); enterMine(25, 'hollow');
  const cave = ambienceScene(ambienceContext()); assert.ok(cave.beds.lap > 0 && cave.calls.some((c) => c.call === 'drip'));
});

// Roadmap 467
test('the valley\'s rain stays in the valley: drips in a cave and gusts in the Dunes whatever its weather', () => {
  for (const weather of ['sun', 'rain', 'storm']) {
    assert.ok(at({ map: 'desert', weather, time: 600 }).calls.includes('gust'), weather);
    freshFarm({ weather }); enterMine(5, 'hollow'); assert.ok(ambienceScene(ambienceContext()).calls.some((c) => c.call === 'drip'), weather);
  }
});

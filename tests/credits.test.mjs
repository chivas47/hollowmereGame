// Roadmap 137g: the credits track had nothing to play it. The roll sets G.credits; the music director then plays the
// credits track over anything else, and the menu or the farm's music again once it closes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { TRACKS } from '../src/data/musicTracks.js';
import { CREDITS } from '../src/data/credits.js';
import { musicContext, pickTrack } from '../src/systems/musicDirector.js';
import { freshFarm } from './setup.mjs';

test('while the credits roll, the credits track plays, over the title or the farm', () => {
  freshFarm();
  for (const title of [true, false]) {
    G.title = title; G.credits = true;
    const pick = pickTrack(musicContext());
    assert.equal(pick.layer, 'credits');
    assert.ok(TRACKS.find((t) => t.id === pick.track.id).category.includes('credits'));
  }
  G.credits = false; G.title = true;
  assert.equal(pickTrack(musicContext()).layer, 'menu');
  G.title = false;
  assert.notEqual(pickTrack(musicContext()).layer, 'credits');
});

test('the credits are plain text with no em dashes, and the roll lasts about as long as its track', () => {
  const words = [CREDITS.title, CREDITS.farm, CREDITS.end, ...CREDITS.sections.flatMap((s) => [s.head, ...(s.lines || [])])];
  for (const w of words) assert.ok(!w.includes('—'), w);
  assert.ok(CREDITS.sections.some((s) => s.cast), 'the neighbours are credited');
  assert.ok(CREDITS.secs >= 30 && CREDITS.secs <= 180);
});

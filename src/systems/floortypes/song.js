// v380 (roadmap 121d; v379): a great song (the Crystal Hollows). No ladder rock; a carved tablet tells a random order
// for the three singing crystals (systems/crystals.js hands strikes here); a sour note starts it over; the right order
// opens the way down by the tablet, and any crystal vault on the floor.
import { emit, notify } from '../../core/events.js';
import { r } from '../../render/pixel.js';
import { TABLET } from '../../data/floors.js';
import { CRYSTAL } from '../../data/hollow.js';
import { standOn } from '../hollowGen.js';
import { defineFloor } from '../floorTypes.js';
import { state, grid, along, openExits, finish } from '../floorKit.js';
import { TILE } from '../../data/tiles.js';

const NOTE = ['the small, high crystal', 'the middle one', 'the large, deep one'];
defineFloor('song', {
  layout({ g, spots, roll }) {
    if (spots.length < 10) return;
    g.forEach((row) => row.forEach((t, x) => { if (CRYSTAL.song.includes(t)) row[x] = TILE.caveFloor; }));   // the band's vault song gives way to this one
    let tablet = null;
    for (let i = 0; i < 20 && !tablet; i++) { const s = along(spots, 0.25, roll); if (standOn(g, s[0], s[1], TABLET)) tablet = s; }
    let placed = 0;
    for (const share of [0.45, 0.7, 0.92]) for (let i = 0; i < 20; i++) { const s = along(spots, share, roll); if (standOn(g, s[0], s[1], CRYSTAL.song[placed])) { placed++; break; } }
    if (!tablet || placed < 3) { const [x, y] = along(spots, 0.8, roll); if (g[y][x] === TILE.caveFloor) openExits(x, y, roll); return; }   // no room: a plain way down
    state().song = { order: [0, 1, 2].map((i) => [i, roll()]).sort((a, b) => a[1] - b[1]).map(([i]) => i), at: 0, tablet };
  },
  tiles: { [TABLET]: { use: () => { const s = state().song; notify(s ? `Carved in the stone, three crystals one after another: ${s.order.map((i) => NOTE[i]).join(', then ')}.` : 'The carving is worn away.'); }, prompt: () => 'Read the tablet' } },
  ready: () => !!state().song,
  goal: () => { const s = state().song; return s ? `Tablet order: ${s.at} of 3 struck.` : null; },
  icon: (c, x, y) => { r(c, x - 1, y - 3, 2, 6, '#c8b8f0'); r(c, x - 3, y, 1, 3, '#a88af0'); r(c, x + 2, y - 1, 1, 4, '#a88af0'); },   // crystals
});
// A singing crystal struck on this floor (index 0 small to 2 large); true when the song is complete.
export function songStrike(i) {
  const s = state().song;
  if (!s || s.done) return false;
  if (s.order[s.at] !== i) { s.at = 0; emit('sfx', 'shellClang'); notify('A sour note. The song falls silent: begin again, as the tablet shows.'); return false; }
  s.at++; emit('sfx', 'chime');
  if (s.at < 3) { notify(`The crystal rings and holds its note (${s.at} of 3).`); return false; }
  s.done = true;
  grid().forEach((row) => row.forEach((t, x) => { if (t === CRYSTAL.seal) row[x] = TILE.caveFloor; }));   // a vault on the floor opens with the song too
  finish(s.tablet[0], s.tablet[1], 'The three notes ring out together, and the floor by the tablet opens onto a ladder down!');
  return true;
}

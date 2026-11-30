// v375: how each surface holds your feet. A surface lists the tiles it covers and its traction; ground (anything not
// listed) gives full control: you move at walking speed the moment you press a key and stop when you let go.
// A slippery surface moves by momentum instead (systems/traction.js), for the farmer, farmer two and creatures alike:
//   accel   how fast you build speed toward the way you press, times walking speed per second (2: walking pace in
//           half a second on ground terms; ice is far lower)
//   drag    how much speed bleeds away each second with no push (0.35: about half gone after two seconds)
//   max     top speed, times walking speed
//   bounce  how much speed comes back off a wall (0 stops dead, 1 a full rebound)
// New slippery ground (mud, oil, wet stone) is a new entry here, nothing more.
import { ICE } from './hollow.js';
import { SAND, SINKING, FLOOD } from './sunken.js';

export const SURFACES = {
  ice: { tiles: [ICE.tile], accel: 1.4, drag: 0.35, max: 1.3, bounce: 0.25, name: 'ice' },
  // v382 (roadmap 122a): the Drifts' sinking sand: you answer the keys almost at once, but never faster than 0.6 of
  // walking pace (quick to gain, quick to lose: you stop in about a third of a second)
  sand: { tiles: [SAND, SINKING], accel: 8, drag: 10, max: 0.6, bounce: 0, name: 'sand' },
  // v388 (roadmap 122h): the Drowned Necropolis' floodwater: wading, a little faster than sand
  wade: { tiles: [FLOOD], accel: 6, drag: 9, max: 0.65, bounce: 0, name: 'floodwater' },
};
// The surface a tile is part of, or null for ground.
const BY_TILE = Object.fromEntries(Object.values(SURFACES).flatMap((s) => s.tiles.map((t) => [t, s])));
export const surfaceOf = (tile) => BY_TILE[tile] || null;

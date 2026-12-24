// Goals fit one HUD line (about 33 characters, so a phone fits it too, live counts included).
// v376 (roadmap 121a): what a mine floor asks of you (docs/sketches/121-floor-objectives.md). Each type: its name on
// the ladder that leads to it, the goal the HUD shows while you are on it, the floor it is first offered from in each
// zone that has it (from: { zone: floor }; v382, roadmap 122a: the Sunken Cavern's from floor 2, it being the harder
// descent; v390, 123a: the Vent's and the Peak's likewise, ten-floor climbs), how often it is offered (weight), whether finishing it gives a chest (reward), and its own numbers.
// When the way down opens, EXITS ladders appear, each leading to a type drawn here (two different ones when it can);
// arriving by the lift or the entrance gives a plain floor, or a busy one as before (data/monsters.js BUSY).
// v379 (roadmap 121c): band: a type only offered for floors of that band (a zone's bands: data/zones.js), built on its mechanic.
// v383 (roadmap 122b): drop: the ladder to it is a shaft, falling `floors` [fewest, most] at `hurt` of your health onto a
// plain floor (systems/mine.js fallDown); such a type is never a floor itself.
import { CAVERN } from './cavern.js';
import { TILE } from './tiles.js';
export const FLOORS = {
  plain:  { name: 'a plain floor', goal: 'Find the ladder under a rock.', from: { hollow: 1, cavern: 1, vent: 1, peak: 1 }, weight: 5, reward: false },
  clear:  { name: 'a busy floor', goal: 'Defeat every creature.', from: { hollow: 10, cavern: 2, vent: 2, peak: 2 }, weight: 2, reward: true },
  key:    { name: 'a locked floor', goal: 'Locked. A glowing foe has the key.', from: { hollow: 5, cavern: 2, vent: 2, peak: 2 }, weight: 2, reward: true, own: true },
  ambush: { name: 'a cursed chest', goal: 'Riches in the cursed chest. Dare?', from: { hollow: 8, cavern: 2, vent: 2, peak: 2 }, weight: 2, reward: true, own: true,
    waves: 2, wave: (count) => Math.max(3, Math.round(count * 0.8)) },
  // v378 (roadmap 121b)
  // collapse: the ladder in sight at the far end; after `start` seconds the roof falls from the landing outward at
  // `speed` steps a second, the tiles cracking `warn` steps ahead; caught, you lose `hurt` of your health and scramble
  // ahead of it. The shortest way to the ladder is kept clear of rocks, so it can always be won.
  collapse: { name: 'a caving floor', goal: 'Roof falling! Reach the ladder!', soon: 'Cave-in in {s} s! Reach the ladder!', from: { hollow: 15 }, weight: 2, reward: true, own: true,
    start: 3, speed: 2.2, warn: 2, hurt: 0.15, safe: 2, fill: TILE.caveWall, begin: 'The roof gives way behind you! Run!', caught: 'Rock crashes down on you! You stagger clear, bruised.' },
  // runes: `count` runes spread across the floor light when you step on them and fade after `lasts` seconds; all lit at
  // once opens the way down.
  runes: { name: 'a rune floor', goal: 'Light every rune at once.', from: { hollow: 12 }, weight: 2, reward: true, own: true, count: 4, lasts: 30 },
  // miner: no ladder rock; a lost miner somewhere far off knows the way down and gives you something for finding them.
  miner: { name: 'a lost miner', goal: 'Someone is lost on this floor.', from: { hollow: 6, cavern: 2, vent: 2, peak: 2 }, weight: 2, reward: true, own: true,
    look: { hat: '#c8a040', band: '#6a5030', hair: '#5a4a3a', shirt: '#7a6a4a', pants: '#86766a', skin: '#d9a37e', beard: true, outfit: 'overalls' } },
  // v379 (roadmap 121c): one for each band, built on its mechanic
  // seam (the Rootways' cracked walls): the ladders and a chest sealed in behind cracked rock; dig through
  seam: { band: 'rootways', name: 'a sealed seam', goal: 'Dig through the cracked rock.', from: { hollow: 3 }, weight: 3, reward: true, own: true },
  // sunken (the Flooded Galleries' fishing): the rope ladder lies under the bubbling pool; one catch there fishes it up
  sunken: { band: 'flooded', name: 'a sunken ladder', goal: 'Fish the ladder up from the pool.', from: { hollow: 22 }, weight: 3, reward: true, own: true },
  // icefield (the Frost Halls' ice): most of the floor iced over (freeze: patches, size), a chest far out on it; the
  // ladder under a rock as ever
  icefield: { band: 'frost', name: 'an ice field', goal: 'A chest lies far out on the ice.', from: { hollow: 42 }, weight: 3, reward: true,
    freeze: { patches: [8, 10], size: [30, 60] } },
  // lightless (the Bone Crypts' braziers): no ladder rock; light `need` braziers and the way down shows by the last
  lightless: { band: 'crypts', name: 'a lightless floor', goal: 'Light the braziers.', from: { hollow: 62 }, weight: 3, reward: true, own: true, need: 3 },
  // eruption (the Magma Rifts' lava): as a caving floor, but lava floods from the landing on
  eruption: { band: 'magma', name: 'an eruption', goal: 'Lava flooding! Reach the ladder!', soon: 'Lava in {s} s! Reach the ladder!', from: { hollow: 82 }, weight: 3, reward: true, own: true,
    start: 3, speed: 1.9, warn: 2, hurt: 0.2, safe: 2, fill: TILE.lava, begin: 'The ground splits behind you and lava pours through! Run!', caught: 'Lava licks at your boots! You leap clear, burned.' },
  // song (the Crystal Hollows' singing crystals): no ladder rock; strike the three crystals in the order the tablet shows
  // v383 (roadmap 122b): the Sunken Cavern's own, about speed against greed (docs/sketches/122-cavern-by-depth.md)
  // shaft: a marked ladder that is a shaft: the Cavern's usual drop and cost, now chosen in sight (the hidden one under
  // the ladder rock stays, CAVERN.shaft)
  shaft: { name: `a shaft, ${CAVERN.shaftDrop[0]} to ${CAVERN.shaftDrop[1]} floors down`, goal: '', from: { cavern: 3 }, weight: 2, reward: false,
    drop: { floors: CAVERN.shaftDrop, hurt: CAVERN.shaftHurt } },
  // hoard: umbrite rocks `umbrite` times as common and gold `gold` times, together at most `most` of the rocks (Stardew's
  // treasure floors by role, paid in ore; v385: leaning to umbrite, so the best rocks in reach are worth more); no ladder
  // rock: the hoard's keeper (its toughest creature, `tough` times its health) opens the way down when it falls
  hoard: { name: 'a hoard floor', goal: 'Gold and umbrite all over, and no way down until the hoard\'s keeper falls.', from: { cavern: 4 }, weight: 2, reward: true, own: true,
    umbrite: 4, gold: 2, most: 0.8, tough: 2 },   // v385: reward: the keeper guards a chest (a treasure floor's)
  // sinkhole (the Drifts' sinking sand): no ladder; `holes` sinkholes already open in the sand. Drop through one.
  sinkhole: { band: 'drifts', name: 'a sinkhole floor', goal: 'No ladder here: the sand has given way all over. Drop through a sinkhole.', from: { cavern: 3 }, weight: 3, reward: false, own: true,
    holes: [4, 6] },
  // v386 (roadmap 122f) tomb (the Buried Streets' tombs): no ladder rock; the ladders lie sealed in one of the floor's
  // tombs, `tombs` of them at least; pull levers until the right slab rolls aside (each tomb still holds its chest)
  tomb: { band: 'streets', name: 'a tomb floor', goal: 'The ladders lie sealed in one of these tombs. Find the levers that open them.', from: { cavern: 12 }, weight: 3, reward: true, own: true },
  // v387 (roadmap 122g) quake (the Umbrite Veins' tremors): the cavern shakes itself apart: tremors every few seconds,
  // more stones each (tremor, over the band's); the ladders in sight across the floor, the way there clear of rocks,
  // a chest by them. A race, the danger falling from above.
  quake: { band: 'veins', name: 'a quaking floor', goal: 'The cavern is shaking itself apart. Reach the ladders before the roof does!', from: { cavern: 22 }, weight: 3, reward: true, own: true,
    tremor: { every: [3, 5], rocks: [4, 7] } },
  // v388 (roadmap 122h) flood (the Drowned Necropolis' rising water): the water pours in fast (flood, over the band's)
  // and is cold: wading costs chill of your health a second; the ladders on the highest ground, far from the water, the
  // way there clear of rocks, a chest by them. A race against the water.
  flood: { band: 'necropolis', name: 'a flooding floor', goal: 'Black water is pouring in. Reach the ladders on the high ground before it does!', from: { cavern: 32 }, weight: 3, reward: true, own: true,
    flood: { start: 3, every: 2.5, most: 14, chill: 0.02 } },
  // v391 (roadmap 123b): the Ember Vent's own. quench (the Slag Galleries' lava): a chest stands on a scrap of ground out
  // in a lava lake: cool your way out to it with the watering can; the ladder under a rock as ever (no can, no chest,
  // but never stuck). bellows (the Bellows' vents): a long run of halls under fast vents (vents, over the band's), the
  // ladders at the far end, the way there clear of rocks, a chest by them.
  quench: { band: 'slag', name: 'a slag lake', goal: 'A chest waits out in the lava. Cool a way to it with your watering can, or leave it.', from: { vent: 2 }, weight: 3, reward: true },
  bellows: { band: 'bellows', name: 'a roaring floor', goal: 'The vents roar on a quick beat. Cross between blasts to the ladders at the far end.', from: { vent: 6 }, weight: 3, reward: true, own: true,
    vents: { lines: [6, 8], period: [1.8, 2.4] } },
  // v392 (roadmap 123c) gale (the Ash Slopes' gusts): the wind never lets up for long (gust, over the band's), always
  // blowing from where the ladders stand, far across the slopes; the way there clear of rocks, a chest by them. Lean in.
  gale: { band: 'ash', name: 'a gale', goal: 'The wind blows hard off the ladders. Lean into it, and keep off the edges.', from: { peak: 2 }, weight: 3, reward: true, own: true,
    gust: { every: [3, 5], blow: 3, push: 0.7 } },
  // v393 (roadmap 123d) smoke (the Smoke Crown's smoke): the floor lost in smoke (smoke, over the band's: more banks,
  // bigger); the ladders far across, the way clear, a chest by them; their sign glows through.
  smoke: { band: 'crown', name: 'a smoke-lost floor', goal: 'Smoke fills the floor. Follow the ladders\' glow across it.', from: { peak: 6 }, weight: 3, reward: true, own: true,
    smoke: { banks: [7, 9], radius: [4, 6] } },
  song: { band: 'crystal', name: 'a great song', goal: 'Strike crystals in tablet order.', from: { hollow: 102 }, weight: 3, reward: true, own: true },
};
export const EXITS = 2;
export const KEY = { hatch: TILE.hatch, glow: '#ffd98a' };   // the locked hatch (solid until opened); the key's glow over its bearer
export const CURSED = TILE.cursedChest;                            // the cursed chest (solid; Use to open it)
export const RUNE = { off: TILE.rune, on: TILE.runeLit };            // v378: a rune in the floor, dark and lit (walked on)
export const CRACKING = TILE.crackingFloor;                          // v378: ground about to fall on a caving floor (walkable)
export const MINER = TILE.miner;                             // v378: where the lost miner stands (solid; Use to talk)
export const POOL = TILE.pool;                              // v379: the bubbling pool over the sunken ladder (water: the rod fishes it)
export const TABLET = TILE.tablet;                            // v379: the carved tablet that shows a great song's order (solid; Use to read)

// The types a ladder can lead to from floor `next` (the floor below) of a zone: zone, its id; band, the id of the band
// `next` is in; lift: whether the zone has a lift (its stops, every fifth floor, are never busy).
export const offered = (next, { zone = 'hollow', band = null, lift = false } = {}) => Object.entries(FLOORS)
  .filter(([k, f]) => f.from[zone] != null && next >= f.from[zone] && !(k === 'clear' && lift && next % 5 === 0) && (!f.band || band === f.band)).map(([k]) => k);
// Draws `n` different types for the floor below (repeats only when fewer exist). roll: a random number source; where:
// as offered's.
export function drawExits(next, roll, n = EXITS, where = {}) {
  const pool = offered(next, where), out = [];
  while (out.length < n) {
    const left = pool.filter((k) => !out.includes(k)), from = left.length ? left : pool;
    const total = from.reduce((s, k) => s + FLOORS[k].weight, 0);
    let r = roll() * total, pick = from[from.length - 1];
    for (const k of from) { r -= FLOORS[k].weight; if (r < 0) { pick = k; break; } }
    out.push(pick);
  }
  return out;
}

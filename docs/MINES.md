# The mines: how floors are built, progressed and extended

Read this before changing anything under a mine floor (the Hollow, the Sunken Cavern, the Ember Vent, the Smoke Peak).
Plans and the reasons behind them: docs/sketches/120-hollow-by-depth.md, docs/sketches/121-floor-objectives.md.

## The pieces

| Piece | File | What it holds |
|---|---|---|
| Zones | `src/data/zones.js` | One entry per zone: strength, seed salt, rocks, theme, doors, top room, deepest floor, and whether it has bands, floor types, busy floors, finds |
| Bands | `src/data/hollow.js`, `src/data/sunken.js`, `src/data/bands.js` | A zone's depth bands (the Hollow's, the Sunken Cavern's): look, floor shape, size, creatures, mechanic numbers, landmark and guardian rooms; the Deep; modifiers. bands.js: the rules every band list shares |
| Floor shapes | `src/systems/hollowGen.js` | Pure generators (tunnels, islands, halls, crypt, rifts, geodes), `distances`, `standOn`, `freeze` |
| Mine tiles | `src/data/tiles.js` (`route`), read by `src/data/mineTiles.js` | How every mine tile stands for routes: floor, rock (clearable), object (reached, not passed), wall |
| Floor types | `src/data/floors.js` | Each type's words and numbers (name on its ladder, goal, from each zone's floor, weight, reward, own way down, band) |
| Floor type modules | `src/systems/floortypes/*.js` | One module per type, registered with `defineFloor` (`src/systems/floorTypes.js` lists what a type can define) |
| Floor kit | `src/systems/floorKit.js` | What types build with: the floor's state, walkable spots, the marked ladders, reward chests, `finish()` |
| Engine | `src/systems/floors.js` | Wires types to the game: layout, events, updates, Use and prompts, the way-down rule, the HUD goal, ladder signs |
| Floor builder | `src/systems/mine.js` | `genFloor` in stages, `openWay`, the layout and way-down hooks, rocks, cracks, ladders, guardians, darkness |
| Chests | `src/systems/treasure.js` | `MINE.chests` (any number per floor), `placeChest`, `openChest(x, y)` |
| Art | `src/render/mineArt.js`, `src/render/tiles.js` | Ladder signs, darkness; every tile's art |
| Set-pieces | `src/data/setPieces.js`, `src/systems/setPieces.js`, `src/render/setPieces.js` | Each look's large solid pieces on plain floors (roadmap 167), placed in `genFloor` after the floor's type, map.pieces for the art |
| Lairs (263) | `src/data/lairs.js`, `src/systems/lairs.js`, `src/systems/lairKit.js`, `src/systems/lairs/*.js`, `src/render/lairArt.js` | Each guardian's own attack and the piece in its room that helps you: numbers and words, engine, kit, one module a boss, art |
| Height | `src/data/caveHeight.js`, `src/systems/caveHeight.js`, `src/render/caveDecor.js` drawWallFace | Roadmap 190: how tall rocks, wall faces and set-pieces stand beside the farmer. Rocks and set-pieces are entities, sorted with everyone; a set-piece goes see-through while it hides someone or something to use. Wall faces are painted on the wall's own tiles. Drawn only: footprints and routes are the grid's |
| Mood | `src/data/caveMood.js`, `src/data/caveFloor.js` (166: floor patches), `src/render/caveDecor.js`, `src/systems/caveMood.js` | Each look's own rocks (165: shapes and stone colour), floor litter, hangings, motes, dark colour, light and footsteps (roadmap 161); its sounds are rules on `look` in `data/ambience.js` |
| Lights | `src/data/caveMood.js` LIGHTS, `src/systems/caveLight.js` (through the lighting engine: ARCHITECTURE.md Lighting; walls hold the light back, 175, 177) | What glows (a tile, or a litter or hanging kind) and how: colour, reach, flicker, how much dark it lifts (roadmap 164); share, a part of a tile kind's tiles, and beam, a shaft from above (168). A new glowing tile or piece gets a row there |

## How a floor is built (`genFloor`, in order)

1. The zone's one-room floor (its walls, lava, the landing, the ladder up, its door).
2. The band: a landmark or an unbeaten guardian's hand-built room, else the band's shape; the Deep borrows a band.
3. A rare modifier (dark, rich seam).
4. Rocks, cracked walls, and the rock the ladder hides under (never one in a sealed pocket).
5. The floor's type: the ladder you took decides it; by the lift or the entrance, plain or busy.
6. Light, ice and water.
   After 5: the band's set-pieces on a plain or busy floor (roadmap 167), with their own seed.
7. Name and theme, the deepest floor, then the layout hook (the type's pieces), then `mine:floor` (creatures, chests, the type's setup).

Each stage that draws random numbers has its own seed (`floorRoll(purpose, n)`), so changing one stage never shifts another, and every saved day keeps its floors.

## How floors are progressed

- The entrance and the lift give a plain floor (or a busy one). The lift stops every five floors, or at every floor once the mine lift is funded.
- Every way down (the ladder rock, a cleared busy floor, a fallen guardian, a type's own goal) goes through `openWay`. In a zone with floor types, it opens **two marked ladders**, each with a type drawn for the floor below (one unmarked ladder before a landmark or a lair).
- Taking a ladder: `enterMine(n + 1, zone, thatType)`.
- **The rule:** a type with its own way down (`own`) always has one. If its pieces could not be placed, the engine opens a plain way down.

## Two farmers on a floor (449)

There is one floor at a time, shared. Whoever comes in while the other is down there joins their floor, at its landing, and it stays as it was; whoever takes a ladder brings the other along. The floor lasts until the last farmer leaves.

A hazard must run and hurt whichever farmers are there, not only you: its clock is `addFloorClock(fn)`, it resets in `onFloorGone(fn)`, it reaches people with `everyoneOn('mine', fn)` (as each farmer, so `me()`, `hurtPlayer` and `notify` are theirs), and what it remembers of a farmer is kept for each. `tests/two-in-the-mine.test.mjs` runs each hazard with both, and with farmer two alone.

## Adding things

**A tile.** Its line in `data/tiles.js` (a letter not in use, `solid` if it blocks bodies, `route` for how it stands in a mine, `under` for the ground beneath it) and its art in `render/tiles.js` (`PROP_ART`). Never add a solid mine tile without its `route`: reachability checks read it.

**A floor type.** Its row in `data/floors.js` (name, goal, `from: { zone: floor }` for each zone that offers it, weight, reward, `own`, `band` if it belongs to one); a module in `systems/floortypes/` calling `defineFloor(key, { layout, onFloor, update, onSlain, onFish, onCleared, tiles, ready, goal, openGoal, icon })`; a line in `systems/floortypes/index.js`; a test in `tests/floors.test.mjs`. `tests/mines-engine.test.mjs` fails until the type has words, a module and its own icon. Place solid pieces with `standOn` so nothing is cut off; end a goal with `finish(x, y, line)`.

**A band.** An entry in the zone's band list (for the Hollow, `BANDS` in `data/hollow.js`): range, look (a cave theme in `render/tiles.js` CAVE_COLS and `tools/sprites/terrain.py` THEME, PATTERN and WALL; its mood in `data/caveMood.js` and its sounds in `data/ambience.js`: `tests/cave-mood.test.mjs` fails until every band's look has one), shape (a generator in `systems/hollowGen.js` returning `{ grid, pockets, shortcuts }`), its numbers, landmark and guardian plans, and the gear it favours (`BAND_GEAR` in `data/affixes.js`). Tests: every floor reachable, its landmark and guardian.

**A zone's bands and floor types (v382: the Sunken Cavern has them).** In its `data/zones.js` entry: `bands: { list, of, special }` (with `bandIn` and `specialAt` from data/bands.js), `types: true`, `lift` and `modifiers` if they apply, `beaten(S)` once it has guardians, and a `from[zone]` on each floor type it offers. Its band list can reuse shapes with its own numbers, or add shapes (the Cavern's Drifts: `dunes`). A band's `kinds` limits its creatures. The engine, ladders, signs, rewards and the way-down rule then work there unchanged. A door placed on a built floor never seals ground off (`sealCutOff`). A shape may return `features` (the Buried Streets' tombs) for its band's systems: `MINE.features`. A zone's deepest band may borrow the bands above it (`borrow`, `doubleFrom`, `overlays`: data/bands.js `deepIn`, through the zone's `bands.deep`), as the Hollow's Deep and the Cavern's Abyss do. A zone without a lift lists its earned starts with `starts: true` and its guardians in its `record(S)` (data/zones.js `startsIn`).

**A floor modifier.** `MODIFIERS` and `modifierOf` in `data/hollow.js`, applied in `genFloor` stage 3.

## Lairs: the guardians' fights (roadmap 263)

Every boss calls creatures at its health marks and quickens in its rage (`systems/monsters.js` bossTurn). On top, each has a fight of its own:

- **Its attack** (`move`): one no other guardian has, on a clock, always shown on the ground (a `mark`) at least half a second before it lands. In its rage it comes sooner (RAGE).
- **Its guard and its opening.** It takes GUARD less until its room throws it open (`throwOpen`). That hurts it (CRASH of its full health, never the last of it), and for `open` seconds it stands still, does no harm by touch and takes OPEN more. Openings never overlap.
- **Its room** (`piece`): what throws it open. Worked by hand (`verb`), walked over (`flat`), or set off by the boss itself (no verb; `look` hints at it). Each rests before it works again. Or they come and go (355, `loose`): `at` holds only the first ones, the module lets more down with `letDown(F, x, y)` as the fight goes, and a used one is gone after `rest`. A mine lair's stand there from the moment the boss rises; the Briarwild's and the crypt's (`map`) always do.

- **What a room is worth.** Using it must beat ignoring it on time, and should not cost more health. `node tools/lair_duel.mjs --why` says what the health went to: the boss, the creatures it called, or lasting harm. Levers in `piece`: `open`, `reel` (harmless seconds as an opening ends), `binds` (its creatures are held with it), and its reach. `walk` tells `pace()` how much of an opening goes on getting back to it.
- **Its stages** (`stages`, 264): one for each of its health marks (`boss.marks`). Each lays new numbers over `move`, so its own attack grows: twice, wider, from both sides. The first stage teaches the attack, the second adds to it, the third is the climax. Grow the pattern and never `dmg`. The boss stands still for TURN seconds as a stage begins, and `hint` tells the player what is new once they know the room. A module reads `F.D` (this stage's numbers) or `F.stage`; `volley()` repeats a blow.
- **Its mood** (`title`, `last`, `mood`, 264; `systems/lairMood.js`): how it comes in (ENTER seconds, no blows), the light it sheds, the room's wash and air, deeper at each stage (ROOM), and how it falls. Its cry is the sound `<kind>Roar` and its music the track with `guardian: '<kind>'`. This file only draws and sounds: it never changes a fight.
- **Its way to you** (268; `systems/chase.js`): straight, or round what stands between, so cover buys time and never safety. `tests/chase.test.mjs` tries it in every lair, a boss added later included.
- **Meeting it** (319; `data/bossScenes.js`, `systems/bossScenes.js`): the first time, a scene shows its room's piece, then the boss coming in, then its name; after that it comes in live. The world is held meanwhile, so nothing of the fight runs. `boss:enter` is said once either way.
- **Room to rush** (319): a boss with `move: 'charge'` needs a floor its rush fits in. `tests/boss-scenes.test.mjs` counts the rushes that run their full length from everywhere in the room: a quarter at least, unless the boss is meant to be baited into things (`bump`, the Rimehorn). 323: its room may be up to 28 x 19 (the others are fought on one screen, 24 x 16), its pieces stand most of a rush apart, and those it is baited into have two open tiles all round. `node tools/lair_duel.mjs --room` says how its rushes end in real fights, and for any boss how many blows leave no way out: enlarge a room only for a number there. Pieces too far apart make a fight longer and not better.
- **It knows where you are** (323; `LAIRWIDE` in `data/monsters.js`): `notice` further than its room is across, so it never stands idle while you are in it.
- **Its pace** (320; `BACK`, `CALM`): back on its guard it reels (`piece.reel`: harmless, so you can get clear), then attacks after `BACK` seconds, however long it had left to wait when it was thrown open. At no stage do more than `CALM` seconds pass with nothing of its own to step out of. `tests/lairs.test.mjs` measures both for every boss.
- **Its art** (266; `art/guardians/<kind>.png`, `render/guardianArt.js`): its own strip, never a lesser creature's made bigger. It shows a step, gathering itself, the strike and being thrown open, with a glow that grows with the stages and gutters while it is open, and another body for its last stage, which should show what its last `callLines` says. How far either side of its middle your blows land is measured from the art (267); `boss.body` overrules it.

The room is a help and never a lock: every guardian can be beaten without it, only more slowly. Working it must always beat ignoring it on time. Check with `node tools/lair_duel.mjs` before and after any change; `tools/delve.mjs` seldom gets as far as a guardian.

**A mark** (`mark()` in `systems/lairKit.js`) can follow whom it is aimed at until it settles (`aim`, `lock`) and pass over some farmers (`spares`) (321). Leave time to walk out from its middle after it settles: `lock` over `r` / 62.

**Adding a boss.** After its MONSTERS entry (ARCHITECTURE.md, Boss):

1. Its entry in `LAIRS` (`data/lairs.js`): title, last, goal, tip, move, piece, stages, mood. Its pieces stand in a layout no other room has, and never four at the corners of a box (355, held by `tests/lairs.test.mjs`). Leave room round the pieces and keep the way out clear.
2. A module in `systems/lairs/` calling `defineLair(kind, { attack, ... })`, and its line in `systems/lairs/index.js`. `lairKit.js`'s header lists everything it can define.
3. Its piece's art (272): a row in `tools/sprites/lairs.py` (used in two frames, half ready, ready in two) and its name in `LAIR_SHEET` (`data/sprites.js`); for any new kind of mark, a row in `LOOKS` (`render/lairArt.js`), with its pictures in `LAIR_FX`.
4. A row in `WORK` in `tests/lairs.test.mjs` (how its room is worked), and in `KIT` in `tools/lair_duel.mjs` (what a farmer has by then).
5. Its scene (319): a row in `BOSS_SCENES` (`data/bossScenes.js`): `look`, the tile of its piece to show, and one `line` (`tests/boss-scenes.test.mjs` fails without it).
6. Its cry `<kind>Roar` (`audio/sfx.js`, `data/audio.js`) and its track (`data/musicTracks.js`, `guardian`), recorded with `node tools/render_audio.mjs <ids>`; `callLines` in its MONSTERS entry, one a stage.
7. Its strip `art/guardians/<kind>.png` (`art/README.md`, Guardians), `python3 tools/sprites/build_art.py` (`tests/guardian-art.test.mjs`).

`tests/lairs.test.mjs` fails until all of it (but `KIT`) is done.

## Room to stand in (roadmap 191)

A band's `size` and its shape's own numbers (`caverns`, `radius`, `width`, `chamber`) set how big its rooms are; `rocks` is a share of the open floor, so a larger floor needs a smaller share to keep its rocks and ore. `tests/cave-rooms.test.mjs` holds each widened band to a great chamber and to the rocks it had. Every extra step costs a run time: compare `node tools/delve.mjs` before and after.

## Rules

- Floors are rebuilt every visit: nothing about a floor is saved except what the player keeps (`G.S.hollow`: guardians beaten, the camp's fire, the ward, the smelter, the anvil).
- A type keeps its state in `state()` (floorKit), fresh each floor, never on `MINE` or in module variables.
- Art goes in `src/render/`; systems call it.
- A tile changed in place (a rock broken, a ladder opened, rubble falling) is announced with `retile('mine', [[x, y], ...])`, which repaints only those tiles; `world:changed` redraws the whole floor (8 ms, about 35 ms on a slow phone) and is for a floor built or reshaped.
- `node --test 'tests/*.test.mjs'` and `node tools/balance.mjs` before a pull request (CLAUDE.md).
- A change to a mine's difficulty (a band, a mechanic, creatures, floor types, rocks): run `node tools/delve.mjs --zone <zone>` before and after, and put the comparison in the pull request (time and health a floor, how deep a run gets). For the Duskmarch, its zones are `gloamwood`, `tangle`, `briarwild`, `mournfield`, `court`, `barrow`, `crypt`, or `duskmarch` for all of them (`tools/venture.mjs`): what each leg of a visit costs and where visits end.

# Building the world: the workflow

Nuno's goal (October 2026): Hollowmere should read as one real place, not a set of separate screens. Villages
laid out the way people would build them, more places to go, more people living in them, and a world that
changes around you. This file is the checklist for every change that adds or moves a map, a building or a
person's home. It sits on top of the feature loop in `CLAUDE.md`; changes to how a neighbour lives also go
through `docs/NPC_LIFE.md`. The items are the "A real world" track in `ROADMAP.md`.

## Where the world stands today

- The screen is `W` x `H` = 24 x 16 tiles (`core/constants.js`). Since v156 and v157 (roadmap 75g, 75h) a map can
  be larger: the camera follows the farmer and the rules read the map's size from its grid (`sizeOf()` in
  `data/maps.js`). Never use `W` and `H` for a map's size; they are the screen's. Mine floors were one screen by
  design until v366 (roadmap 120a): each Hollow band now sets its own floor size (data/hollow.js; the Rootways 36 x 24),
  so its floor shape has room for tunnels, islands and halls (docs/sketches/120-hollow-by-depth.md). The hidden grove (40 x 24, v158) is the first larger map; the village (40 x 28) and the town (40 x 24)
  followed in v159 (roadmap 75c, docs/sketches/75c-village.md), and the mere (40 x 28) in v160 (75d). Saltreach Beach is a bay of 40 x 26 since roadmap 210 (data/beach.js), and the island 60 x 44 with a 36 x 24 dig site since roadmap 274 (data/isle.js, grown in code round the old landing). The farm is
  64 x 48 for every layout (roadmap 118b, data/layouts.js `big`); farms from before grew east and south to it in v341 (118c).
- **Grow east and south when you can.** Tiles keep their coordinates, so saved things (stumps, forage, placed
  objects, a farmer standing there) stay put and no migration is needed. Growing west or north shifts every
  coordinate on the map and needs a migration step (step 5).
- Maps live in `data/maps.js` (a `*Grid()` function each, `MAPS[id]` with `exits`); cottages and venues are
  built from `data/homes.js` and `data/venues.js`; neighbours and their days in `data/npcs.js` and
  `data/schedules.js`.
- The joins between maps are written on both sides by hand: an exit on one map and its return on the other.

## The test: would someone have built it like this?

A place feels real when:

1. **It has a reason to exist.** Every map answers what it is for: work (a mine, a dock, a mill), trade (shops),
   homes, or somewhere to go (a view, a shrine, a fishing spot). A map that is only "more trees" is padding.
2. **It grew around something.** Villages grow along a road, round a square, a well, a harbour or a bridge.
   Houses face the lane, with their door onto it (drawn in the middle of the bottom row: only that tile goes in, 170), a path, a garden or yard behind or beside, and a fence or
   hedge between neighbours. Shops sit where people pass; the smithy is at the edge (noise, fire); the clinic
   and the hall at the centre.
3. **It fits its neighbours.** A road that leaves the east edge of one map arrives at the west edge of the
   next, at the same height. Rivers, cliffs and the coast carry on across the join. The terrain says where you
   are: sand by the sea, rock up the mountain, mud by the mere.
4. **People belong to it.** Everyone who lives on a map has a home there, a job or a reason to leave it, and
   a way they walk. A house with nobody in it is a set, unless the story says why (for sale, a ruin, a
   neighbour away).
5. **It changes.** Seasons, weather, time of day and the player's work show on the map: lit windows at night,
   snow on roofs, a bridge you rebuilt, a shop that opens after a town project.
6. **It is ours.** Original names, layouts and art, drawn in code (PROJECT_INSTRUCTIONS rule 1). Stardew is
   the counterpart for roles and scale (how many villagers, how far a walk), never for a map's shape.

## Decor indoors

A note ("A wedding photograph, in a frame he made") is a promise: the art has to show it (roadmap 229). A piece in a
floor plan (`data/interiors.js`, `data/venues.js`) has a kind, which says how it is built, and one of these says what
makes this one different. All of them live in `src/render/decor/`.

| Option | For | Add a new one in |
|---|---|---|
| `top: ['kettle', 'cup']` | things on or in a piece, left to right, two to a tile at most. A list of lists is rows: each shelf of a pantry, or back to front on a deep table | `things.js` |
| `quilt: 'hexagons'` | what lies on a bed | `quilts.js` |
| `hang: 'thyme'` | what dries on a rail of herbs or hangs on nets | `hangs.js` |
| `books: 'atlases'` | whose books a bookcase holds | `books.js` |
| `pic: 'wedding'` | a picture of its own: paintings, maps, trophies, blackboards, signs, and things that are one of a kind | `paintings.js`, `charts.js`, `trophies.js`, `boards.js`, `hung.js`, `stands.js` (on the floor) |
| `plain: true` | the kind's own drawing already shows what the note says, or the note promises nothing to see | |

To add decor:

1. Look for what you need: `node tools/decor_sheet.mjs --only things` draws every thing, quilt and hanging by name. Reach
   for `top`, `quilt` or `hang` before a `pic`: they work in every room and in every colour.
2. If it is not there, add one function to the table above. No other code changes. `parts.js` has letters, skies, hills
   and trees to share. A kind of piece that never held anything needs a line in `SURFACE` (`decor/index.js`).
3. Name it in the floor plan, with the note.
4. `node tools/decor_sheet.mjs --rooms nell` (seconds) draws every piece of the room beside its note. Cover the words:
   if you cannot tell what it is, it is not done.
5. `node --test tests/decor.test.mjs`. It fails when a note has nothing to show it, a name is not drawn, an option is
   ignored by the piece it is on, things are crammed or fall off, or two pictures are the same.

**The farmhouse (roadmap 313).** It has no floor plan: `houseGrid` (`data/maps.js`) lays its rooms from the upgrades and
renovations, and `data/houseRooms.js` says which pieces stand on each built-in tile. Something new built in needs its tile
there, a line in `FITTINGS`, and pieces that stay on their own tiles: farmers have furniture on every other one
(`tests/farmhouse.test.mjs`). Redraw a kind in `render/interiors.js` and every room that has it follows, this one too.

**The year (roadmap 231).** Windows, hearths, `flowers` pots and vases follow the date by themselves, with nothing to set in
the plan: `systems/indoors.js` works out `G.outlook` for each view and `render/decor/seasons.js` draws from it. The view
outside is by season (sand and a cactus in the desert), `SILLS`, `POTS` and `POSY` hold a season's plants, and `DRESS` holds
one entry per festival: what hangs on its garland and what stands on the sill. **A new festival needs an entry in `DRESS`**;
the tests fail without one, and one in `FESTIVAL_SETS` (340, `data/festivalSet.js`: what stands in the village square,
pictures in `render/festivalSet.js`). Rooms are dressed from `DRESS_DAYS` before the festival (`data/festivals.js`), except the
farmhouse and the desert. A sill's plant goes by the window's column: every third column stays bare.
`node tools/decor_sheet.mjs --only seasons` draws every season and festival on one sheet.

**The shelf for your gift (roadmap 232).** Each neighbour whose home has an inside gets one `keepsake` piece:
`1: ['keepsake', { by: 'ines' }]`, on the lower wall face over open floor, clear of windows. It shows the latest gift they
loved (`systems/keepsakes.js`), with the item's own icon and words. **A new neighbour's home needs one**; the tests fail
without it.

## The front of a home

Each neighbour's house (roadmap 271) says who lives there from the lane. The test: cover the name and see if you can still tell (`node tools/homes_sheet.mjs --only outside`). A shop's front (roadmap 303) says what it sells the same way: by its shape first (a false front, a chimney, a gable, a barn), then what stands outside it, then its sign. Its door stays in the middle, 17 to 30 px from the left, where people walk up to it.

- **Three things carry it**: a roofline no neighbour shares, walls of what they work with, and one large sign of their trade over or beside the door. Small props alone do not read at 16 px a tile.
- **Fixed**: three by two tiles, the door in the middle of the bottom row, no more than about 14 px of roof over the top, nothing in front of the door. The map, the door and the paths do not change with the picture.
- **Where it goes**: `art/buildings/cottage.<id>.png`, one picture with four frames: summer, winter, the lit glass and the marks for smoke or a clock (`art/README.md`, "Buildings"). Then `python3 tools/sprites/build_art.py`. Nothing about a front is written in code.
- **What moves on a building** (water, bunting, a mailbox) goes through `onBuilding()` in `render/buildings.js`. A layer under 50 is painted over by the building; `tests/houses.test.mjs` fails on one.

## The pass for each change

1. **Sketch the place first, in words and a grid.** Before code: what the map is for, who lives or works
   there, where it joins the world, and an ASCII sketch of the layout. Put it in the PR so Nuno can correct
   the place before the code.
2. **Find the counterpart by role.** Size of the village, number of neighbours, how far the farm is from the
   shops, what a new area unlocks. Our names and shapes only.
3. **Data first.** The grid, exits, objects and decor in `data/maps.js`; bushes, boulders, tree stands and ground cover in `data/scenery.js` (v195, clear of everyone's spots: `tests/scenery.test.mjs`); homes in `data/homes.js`; people in
   `data/npcs.js` and `data/schedules.js`. Logic in `src/systems/` only when a map needs a new rule (a door
   that opens later, a seasonal path). Art for new tiles in `render/tiles.js` and a row in ARCHITECTURE's
   tile table.
4. **Join both ways.** Every exit has a return that lands on a walkable tile beside the matching exit, facing
   away from it. The world test (below) checks this for every map.
5. **Moving things breaks saves.** Moving a building, a door, an exit or a home changes where saved things are:
   the player's position, placed objects, a neighbour mid-walk, crops and machines on that map. Add a step in
   `core/migrations.js` that moves or returns them, and test an old save loading on the changed map. Moving
   the farm itself is off limits without Nuno (CLAUDE.md: stop and ask).
6. **Keep the walks working.** Every neighbour's route still reaches every place in their day after a map
   changes. `tests/week.test.mjs` must pass; a new map or home adds its people to it.
7. **Test what a player would notice.** In `tests/*.test.mjs`: every map is reachable from the farm, every exit
   lands on a walkable tile with a way back, every door leads somewhere, no home or shop door is walled in,
   every neighbour sleeps in a home that exists. `tests/world.test.mjs` (v155) checks all of this for every map;
   a new way in that is not an exit tile (a door you face, a ride) goes in its WAYS table, a tile that opens in
   play in its GATES.
8. **Walk it in the browser.** Playwright: enter the map from every exit, walk to every door, screenshot it by
   day, by night and in winter. No console errors, nobody walking through a wall, an old save still loads.
9. **Docs.** GAME_DESIGN's map list, ARCHITECTURE's tile table if tiles were added, a CHANGELOG entry, and
   the "Where the world stands today" section above when the shape of the world changes.

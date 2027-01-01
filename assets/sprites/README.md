# Sprite sheets

PNG pixel art loaded by `src/render/sheets.js`, laid out as described in `src/data/sprites.js`. These files are definitive: code-drawn art is only a fallback when a sheet is missing or invalid.

Rules (PROJECT_INSTRUCTIONS rule 3): original art or a permissive licence (CC0, CC-BY), credited below. Never Stardew Valley sprites or edits of them, not even as placeholders.

## person3-0.png to person3-4.png

One sheet in pages of 128 bands (`PERSON.pages`, `PERSON.pageBands`; 183f), so no image is over 4096 px tall for a phone's GPU; `render/sheets.js` loads them as one sheet and `band()` finds a band's page. The only person sheet (183f retired the 16 x 20 `person.png` and 16 x 32 `person2.png`). 183b: the chibi people, 24 x 32 frames, the feet at (12, 32), built from Nuno's full-colour `art/person3/body.png` by `tools/sprites/person_full.py` into `src/data/personSheet3.js`. Bands hold greys (where each pixel's brightness falls in its part's range) recoloured by gradient map (render/ramp.js `gradient`); the ink band is drawn as it is. Columns: four views by four walking steps, then a seated frame per view (183c). 183c adds a band per face style and layer (`eyes:wide|eye`, `brows:thick|brow`, `mark:mole|skin`...), from `art/person3/faces.png`.

## animals.png

320 x 320 (318). Every tame animal: the coop's, the barn's, Tamsin's in the village pen and the horse. Frames are 32 x 32, facing right (mirrored in code), the feet on the bottom row, the animal's middle at x 16. Colours are drawn in; nothing is tinted. Layout: `ANIMALS` in `src/data/beasts.js`; drawn by `src/render/beasts.js`.

- **Columns (10), the poses (`FRAMES`):** stand, walk 1 to 4, feed (head at the grass), chew, look, call, rest.
- **Rows (10):** chicken, duck, rabbit, mossback, cow, goat, sheep, pig, strider, horse (`ANIMALS.rows`).
- No ground shadow (roadmap 179): the game's lighting engine casts it (data/casters.js). A sheet of something that stands never paints one (tests/castshadows.test.mjs).
- To repaint: change the letters in `tools/sprites/beasts/<kind>.txt` and run `python3 tools/sprites/beasts.py`, or paint over the PNG in place (the script then keeps yours). To add one: a row at the end, its name in `ANIMALS.rows`, its size and habits in `BEASTS`.

## pets.png

320 x 320 (318). Frames, feet and columns as animals.png. The village cat, Pudding, uses the cat's bands in her own grey (`CAT.look`).

- **Rows (10 bands), one per kind and layer:** cat body, cat acc, cat ink, dog body, dog acc, dog ear, dog ink, turtle body, turtle acc, turtle ink.
- Tinted like the people: body and acc become the pet's two look colours, the dog's ear its ear colour; ink is drawn as is (outline, eyes, the turtle's skin).
- Hats are drawn in code at `PETS.hat`, a spot for each pose (`src/data/beasts.js`): move a head in the art and move its spot, there and by its pose in `tools/sprites/beasts/<kind>.txt`.

## birds.png

240 x 264 (roadmap 212; 274 added the scarlet parrot). Frames are 24 x 24, facing right (mirrored in code), the bird's feet at (12, 23); colours drawn in. Built by `tools/sprites/birds.py`, which preserves this PNG unless `--rebuild-birds` is passed. If the layout changes, raise `BIRDS_SHEET.rev` in `src/data/sprites.js`.

- **Columns (10):** stand, look up, peck (beak on the ground), hop (legs tucked), take off, wings up, wings level, wings down, bending (on the way to a peck and back), preen.
- **Rows (11):** a species each (`BIRDS_SHEET.rows`): sparrow, robin, blue tit, goldfinch, bullfinch, crow, gull, parrot, lorikeet, quail, scarlet parrot.

## dunes-sand.png, dunes-rock.png, dunes-palms.png, dunes-bits.png

256 x 256, 256 x 304, 168 x 64, 160 x 16 (roadmap 273). The Dunes' ground, ridges, palms and small things, painted directly: what each part is, `art/README.md`, "The Dunes' land". Layout: `src/data/dunesLand.js`; drawn by `src/render/dunesLand.js`; first drawn by `tools/sprites/dunes_land.py`.

## films.png, bones.png

792 x 200 and 80 x 60 (roadmap 316). The picture house's films and the museum's great skeleton, painted directly: `art/README.md`, "The films and the great skeleton". Laid out by `src/data/showArt.js`, drawn by `src/render/showArt.js`; first drawn by `tools/sprites/show_art.mjs`.

## quarry-floor.png

384 x 512 (roadmap 315). The quarry's floor, bare and under it in snow, painted directly: `art/README.md`, "The quarry's floor". Laid by `src/data/quarryFloor.js` and `src/render/renderer.js`; first drawn by `tools/sprites/quarry_floor.py`.

## dunes-gate.png, dunes-ruins.png, dunes-ribs.png, dunes-sisters.png, dunes-wagon.png

416 x 140, 144 x 48, 480 x 176, 160 x 72, 288 x 64 (roadmap 277). The Dunes' landmarks, painted directly: what each cell is, `art/README.md`, "The Dunes' landmarks". Layout: `MARKS` in `src/data/dunesLand.js`; drawn by `src/render/dunesMarks.js`. First drafts: `tools/sprites/dunes_marks.py`.

## dunes-vault.png, dunes-sun.png

256 x 176, 320 x 120 (roadmap 278). The Sun Vault's floor, border, floor sun and carved walls; and the mirrors, eyes, doors, chests and hoard. What each cell is: `art/README.md`, "The Sun Vault". Layout: `ROOMS` and `MARKS` in `src/data/dunesLand.js`. First drafts: `tools/sprites/dunes_vault.py`.

## ducks.png

96 x 72 (roadmap 215). Frames are 24 x 24, facing right (mirrored in code), the last row of the duck (row 16) on the waterline; colours drawn in. Built by `tools/sprites/ducks.py`. The hull under the water and the ripples are drawn in code (`src/render/wildlife.js`).

- **Columns (4):** two of swimming (the head pushes forward), tail up to feed, preen.
- **Rows:** drake, hen, duckling (`DUCKS_SHEET.rows`).

## isle.png

256 x 619 (roadmap 274, redrawn and grown in 275). The island's own pictures at their own sizes, colours drawn in; where each one is: `ISLE_SHEET.frames` in `src/data/sprites.js`, its size: `ISLE_FRAMES` in `src/render/isle.js`. Paint over it freely and run `build_art.py`. First drawn by `tools/sprites/isle.mjs`, which never writes over it unless given `--rebuild`.

## guardians.png

The bosses at their own size (roadmap 266): 96 x 80 frames, 8 across, 4 rows a boss (body, glow, both again for its last stage), facing right, the feet on row 76. Colours drawn in. Built from `art/guardians/` by `tools/sprites/guardian_sheet.py`; layout in `src/data/sprites.js` GUARDIANS and `src/data/guardianSheet.js`.

## statues.png

Aurel's statues of the guardians (roadmap 297): 36 x 50 frames side by side, the foot of the plinth on row 48. Carved from the first frame of each painting in `art/guardians/` by `tools/sprites/statues.py` when the guardians' sheet is built; never edited by hand. Layout in `src/data/guardianSheet.js` STATUE_ART.

## monsters.png

Built from the editable art in `art/monsters3/` (`art/README.md`) by `tools/sprites/monsters.py`; never edited by hand. Frames are 24 x 24, the monster's feet at the bottom centre (x 12, y 24); flyers are drawn at their resting height and bobbed in code.

- **Columns (4):** the animation frames (v265; for the slime and moss slime: resting, landing, taking off, mid-hop). v268, v269 (87c2, 87c3): every kind has four frames and a shape of its own; a mimic asleep draws its kind's `sleep` shape (the gourd lurker's pumpkin), else the pebble crab's rock.
- **Line bands (v265):** each shape's outline is its own band, drawn white and tinted in code: a dark shade of the body colour, or the kind's `rim` (a lighter outline for dark kinds). The band order is generated with the sheet into `src/data/monsterSheet.js`.
- **Rows (48 bands), one per kind and layer:** the order is `MONSTERS.layers` (generated: `src/data/monsterSheet.js`) (body, then glow for the magma sprite and ember golem, then ink, per kind). v228: the chargers' four shapes (beetle, boar, ram, hound) come last; each is shared by two kinds tinted differently (`MONSTERS.kinds[kind].shape`), drawn facing right and mirrored in code when facing left. The ram and hound have a glow band, which every kind using them tints. v253: the pebble crab (awake, and asleep as a plain rock: `crabrock`), the burrow mole up in its hole, and the soot puff come after them; a burrower under the floor is a mound drawn in code. v254: the lava lurker last; dust devils and the ash swarm use the puff's bands (`shape: 'puff'`). v255: the spitter (body, glow, ink), shared by the three spitters; the glow is its mouth, tinted to its globs. v257: the wisp (body, glow, ink: the lantern wisp and tomb shade) and the shell (body, ink: both shellbacks); the storm wing uses the bat's bands.
- Tinted like the people: body becomes the monster's colour (white while hurt), glow the kind's glow colour; ink is drawn as is.
- No shadows in the sheet: `MONSTERS.kinds[kind].shadow` is each kind's footprint, from which the lighting engine casts its shadow on the ground (roadmap 179).

## crops.png

112 x 1408. Frames are 16 x 32, a row a crop in the order of `CROPS_SHEET.order` (`src/data/sprites.js`). The lower half of a frame lies over the crop's tile, the upper half over the tile behind it.

- **Columns (7):** seed, sprout, young, grown (in flower or bud; also a picked plant until it fruits again), ripe, dead, item (`CROPS_SHEET.cols`). Which one shows when is `cropStage` in `src/data/crops.js`.
- **item** is what you pick, as the Bag, the shops and the chests show it: 16 x 16, in the lower half of its frame. Wild and fiber seeds have none, as what they give is another item.
- Colours are drawn in and nothing is tinted: paint any frame as it should look. Then run `python3 tools/sprites/build_art.py`, which also reads how tall each crop stands (`src/data/cropSizes.js`; one of 17 px or more goes see-through while a farmer is behind it).
- Keep the plant's foot on row 29 (from 0) and the ripe crop's fruit where a plant in the next row does not cover it: about 10 px of a 24 px plant reach over the row behind.
- No shadow on the ground. The ripe sparkle is drawn in code.
- **A new crop:** its key at the end of `CROPS_SHEET.order` and a function of its name in `tools/sprites/crops.py`. Rows you have painted are kept. A test fails for a crop without its row.

## items.png

160 x 240. Frames are 16 x 16, ten a row, in the order of `ITEMS_SHEET.order` (`src/data/sprites.js`): the picture of each item that has no sheet of its own, for the Bag, the shops, the Fish log, the fishing line and whatever is picked up. So far the fish, the orchard fruits, animal goods, materials, gems, museum pieces, bait, the odd finds and the plain artisan goods (butter, flour, oil).

- Colours are drawn in and nothing is tinted: paint any frame as it should look, then run `python3 tools/sprites/build_art.py`. Fish look left. Leave a pixel clear at the edge where you can, for the dark outline.
- Something not found yet shows as its dark outline, so two items must not share one (a test checks).
- **A new item:** its key at the end of the order and a function of its name in `tools/sprites/items.py`. Frames you have painted are kept.

## goods.png

48 x 144. What artisan goods and seeds come in: a row for each kind in the order of `GOODS_SHEET.order` (`src/data/sprites.js`), three 16 x 16 columns.

- **back:** what is behind, with the dark outline. **fill:** the contents, in greys: #999999 becomes the ingredient's own colour, lighter greys lighter and darker ones darker. **front:** glass, lid, label.
- The game puts the ingredient's own picture in, so there is nothing to draw for a new crop or fish: repaint the strawberry and its jar, juice and seed packet follow. Where it goes, and whether it is half size or browned, is `GOODS_SHEET.holds`.

## forage.png

128 x 80. Frames are 16 x 16 over the tile, 8 a row, in the order of `FORAGE_SHEET.order` in `src/data/sprites.js`. Colours are drawn in. The sparkle is drawn in code.

## trees.png

1008 x 384 (roadmap 304). Fruit trees, 48 x 64 cells with the tree's own tile at (16, 48), as on woods.png. Built by `tools/sprites/trees.py`.

- **Rows (6):** a tree each, in the order of `TREES_SHEET.rows` (`src/data/sprites.js`).
- **Columns (21):** stages 0 to 4 in spring, then in summer, autumn and winter; last, one fruit as it hangs, its middle at (24, 32).
- The game hangs up to three fruit at `TREES_SHEET.spots`; repaint a crown and keep leaves under those spots (`tests/farm-trees.test.mjs` checks).
# Sprite sheets

PNG pixel art loaded by `src/render/sheets.js`, laid out as described in `src/data/sprites.js`. These files are definitive: code-drawn art is only a fallback when a sheet is missing or invalid.

Rules (PROJECT_INSTRUCTIONS rule 3): original art or a permissive licence (CC0, CC-BY), credited below. Never Stardew Valley sprites or edits of them, not even as placeholders.

## person3-0.png to person3-4.png

One sheet in pages of 128 bands (`PERSON.pages`, `PERSON.pageBands`; 183f), so no image is over 4096 px tall for a phone's GPU; `render/sheets.js` loads them as one sheet and `band()` finds a band's page. The only person sheet (183f retired the 16 x 20 `person.png` and 16 x 32 `person2.png`). 183b: the chibi people, 24 x 32 frames, the feet at (12, 32), built from Nuno's full-colour `art/person3/body.png` by `tools/sprites/person_full.py` into `src/data/personSheet3.js`. Bands hold greys (where each pixel's brightness falls in its part's range) recoloured by gradient map (render/ramp.js `gradient`); the ink band is drawn as it is. Columns: four views by four walking steps, then a seated frame per view (183c). 183c adds a band per face style and layer (`eyes:wide|eye`, `brows:thick|brow`, `mark:mole|skin`...), from `art/person3/faces.png`.

## animals.png

320 x 320 (318). Every tame animal: the coop's, the barn's, Tamsin's in the village pen and the horse. Frames are 32 x 32, facing right (mirrored in code), the feet on the bottom row, the animal's middle at x 16. Colours are drawn in; nothing is tinted. Layout: `ANIMALS` in `src/data/beasts.js`; drawn by `src/render/beasts.js`.

- **Columns (10), the poses (`FRAMES`):** stand, walk 1 to 4, feed (head at the grass), chew, look, call, rest.
- **Rows (10):** chicken, duck, rabbit, mossback, cow, goat, sheep, pig, strider, horse (`ANIMALS.rows`).
- No ground shadow (roadmap 179): the game's lighting engine casts it (data/casters.js). A sheet of something that stands never paints one (tests/castshadows.test.mjs).
- To repaint: change the letters in `tools/sprites/beasts/<kind>.txt` and run `python3 tools/sprites/beasts.py`, or paint over the PNG in place (the script then keeps yours). To add one: a row at the end, its name in `ANIMALS.rows`, its size and habits in `BEASTS`.

## pets.png

320 x 320 (318). Frames, feet and columns as animals.png. The village cat, Pudding, uses the cat's bands in her own grey (`CAT.look`).

- **Rows (10 bands), one per kind and layer:** cat body, cat acc, cat ink, dog body, dog acc, dog ear, dog ink, turtle body, turtle acc, turtle ink.
- Tinted like the people: body and acc become the pet's two look colours, the dog's ear its ear colour; ink is drawn as is (outline, eyes, the turtle's skin).
- Hats are drawn in code at `PETS.hat`, a spot for each pose (`src/data/beasts.js`): move a head in the art and move its spot, there and by its pose in `tools/sprites/beasts/<kind>.txt`.

## birds.png

240 x 264 (roadmap 212; 274 added the scarlet parrot). Frames are 24 x 24, facing right (mirrored in code), the bird's feet at (12, 23); colours drawn in. Built by `tools/sprites/birds.py`, which preserves this PNG unless `--rebuild-birds` is passed. If the layout changes, raise `BIRDS_SHEET.rev` in `src/data/sprites.js`.

- **Columns (10):** stand, look up, peck (beak on the ground), hop (legs tucked), take off, wings up, wings level, wings down, bending (on the way to a peck and back), preen.
- **Rows (11):** a species each (`BIRDS_SHEET.rows`): sparrow, robin, blue tit, goldfinch, bullfinch, crow, gull, parrot, lorikeet, quail, scarlet parrot.

## dunes-sand.png, dunes-rock.png, dunes-palms.png, dunes-bits.png

256 x 256, 256 x 304, 168 x 64, 160 x 16 (roadmap 273). The Dunes' ground, ridges, palms and small things, painted directly: what each part is, `art/README.md`, "The Dunes' land". Layout: `src/data/dunesLand.js`; drawn by `src/render/dunesLand.js`; first drawn by `tools/sprites/dunes_land.py`.

## dunes-gate.png, dunes-ruins.png, dunes-ribs.png, dunes-sisters.png, dunes-wagon.png

416 x 140, 144 x 48, 480 x 176, 160 x 72, 288 x 64 (roadmap 277). The Dunes' landmarks, painted directly: what each cell is, `art/README.md`, "The Dunes' landmarks". Layout: `MARKS` in `src/data/dunesLand.js`; drawn by `src/render/dunesMarks.js`. First drafts: `tools/sprites/dunes_marks.py`.

## falls-rock.png, falls-water.png

The falls (roadmap 304): the rock in four seasons, 640 x 192 (160 x 96 cells), and the water and foam, 192 x 96 (`ROCK_SHEET`, `WATER_SHEET` in `src/data/falls.js`). What each holds: `art/README.md`, "The falls". First drawn by `tools/sprites/falls.py`. Original art.

## room-*.png

The farm's painted rooms (roadmap 304): five of 384 x 256, `room-stands.png` 384 x 168 (32 x 56 cells, `STANDS_SHEET` in `src/data/roomPictures.js`) and `room-sun.png` 384 x 1280. What each holds: `art/README.md`, "The farm's rooms".

## dunes-vault.png, dunes-sun.png

256 x 176, 320 x 120 (roadmap 278). The Sun Vault's floor, border, floor sun and carved walls; and the mirrors, eyes, doors, chests and hoard. What each cell is: `art/README.md`, "The Sun Vault". Layout: `ROOMS` and `MARKS` in `src/data/dunesLand.js`. First drafts: `tools/sprites/dunes_vault.py`.

## ducks.png

96 x 72 (roadmap 215). Frames are 24 x 24, facing right (mirrored in code), the last row of the duck (row 16) on the waterline; colours drawn in. Built by `tools/sprites/ducks.py`. The hull under the water and the ripples are drawn in code (`src/render/wildlife.js`).

- **Columns (4):** two of swimming (the head pushes forward), tail up to feed, preen.
- **Rows:** drake, hen, duckling (`DUCKS_SHEET.rows`).

## isle.png

256 x 619 (roadmap 274, redrawn and grown in 275). The island's own pictures at their own sizes, colours drawn in; where each one is: `ISLE_SHEET.frames` in `src/data/sprites.js`, its size: `ISLE_FRAMES` in `src/render/isle.js`. Paint over it freely and run `build_art.py`. First drawn by `tools/sprites/isle.mjs`, which never writes over it unless given `--rebuild`.

## guardians.png

The bosses at their own size (roadmap 266): 96 x 80 frames, 8 across, 4 rows a boss (body, glow, both again for its last stage), facing right, the feet on row 76. Colours drawn in. Built from `art/guardians/` by `tools/sprites/guardian_sheet.py`; layout in `src/data/sprites.js` GUARDIANS and `src/data/guardianSheet.js`.

## statues.png

Aurel's statues of the guardians (roadmap 297): 36 x 50 frames side by side, the foot of the plinth on row 48. Carved from the first frame of each painting in `art/guardians/` by `tools/sprites/statues.py` when the guardians' sheet is built; never edited by hand. Layout in `src/data/guardianSheet.js` STATUE_ART.

## monsters.png

Built from the editable art in `art/monsters3/` (`art/README.md`) by `tools/sprites/monsters.py`; never edited by hand. Frames are 24 x 24, the monster's feet at the bottom centre (x 12, y 24); flyers are drawn at their resting height and bobbed in code.

- **Columns (4):** the animation frames (v265; for the slime and moss slime: resting, landing, taking off, mid-hop). v268, v269 (87c2, 87c3): every kind has four frames and a shape of its own; a mimic asleep draws its kind's `sleep` shape (the gourd lurker's pumpkin), else the pebble crab's rock.
- **Line bands (v265):** each shape's outline is its own band, drawn white and tinted in code: a dark shade of the body colour, or the kind's `rim` (a lighter outline for dark kinds). The band order is generated with the sheet into `src/data/monsterSheet.js`.
- **Rows (48 bands), one per kind and layer:** the order is `MONSTERS.layers` (generated: `src/data/monsterSheet.js`) (body, then glow for the magma sprite and ember golem, then ink, per kind). v228: the chargers' four shapes (beetle, boar, ram, hound) come last; each is shared by two kinds tinted differently (`MONSTERS.kinds[kind].shape`), drawn facing right and mirrored in code when facing left. The ram and hound have a glow band, which every kind using them tints. v253: the pebble crab (awake, and asleep as a plain rock: `crabrock`), the burrow mole up in its hole, and the soot puff come after them; a burrower under the floor is a mound drawn in code. v254: the lava lurker last; dust devils and the ash swarm use the puff's bands (`shape: 'puff'`). v255: the spitter (body, glow, ink), shared by the three spitters; the glow is its mouth, tinted to its globs. v257: the wisp (body, glow, ink: the lantern wisp and tomb shade) and the shell (body, ink: both shellbacks); the storm wing uses the bat's bands.
- Tinted like the people: body becomes the monster's colour (white while hurt), glow the kind's glow colour; ink is drawn as is.
- No shadows in the sheet: `MONSTERS.kinds[kind].shadow` is each kind's footprint, from which the lighting engine casts its shadow on the ground (roadmap 179).

## crops.png

112 x 1408. Frames are 16 x 32, a row a crop in the order of `CROPS_SHEET.order` (`src/data/sprites.js`). The lower half of a frame lies over the crop's tile, the upper half over the tile behind it.

- **Columns (7):** seed, sprout, young, grown (in flower or bud; also a picked plant until it fruits again), ripe, dead, item (`CROPS_SHEET.cols`). Which one shows when is `cropStage` in `src/data/crops.js`.
- **item** is what you pick, as the Bag, the shops and the chests show it: 16 x 16, in the lower half of its frame. Wild and fiber seeds have none, as what they give is another item.
- Colours are drawn in and nothing is tinted: paint any frame as it should look. Then run `python3 tools/sprites/build_art.py`, which also reads how tall each crop stands (`src/data/cropSizes.js`; one of 17 px or more goes see-through while a farmer is behind it).
- Keep the plant's foot on row 29 (from 0) and the ripe crop's fruit where a plant in the next row does not cover it: about 10 px of a 24 px plant reach over the row behind.
- No shadow on the ground. The ripe sparkle is drawn in code.
- **A new crop:** its key at the end of `CROPS_SHEET.order` and a function of its name in `tools/sprites/crops.py`. Rows you have painted are kept. A test fails for a crop without its row.

## items.png

160 x 240. Frames are 16 x 16, ten a row, in the order of `ITEMS_SHEET.order` (`src/data/sprites.js`): the picture of each item that has no sheet of its own, for the Bag, the shops, the Fish log, the fishing line and whatever is picked up. So far the fish, the orchard fruits, animal goods, materials, gems, museum pieces, bait, the odd finds and the plain artisan goods (butter, flour, oil).

- Colours are drawn in and nothing is tinted: paint any frame as it should look, then run `python3 tools/sprites/build_art.py`. Fish look left. Leave a pixel clear at the edge where you can, for the dark outline.
- Something not found yet shows as its dark outline, so two items must not share one (a test checks).
- **A new item:** its key at the end of the order and a function of its name in `tools/sprites/items.py`. Frames you have painted are kept.

## goods.png

48 x 144. What artisan goods and seeds come in: a row for each kind in the order of `GOODS_SHEET.order` (`src/data/sprites.js`), three 16 x 16 columns.

- **back:** what is behind, with the dark outline. **fill:** the contents, in greys: #999999 becomes the ingredient's own colour, lighter greys lighter and darker ones darker. **front:** glass, lid, label.
- The game puts the ingredient's own picture in, so there is nothing to draw for a new crop or fish: repaint the strawberry and its jar, juice and seed packet follow. Where it goes, and whether it is half size or browned, is `GOODS_SHEET.holds`.

## forage.png

128 x 80. Frames are 16 x 16 over the tile, 8 a row, in the order of `FORAGE_SHEET.order` in `src/data/sprites.js`. Colours are drawn in. The sparkle is drawn in code.

## trees.png

144 x 64. Fruit trees. Frames are 24 x 32; the tree's tile is at x 4, y 16 in the frame.

- **Columns (6):** stages 0 to 4, then the bare winter tree.
- **Rows (2 bands):** leaf (tinted to the fruit's leaf colour), ink (trunk, snow; drawn as is). No ground shadow (roadmap 179).
- Fruit is drawn in code over stage 4.

## cover.png

64 x 448 (roadmap 418). The ground cover of the open country: flowers, ferns, stones, shells and the rest. Cells are 16 x 16, colours drawn in, laid out by `COVER_SHEET` (`src/data/sprites.js`) and drawn by `src/render/scenery.js`.

- **Columns (4):** a kind's looks. A tile always shows the same one.
- **Rows (28):** `COVER_SHEET.rows`. A plain name (`fern`) is what shows unless there is a row for the season (`fern-Autumn`) or for snow (`moss-snow`).
- Paint over any cell, then run `build_art.py`. Keep a pixel clear all round (the game shifts a cell by one so that rows do not line up), and keep the edges soft: a dark outline is for what can be picked up or cleared.
- **Another season for a kind:** its row at the end, its name at the end of `rows`, a new `rev`. `tests/cover-art.test.mjs` says what is missing.

## mounds.png

720 x 128 (roadmap 419). What shows of a creature under the ground. Laid out by `MOUNDS_SHEET` (`src/data/sprites.js`), drawn by `paintMound` (`src/render/sprites.js`), colours drawn in.

- **Rows:** a look each, `MOUNDS_SHEET.rows`: 24 x 20 cells for `earth`, `lava`, `mole` and `beetle`, 72 x 48 for the `rootgnawer`. A kind uses its own row if there is one, else the one its data names (`mound`), else `earth`. The ground is under row h - 3 of a cell.
- **Columns (10):** 4 travelling (looped), 4 coming up (they play once, in step with the tell), 2 closing over one that digs down.
- Paint over any cell, then run `build_art.py`. **A new burrowing guardian** needs a row at the foot of the sheet, with `wide` and `tall` for its shadow, and a new `rev`.

## wayside.png

720 x 80 (roadmap 419). Small things that stand by the ways: signposts, notices, fallen trunks, the hall's rubble and carts, and what the neighbours left lying about (`src/data/vignettes.js`). Laid out by `WAYSIDE_SHEET`, drawn by `src/render/wayside.js`, colours drawn in.

- **Cells:** 24 x 40, the tile being the 16 x 16 at (4, 24). A thing stands on row 38, its outline on 39.
- **Columns (30):** `WAYSIDE_SHEET.order`. **Rows (2):** as it is, and in winter.
- **A new one:** its column at the end, its name at the end of `order`, how wide and tall it stands in `stands` (its shadow; no shadow is painted), and a new `rev`. `tests/wayside-art.test.mjs` says what is missing.

## lights.png

334 x 213 (roadmap 424). What gives light: hearths, stoves, the range, the forge, lamps, lanterns, candles, the crypts' stands and lamps, and the flames that move in them. Laid out by `LIGHTS_SHEET` (`src/data/sprites.js`), drawn by `src/render/lights.js`.

- **Rows 0 to 143, three bands of 48:** main and second, in five greys that become a piece's two colours (240 lit, 255 the colour, 205 its shade, 160 its deep shade, 105 the outline), and ink, whose colours are its own. A fixture stands on row 46 of its band with its outline on 47, and is painted without its flame.
- **Columns:** `LIGHTS_SHEET.at`: a fixture's first column and its width.
- **Rows 144 on, the flames:** `LIGHTS_SHEET.flames`: a row a kind, 4 frames across, full colour. `lit` says which burn in a fixture and where.
- Paint over any of it, then run `build_art.py`. **A new one:** at the end of its kind, and a new `rev`. `tests/lights.test.mjs` says what is missing.

## debris.png

160 x 128. Frames are 16 x 16 over the tile, a column per kind in the order of `DEBRIS_SHEET.order` (`src/data/sprites.js`). Colours are drawn in.

- **Rows 0 to 3:** the kind's looks. A tile always shows the same one. `DEBRIS_SHEET.looks` says how many each kind has (one if not listed); the cells after them are empty.
- **Rows 4 to 7:** the same looks in winter, under snow.
- **Another look:** paint it in the next empty row and again four rows down, and raise the kind's number in `looks`. `tests/debris-art.test.mjs` says which is missing.
- **In autumn** the game turns green pixels brown (`SEASON_WASH`), so paint leaves and moss green.

## giants.png

144 x 144. Giant crops. Frames are 48 x 48 over their 3 x 3 tiles.

- **Columns (3):** pod, round, leafy (the crop's shape).
- **Rows (3 bands):** fruit (tinted to the crop's colour), line (its line colour; for leafy crops without one, leaf green), ink (stems, leaves, and the see-through white shine; drawn as is). No ground shadow (roadmap 179).

## placed.png

Crafted objects. Frames are 16 x 48 (300) with the object's tile in the bottom 16 rows and its last row of colour on row 45, one row, in the order of `PLACED_SHEET.order`. Colours are drawn in, and no shadow (298: the game lays it, from sizes read off this picture into `src/data/placedSizes.js`; run `build_art.py` after painting). A `.lit` frame is the same thing alight: a lantern after dark, a furnace, kiln or smoker at work. Blinks, the incubator's egg and what a machine at work gives off are drawn in code; the card over a finished one is `src/render/madeCard.js` (299).

## furniture.png

816 x 96. Furniture by shape (424: but for what gives light, which is on lights.png). Frames are 16 x 32 with the tile in the bottom 16 rows, in the order of `FURN_SHEET.order`: every shape's front view, then the seats' side view (facing right; the game mirrors it for the other side) and back view: `chair.side`, `chair.back`, `armchair.side`, `armchair.back`, `sofa.side`, `sofa.back`, `rocker.side`, `rocker.back`. v331: then the room sets' shapes, appended so earlier frames keep their places: `bed`, `wardrobe`, `stove`, `hutch`, `crates`, `bench`, `shelf`, `candles`, `vase`, `rocker`, `piano`, `fishbowl`, `lantern`.

- **137b, on the walls:** `painting`, `portrait`, `wallclock`, `wallshelf`, `wallmap`, `herbs`, `wallmirror`, `flowerframe`, appended after the rest; drawn on the wall's lowest tile, with no floor shadow. Original, built by `tools/sprites/furniture.py`.
- **Rows (3 bands):** main (tinted to the piece's first colour), second (its second colour), ink (fixed colours and see-through white shine; drawn as is).

## terrain-spring.png, terrain-summer.png, terrain-autumn.png, terrain-winter.png

320 x 80 each, full colour, one per season. Outdoor ground as **Wang 2-corner tile sets** (the "dual grid" or 16-tile corner layout; in Tiled, a corner Wang set). Tiles are 16 x 16.

- **Blocks (5), left to right, 64 x 80 each:** grass, path, sand, quarry, water (`TERRAIN_SHEET.order`).
- **Rows 0 to 3 of a block: the 16 corner tiles.** Each tile is drawn centred on the point where four world tiles meet. Its index says which of those four are this terrain: NW = 1, NE = 2, SW = 4, SE = 8, added up. Tile *i* is at column *i* % 4, row *i* / 4 of the block. Index 0 is empty (none of the four) and 15 is full; everything outside the terrain must be transparent.

  ```
   0 ....   1 #...   2 .#..   3 ##..      (corner order in each picture: NW NE / SW SE)
   4 ..#.   5 #.#.   6 .##.   7 ###.
   8 ...#   9 #..#  10 .#.#  11 ##.#
  12 ..##  13 #.##  14 .###  15 ####
  ```
- **Row 4: four more full tiles**, used with tile 15 at random so large areas do not repeat.
- **Base terrain:** each map fills every tile with its base (grass, or sand on the beach, dig site and dunes, or stone in the quarry) from that block's full tiles; the others are laid over it in the order grass, sand, quarry, path, water. The grass block's corner tiles are used only on sand and stone maps (grass under trees there).
- The edge tiles keep each terrain inside its own tiles' quadrants, so what you see matches where you can walk.

## soil.png

128 x 80. Tilled soil, the same layout as a terrain block (16 corner tiles in rows 0 to 3, four more full tiles in row 4), not seasonal.

- **Blocks (2):** dry, then watered. Every tilled tile gets dry soil on its corners; watered tiles get the watered block over it, so the two blend.
- Fertiliser dots are drawn in code.
- Built by `tools/sprites/terrain.py` with the terrain sheets: ridges every 4 rows so tiles join at any offset, a raised bank round the edge.

## cave-rock.png, cave-sand.png, cave-ember.png, cave-sewer.png, cave-peak.png, cave-root.png, cave-flooded.png, cave-frost.png, cave-crypt.png, cave-magma.png, cave-crystal.png

128 x 80 each, full colour, one per cave theme (rock is the plain mines and the farm cave). The terrain layout with two blocks:

- **floor** (left): the base; only its full tiles are used (tile 15 and row 4).
- **wall** (right): the 16 corner tiles laid over the floor on `X` tiles, plus four full tiles. Draw a rock face on edges that face down; the pixels under a face carry its see-through shadow onto the floor.
- Built by `tools/sprites/terrain.py` from `CAVE_COLS` in `src/render/tiles.js`, with each theme's own touch on the floor (sand ripples, ember and peak glowing cracks, sewer moss).

## wallpapers.png, floors.png, beams.png

A room's walls and floor (roadmap 332), drawn by `src/render/roomShell.js`. Paint over them, keep the canvas size, run `tools/sprites/build_art.py`.

- `wallpapers.png`, 768 x 48: 64 px across per wallpaper, in the order of `WALLPAPERS` in `src/data/furniture.js`. Rows 0 to 31 are a wall two tiles high, from the ceiling to its skirting board; rows 32 to 47 are a wall one tile high. Each repeats side to side.
- `floors.png`, 768 x 64: 64 x 64 per floor, in the order of `FLOORS`. Each repeats on all sides. The walls' shade on the floor is laid by the game.
- `beams.png`, 128 x 64: the timber of the walls. A beam lying across (0, 0, 64 x 16) and one lying up and down (64, 0, 16 x 64), both repeating along their length; then the edges and inner corners laid over them (8 x 8 each, down from (80, 0)), the end of a wall between two rooms (96, 0), a doorway's two posts, the strips where two floors meet, and the way out with its mat (112, 48). `BEAMS_SHEET` in `src/data/sprites.js` has every place.

`tools/sprites/rooms.py` drew them and keeps what you have painted. A new wallpaper or floor with one of the existing patterns is drawn beside the rest by running it again.

## buildings.png, buildings-winter.png, buildings-night.png

Built from `art/buildings/`, one picture a building: edit those (`art/README.md`, "Buildings"), never these. The three have one layout, written to `src/data/buildings.js`: the building in summer, in snow, and the glass that is lit at night.

## props.png

400 x 16. Things on cave and special tiles, 16 x 16 over the tile, one row in the order of `PROPS_SHEET.order` (the map characters). No ground: the tile sets draw what lies under each (`PROP_GROUND` in `src/render/tiles.js`: cave floor, cave wall, grass or sand), so keep everything around the prop transparent. Lava and the hot spring fill their whole tile.

## greenhouse.png

48 x 16. The greenhouse floor: the soil bed, then the boards on even columns, then on odd columns.

## tools.png, packet.png

**tools.png**, 176 x 80: tool and weapon icons, 16 x 16, a column per tool in the order of `TOOLS_SHEET.order` and a row per upgrade tier (`TOOLS_SHEET.tiers`, data/upgrades.js order), built by `tools/sprites/tools.py`: each tier recolours the metal (copper, steel, gold, umbrite) or the rod's wood (bamboo, ashwood, ironwood); a tool past its last tier repeats it. The hotbar, the Bag and the hand draw the tier you own (`toolTier`). Draw the handle at the bottom left and the head at the top right: the same picture is held in the hand and rotated when swinging. v426: the last two columns, `pickEnd` and `axeEnd`, are the pick and the axe seen end on, their heads in line with the handle, drawn while they come down facing up or down (data/animation.js SWINGS `endOn`); they never show in the hotbar.

**weapons.png**, 544 x 128: the weapons' icons, 32 x 32, a column per weapon in the order of `WEAPONS_SHEET.order` (the keys of `WEAPONS` in `src/data/weapons.js`) and a row per temper tier (as forged, Honed, Tempered, Wardsteel), built by `tools/sprites/weapons.py`: one painting per weapon (shapes, materials with seven-tone hue-shifted colours, wear that tempering cleans off).

**weapons-held.png**, 160 x 323: the same paintings in the farmer's hand, 40 x 19 (`HELD_SHEET`), a row per weapon and a column per tier. Each lies flat, pointing right, at its true length, with the hand's pixel at (13, 9) and no outline: `src/render/heldArt.js` turns it to each angle of a swing and outlines it after. Until it loads, the icon is turned instead.

**gear.png**, 288 x 224: the pictures of all other gear (rings, boots, trinkets, helmets, chest armor, gloves, amulets, off hands), 32 x 32, nine to a row in the order of `GEAR_SHEET.order` (every base in `src/data/gear.js` that is not a weapon), built by `tools/sprites/gear.py` from the weapons' materials: one drawing function per piece.

**packet.png**, 16 x 48: the seed packet in three 16 px bands like furniture.png: main (tinted to the crop's colour), second (its top colour, or its colour), ink.

The placeholder sheets are built by the scripts in `tools/sprites/`.

## alders.png

288 x 256 (roadmap 304). Wild alders, 48 x 64 cells with the tree's own tile at (16, 48), as on woods.png. Built by `tools/sprites/alders.py`.

- **Columns (6):** stages 0 (the cone) to 4 (grown), then the tree tap where it sits on a grown alder.
- **Rows (4):** spring, summer, autumn, winter. The tap's syrup drop is drawn in code.

## fences.png

256 x 36. Fences, 16 x 18 frames (the tile, plus 2 px above it for the post that joins up).

- **Columns (16):** one per neighbour mask: up 1, right 2, down 4, left 8 (a fence with neighbours right and left is column 10).
- **Rows (2 bands):** main (greyscale, tinted to the fence's colour: wood, stone, hardwood), ink (see-through white light, drawn as is).
- Rails and posts reach the frame's edges without an outline there, so they join the next fence.

## ranch-fence.png

160 x 16. Ten full-colour, transparent 16 x 16 tiles for the village ranch pen's top, sides and bottom. The two middle
rail tiles vary their wood grain to avoid a repeated pair; corner pieces join the horizontal rails to the side posts.
Frame order is `RANCH_FENCE_SHEET.order` in `src/data/sprites.js`. Built by `tools/sprites/ranch_fence.py`; original art.

## fixtures.png

96 x 16. 16 x 16 over the tile, colours drawn in, one row in the order of `FIXTURES_SHEET.order`: the gate across (closed, open), the gate along (closed, open), the wood path, the stone path. The paths repeat edge to edge.

## children.png

48 x 32. The farm's children, 16 x 16 frames, the child's feet at x 8, y 14 (`CHILDREN_SHEET.origin`).

- **Columns (3):** baby (in the crib), crawler, toddler.
- **Rows (2):** one per child (the first and second child's hair, shirt and skin). Colours are drawn in; nothing is tinted. In the people's style (306): a dark line in each part's own colour, light from the top left, eyes with a lid, a white and an iris, no mouth. Paint over them, keep the canvas size, run `tools/sprites/build_art.py`.

## glow.png

56 x 52. The glow around a lantern at full strength; the lantern's tile is at x 20, y 22 (`GLOW_SHEET.origin`). It is drawn see-through by the glow's strength (up to 55% at night), so paint it as bright as it should be at full strength. Not outlined.

## bunting.png

8 x 8. One festival flag, greyscale, tinted to each of the festival's colours in turn (white becomes the colour). Its spot on the rope is x 3, y 1 (`BUNTING_SHEET.origin`). The rope is drawn in code.

Lit bombs use the bomb frames of placed.png.

## pens.png

288 x 32. Pond, slime pen and farm cave pieces, 32 x 16 frames, one column per piece in the order of `PENS_SHEET.order`: fish, roe, slime (resting), slime (mid-hop), slime ball, trough water, bat, mushroom log, crate goods. Each piece's spot (where the code places it) is x 4, y 2 of its frame (`PENS_SHEET.anchor`), so keep that corner where it is when redrawing. Built by `tools/sprites/extras.py`, with variants.png, glow.png and bunting.png.

- **Rows (2 bands):** main (the fish only, greyscale, tinted to the fish's colour), ink (every other piece, colours drawn in).
- Where each piece goes and how it moves is in code.

## variants.png

272 x 16. Props that change with the place or the season, 16 x 16 over the tile, one row in the order of `VARIANTS_SHEET.order`: shrine door, shrine door in snow, the pedestals for farming, foraging, fishing, mining, combat and ranching, the farm cave mouth (plain, snow), the Smoke Peak mouth (plain, snow), the chime shells small, middle and large, the island altar, the summit's altar chest. The pedestals take their skill's colour from `SHRINE.colors` (src/data/books.js). Cave mouths and the shrine door fill their whole tile; the rest sit over the tile-set ground.

## dusk.png

432 x 32 (roadmap 97b). Built by `tools/sprites/dusk.py`. Frames are 16 x 16 over the tile with no ground, one column per piece in the order of `DUSK_SHEET.names` (`src/data/sprites.js`): three weed clumps, five headstones, the crypt roof and front as left end, middle, centre and right end, the crypt door shut and open, the railing, three dead trees, the Tangle's chest shut and open, a coffin, the great sarcophagus shut and open. The weeds, headstones, railing and dead trees are idle since 272 (graveyard.png, thicket.png, pieces.png). Row 0 as drawn, row 1 winter (snow on the tops, the greens gone dull). `render/tiles.js` picks a variant per tile; every piece keeps its code-drawn fallback. Original art.

## scenery.png

160 x 64. Built by `tools/sprites/scenery.py`, whose letter grids `tools/sprites/dump_scenery.mjs` writes from the code art. Frames are 16 x 16 over the grass with no ground, one column per scenery prop in the order of `SCENERY_SHEET.order` (`src/data/sprites.js`): bush, boulder, stump, woodpile, hay, barrels and crate, planter, pots, flower bed, footbridge. One row per season: spring, summer, autumn, winter (snowy). Taken from the code art in `render/scenery.js`, which stays as the fallback. Original art.

## pieces.png

2288 x 16. Written by `tools/sprites/dump_pieces.mjs` (as letter grids in `tools/sprites/pieces.py`) from the code art in `render/tiles.js`, then built by `pieces.py`. The 41 fixtures of the mines and catacombs (roadmap 306) come from `tools/sprites/fixtures_draft.py` instead; the code art is only their fallback. One row of 16 x 16 frames in the order of `PIECES_SHEET.names` (`src/data/sprites.js`). The props that never change have one frame each: mine machines, crystals, tomb and catacomb pieces, benches, reeds, the stall, gates, sconces, levers, braziers and biers. The surfaces that join their neighbours or vary per tile are built from several frames (`render/tiles.js PIECE_PICK`): four variants each of cave water, floodwater, ice, cooled slag, crumbling floor, bone walls and ledges, picked by place; the sand's four rows; edge strips laid over ice and sand where they meet other ground; and overlays for bridges, the bubbling pool, giving sand and sinkholes. 276, the Dunes: sandstone tops and faces with their lit and shaded sides laid over, old masonry, palms, mirrors, eyes and chests. Original art.

## graveyard.png

One column per name in `GRAVE_SHEET` (`src/data/sprites.js`), each 32 x 64 with its own tile at (8, 48); row 0 as drawn, row 1 winter. Built by `tools/sprites/graveyard.py` (roadmap 272): Mournfield's headstones, mourners, tomb, gates, chapel walls and pillars, vaults, lamps and yews. Drawn by `render/graveyard.js`. Original art.

## woods.png

1008 x 256, one column per name in `WOODS_SHEET` (`src/data/sprites.js`), each 48 x 64 with its own tile at (16, 48). Rows: spring, summer, autumn, winter. Built by `tools/sprites/woods.py` (roadmap 281): seven tall trees, four middling, seven kinds of undergrowth, and three small plants, 19 to 23 px wide and under 20 high (fern, bilberry, dogrose), for the Tangle's one-tile paths. Which grow where: `src/data/woods.js`. Keep undergrowth low when repainting (at most 26 px): it stands where somebody can be behind it. Drawn by `render/woods.js`. Original art.

## thicket.png

576 x 128, one column per name in `THICKET_SHEET` (`src/data/sprites.js`), each 48 x 64 with its own tile at (16, 48); row 0 as drawn, row 1 winter. Built by `tools/sprites/thicket.py` (roadmap 272): six dead trees and six kinds of thick weeds, for Mournfield, Gloamwood, the Tangle and the Briarwild. Drawn by `render/thicket.js`. Original art.

## lair.png, lair-fx.png

Built by `tools/sprites/lairs.py` (roadmap 272). lair.png: the piece in each guardian's room, 48 x 64 a frame with its foot at (24, 60), one row per guardian in the order of `LAIR_SHEET`; columns: used (two frames), half ready, ready (two frames). lair-fx.png: what their blows leave on the ground, 32 x 32 a frame with its foot at (16, 28), one row of eight per name in `LAIR_FX`, the chain's links and shackle among them. Drawn by `render/lairArt.js`. Original art.

## Credits

| File | Author | Licence |
| --- | --- | --- |
| person3.png | Hollowmere Farm (original, drawn by Nuno, 183) | same as the game |
| ranch-fence.png | Hollowmere Farm (original) | same as the game |
| animals.png | Hollowmere Farm (original, v78; redrawn v196, 318) | same as the game |
| pets.png | Hollowmere Farm (original, v79; redrawn v196, 318) | same as the game |
| birds.png | Hollowmere Farm (original, v276; birds.png roadmap 212) | same as the game |
| dunes-*.png | Hollowmere Farm (original, roadmap 273) | same as the game |
| room-*.png | Hollowmere Farm (original, roadmap 304) | same as the game |
| ducks.png | Hollowmere Farm (original, roadmap 215) | same as the game |
| guardians.png | Hollowmere Farm (original, 266) | same as the game |
| statues.png | Hollowmere Farm (original, 297) | same as the game |
| monsters.png | Hollowmere Farm (original, v80; redrawn v208; chargers added v228; crab, mole and puff v253; lurker v254; spitter v255; wisp and shell v257; the Hollow's kinds redrawn in four frames, moss slime and outline bands v265; the deep dungeons' kinds each their own shape v268; the night creatures v269; the nine weakest redrawn, roadmap 305) | same as the game |
| goods.png | Hollowmere Farm (original, roadmap 302) | same as the game |
| items.png | Hollowmere Farm (original, roadmap 302) | same as the game |
| crops.png | Hollowmere Farm (original, v81; redrawn v197; a row a crop, roadmap 301) | same as the game |
| forage.png | Hollowmere Farm (original, v82; redrawn v197) | same as the game |
| trees.png | Hollowmere Farm (original, v82; redrawn roadmap 304) | same as the game |
| cover.png | Hollowmere Farm (original, 418) | same as the game |
| mounds.png | Hollowmere Farm (original, 419) | same as the game |
| wayside.png | Hollowmere Farm (original, 419) | same as the game |
| debris.png | Hollowmere Farm (original, v83; redrawn v198, 334, 418) | same as the game |
| giants.png | Hollowmere Farm (original, v83; redrawn v200) | same as the game |
| placed.png | Hollowmere Farm (original, v84; redrawn v206, 300) | same as the game |
| lights.png | Hollowmere Farm (original, 424) | same as the game |
| furniture.png | Hollowmere Farm (original, v84; redrawn v207) | same as the game |
| terrain-*.png | Hollowmere Farm (original, v85, colours from the season palettes; redrawn v204) | same as the game |
| soil.png | Hollowmere Farm (original, v86; redrawn v221) | same as the game |
| cave-*.png | Hollowmere Farm (original, v87, colours from the cave themes; redrawn v221) | same as the game |
| wallpapers.png, floors.png, beams.png | Hollowmere Farm (original, v87; redrawn v220, 332) | same as the game |
| buildings.png, buildings-winter.png, buildings-night.png | Hollowmere Farm (original, v88; redrawn v201 to v203; homes 271; shops 303) | same as the game |
| props.png | Hollowmere Farm (original, v89; redrawn v212) | same as the game |
| woods.png | Hollowmere Farm (original, roadmap 281) | same as the game |
| graveyard.png, thicket.png, lair.png, lair-fx.png | Hollowmere Farm (original, roadmap 272) | same as the game |
| pieces.png | Hollowmere Farm (original, from the game's code art; fixtures 306) | same as the game |
| scenery.png | Hollowmere Farm (original, from the game's code art) | same as the game |
| greenhouse.png | Hollowmere Farm (original, v89; redrawn v213) | same as the game |
| tools.png | Hollowmere Farm (original, v90; redrawn v211) | same as the game |
| weapons.png, weapons-held.png | Hollowmere Farm (original, v293; redrawn in 187) | same as the game |
| gear.png | Hollowmere Farm (original, roadmap 254) | same as the game |
| packet.png | Hollowmere Farm (original, v90; redrawn v213) | same as the game |
| alders.png | Hollowmere Farm (original, v91; redrawn roadmap 304) | same as the game |
| fences.png, fixtures.png | Hollowmere Farm (original, v91; redrawn v205) | same as the game |
| children.png | Hollowmere Farm (original, v92; redrawn v213, 306) | same as the game |
| glow.png, bunting.png | Hollowmere Farm (original, v93; redrawn v220) | same as the game |
| pens.png | Hollowmere Farm (original, v94; redrawn v220) | same as the game |
| variants.png | Hollowmere Farm (original, v95; redrawn v220) | same as the game |
| ../icons/icon-192.png, icon-512.png | Hollowmere Farm (original, v121: the ripe turnip from the game's crop art on tilled soil, scaled up pixel for pixel) | same as the game |

## title-<season>-<wide|tall>.png

560 x 256 and 256 x 256 (roadmap 436). The title screen's valley, a picture for each season in two shapes; one is loaded at a time. Painted by `node tools/title_art.mjs` from the game's own sheets (farmhouse, trees, soil, crops, ground): never painted directly. Change one of those sheets and run it again; `build_art.py` says when it is due, and `tests/title.test.mjs` fails until it is done.

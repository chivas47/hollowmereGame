# Sprite sheet generators

Scripts that build fallback sheets in `assets/sprites/` (needs Python 3 with Pillow). Pixel art PNGs are definitive; the bird generator preserves an existing `birds.png` unless its explicit rebuild flag is passed. Keep the layout in `assets/sprites/README.md`.

After any change to a picture, run `python3 tools/sprites/build_art.py` (267, `art/README.md`): it tidies, rebuilds and checks everything, or changes nothing. The scripts below keep a sheet painted by hand since they drew it, unless given `--overwrite-painted`. `try_edits.py` checks all this on a copy (CI).

| Sheet | Build |
| --- | --- |
| person3.png | `python3 tools/sprites/people.py` (188: refits the outfits and poses to `body.png`, keeping any painted by hand, then runs `person_full.py`; from Nuno's full-colour PNGs in `art/person3/`, see `art/README.md`; writes `src/data/personSheet3.js`) |
| animals.png, pets.png | `python3 tools/sprites/beasts.py [preview.png]` (318: every tame animal in the same ten poses, from its drawing in letters, `tools/sprites/beasts/<kind>.txt`: change a letter, run it. With a name it writes a preview only. A sheet painted by hand is kept) |
| birds.png | `python3 tools/sprites/birds.py assets/sprites [preview.png]` (roadmap 212: letter grids per build, a colour per part per species, outlines worked out; creates only if missing, pass `--rebuild-birds` to replace) |
| films.png, bones.png | `node tools/sprites/show_art.mjs` (roadmap 316: from `render/showArt.js`; one that is there is kept unless `--rebuild films` or `--rebuild bones`) |
| quarry-floor.png | `python3 tools/sprites/quarry_floor.py` (roadmap 315: first draft; painted by hand after, `art/README.md`) |
| dunes-sand, -rock, -palms, -bits .png | `python3 tools/sprites/dunes_land.py [sand rock palms bits]` (roadmap 273: first drafts; painted by hand after, `art/README.md`) |
| dunes-gate, -ruins, -ribs, -sisters, -wagon .png | `python3 tools/sprites/dunes_marks.py [gate ruins ribs sisters wagon]` (roadmap 277: first drafts; painted by hand after, `art/README.md`) |
| room-greenhouse, -cave, -shrine, -attic, -shed, -stands, -sun .png | `python3 tools/sprites/farm_rooms.py [greenhouse cave shrine attic shed stands sun]` (roadmap 304: first drafts; painted by hand after, `art/README.md`) |
| falls-rock.png, falls-water.png | `python3 tools/sprites/falls.py [rock water]` (roadmap 304: first drafts; painted by hand after, `art/README.md`) |
| dunes-vault, -sun .png | `python3 tools/sprites/dunes_vault.py [vault sun]` (roadmap 278: first drafts; painted by hand after, `art/README.md`) |
| ducks.png | `python3 tools/sprites/ducks.py assets/sprites/ducks.png [preview.png]` (roadmap 215: letter grids, shaded and outlined as the birds) |
| (check) | `python3 tools/sprites/check_art.py`: person3.png, monsters.png, guardians.png and statues.png are what `art/` builds, pixel for pixel (CI's Art workflow) |
| monsters.png | `python3 tools/sprites/monsters.py assets/sprites/monsters.png [preview.png]` (from the editable PNGs in `art/monsters3/`, see `art/README.md`; outlines drawn; writes `src/data/monsterSheet.js`) |
| art/monsters3/ boar, bristle, bull, hound, cinder, dustdevil, wasp, puff, ashswarm .png | `python3 tools/sprites/creature_draft.py [name ...]` (roadmap 305: first drafts, then build monsters.png; painted by hand after, `art/README.md`) |
| art/buildings/storefront.*.png | `python3 tools/sprites/shopfronts_draft.py [name ...]` (roadmap 303: first drafts, then `building_sheet.py`; painted by hand after, `art/README.md`) |
| art/buildings/house.png | `python3 tools/sprites/farmhouse_draft.py` (roadmap 313: the farmhouse's first draft, with the shops' brushes, then `building_sheet.py`; painted by hand after, `art/README.md`) |
| guardians.png | `python3 tools/sprites/guardian_sheet.py` (from `art/guardians/`, see `art/README.md`; writes `src/data/guardianSheet.js`). The strips themselves are fitted from a big painting by `python3 tools/sprites/guardian_fit.py <kind> [--preview out.png]` |
| statues.png | the same command (`tools/sprites/statues.py`, 297): a statue carved from each guardian's first frame, nothing drawn by hand |
| goods.png | `python3 tools/sprites/goods.py assets/sprites/goods.png [preview.png]` (roadmap 302: a function for each row of `GOODS_SHEET.order`; a painted frame is kept) |
| items.png | `python3 tools/sprites/items.py assets/sprites/items.png [preview.png]` (roadmap 302: a function an item, in the order of `ITEMS_SHEET.order`; a painted frame is kept, and items added at the end of the order are drawn). Its brushes, and those of crops.png, are `brush.py` |
| crops.png | `python3 tools/sprites/crops.py assets/sprites/crops.png [preview.png]` (roadmap 301: a function a crop, in the order of `CROPS_SHEET.order`; a painted sheet is kept, and crops added at the end of the order are drawn under it; writes `src/data/cropSizes.js`, as `build_art.py` does) |
| greenhouse.png, packet.png, children.png | `python3 tools/sprites/small.py assets/sprites [preview.png]` (v213: letter grids) |
| props.png | `python3 tools/sprites/props.py assets/sprites/props.png [preview.png]` (v212: letter grids; a new prop needs its art here and its key in `PROPS_SHEET.order`) |
| graveyard.png | `python3 tools/sprites/graveyard.py assets/sprites/graveyard.png [preview.png]` (roadmap 272: shaped and shaded by `carve.py`; a painted sheet is kept) |
| woods.png | `python3 tools/sprites/woods.py assets/sprites/woods.png [preview.png]` (roadmap 281: `carve.py`, limbs from `thicket.py`; a painted sheet is kept) |
| thicket.png | `python3 tools/sprites/thicket.py assets/sprites/thicket.png [preview.png]` (roadmap 272: `carve.py`; a painted sheet is kept) |
| lair.png, lair-fx.png | `python3 tools/sprites/lairs.py assets/sprites [preview.png]` (roadmap 272: `carve.py`; a painted sheet is kept) |
| pieces.png | `node tools/sprites/dump_pieces.mjs` (writes `pieces.py` from the code art in `render/tiles.js`; Playwright, no server needed), then `python3 tools/sprites/pieces.py assets/sprites/pieces.png [preview.png]`. A new prop needs its name in `PIECES_SHEET.names`, plus a recipe in the dump if it is not a single frame. `fixtures_draft.py` (306) draws the mines' and catacombs' fixtures in place of the code art's; `python3 tools/sprites/fixtures_draft.py preview.png` shows them enlarged |
| isle.png | `node tools/sprites/isle.mjs` (274: from `render/isle.js`; creates only if missing, pass `--rebuild` to replace), then `build_art.py --resized` |
| scenery.png | `python3 tools/sprites/scenery.py assets/sprites/scenery.png [preview.png]` (letter grids written from `render/scenery.js` by `node tools/sprites/dump_scenery.mjs`, a row per season; a new scenery prop needs its art here and its key in `SCENERY_SHEET.order`) |
| tools.png | `python3 tools/sprites/tools.py assets/sprites/tools.png [preview.png]` (v211: letter grids; handles run through the grip at (4, 12)) |
| furniture.png | `python3 tools/sprites/furniture.py assets/sprites/furniture.png [preview.png]` (v207: letter grids in the main, second and ink bands; a new shape needs its art here and its name in `FURN_SHEET.order`) |
| placed.png | `python3 tools/sprites/placed.py assets/sprites/placed.png [preview.png]` (300: lit shapes in shared materials of six tones; a new placed kind needs a function here, its line in `ART`, and its name in `PLACED_SHEET.order`. Its size and top are read off the picture into `src/data/placedSizes.js`, which its shadow, smoke, marks, icon and see-through use) |
| fences.png, fixtures.png | `python3 tools/sprites/fences.py assets/sprites [preview.png]` (v205: fences as grey tones, gates as letters, paths worked out) |
| giants.png | `python3 tools/sprites/giants.py assets/sprites/giants.png [preview.png]` (v200: shapes worked out and lit from the top left) |
| alders.png | `python3 tools/sprites/alders.py assets/sprites/alders.png [preview.png]` (roadmap 304: the brushes of `woods.py`; a painted sheet is kept) |
| trees.png | `python3 tools/sprites/trees.py assets/sprites/trees.png [preview.png]` (roadmap 304: the brushes of `woods.py`; a row per fruit, a new one at the end; a painted sheet is kept) |
| cover.png | `python3 tools/sprites/cover.py` (418: a function per kind of ground cover, four looks each; `ART` is in the order of `COVER_SHEET.rows`) |
| mounds.png | `python3 tools/sprites/mounds.py` (419: `ROWS` in the order of `MOUNDS_SHEET.rows`; the Rootgnawer's back is cut from `art/guardians/rootgnawer.png`, so run it again after painting that) |
| wayside.png | `python3 tools/sprites/wayside.py` (419: a function per thing, given whether it is winter; `ART` is in the order of `WAYSIDE_SHEET.order`) |
| lights.png | `python3 tools/sprites/lights.py` (424: a function per fixture in `FIXTURES`, the flames in `FLAMES`; it prints the layout for `LIGHTS_SHEET`) |
| debris.png | `python3 tools/sprites/debris.py assets/sprites/debris.png` (v198, 334: letter grids, one per look; the winter rows are made from them. A new kind needs its art here and its name in `DEBRIS_SHEET.order`, a new look its number in `DEBRIS_SHEET.looks`) |
| forage.png | `python3 tools/sprites/forage.py assets/sprites/forage.png` (v197: letter grids; a new forage kind needs its art here and its name in `FORAGE_SHEET.order`) |
| terrain-*.png, soil.png, cave-*.png | `python3 tools/sprites/terrain.py assets/sprites` (run from the repo root: it reads the palettes in `src/data/seasons.js` and the cave colours in `src/render/tiles.js`) |
| wallpapers.png, floors.png, beams.png | `python3 tools/sprites/rooms.py assets/sprites [preview.png]` (332: a painted sheet is kept, and a wallpaper or floor added to the catalogue is drawn beside it) |
| glow.png, bunting.png, pens.png, variants.png | `python3 tools/sprites/extras.py assets/sprites [preview.png]` (v220) |
| buildings.png, buildings-winter.png, buildings-night.png (and src/data/buildings.js) | built from `art/buildings/` by `python3 tools/sprites/build_art.py` (271; `art/README.md`, "Buildings"): never painted directly |


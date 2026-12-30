# Editable art: people, monsters, guardians and buildings

The people (the farmer, every neighbour, the child), the monsters, the guardians and every building outdoors are drawn here, as ordinary PNG files you can open in any pixel editor: Aseprite, LibreSprite, Pixelorama, Piskel, GIMP, Krita or Photoshop. A build script turns them into the game's sprite sheets in `assets/sprites/`. Never edit those sheets (`person3-*.png`, `monsters.png`, `guardians.png`, `buildings*.png`) directly: the next build overwrites them.

## The loop

1. All of it is full colour, with no palette: people in `art/person3/`, monsters in `art/monsters3/`, guardians in `art/guardians/`, buildings in `art/buildings/`.
2. Edit a PNG and save it as PNG, without changing its size (a monster's strip may grow by whole frames, a building's by whole tiles). Zoom in a lot; one pixel is one game pixel.
3. Rebuild, from the repository's root (needs Python 3 and Pillow, `pip install pillow`). One command, whatever you changed:

```bash
python3 tools/sprites/build_art.py
```

   It makes see-through pixels (a soft brush) solid or clear, rebuilds the sheets, checks them, and says what it rebuilt. If something is wrong it says what and in which file, and leaves every file as you saved it. Commit what it rebuilt with your picture.

4. Check it in the game, and with `node tools/people_sweep.mjs --against main` (every neighbour, hair, beard, face, hat, outfit, body and walk step, four ways, before and after, in `polish/people/`).

## What a change can and cannot break (roadmap 267)

- **Repaint anything:** any sheet in `assets/sprites/` that is not built from here (animals, terrain, gear...) is painted directly, and `build_art.py` checks it too.
- **Your painting is kept.** The scripts that first drew a sheet, a guardian's strip included, will not draw over one you have painted since: they say `kept`. `--overwrite-painted` replaces it on purpose. `art/sheets.json` is how they know; the build writes it, never edit it.
- **Keep the canvas size.** Sheets are cut up by place. A sheet saved at another size is refused; if the game's layout changed with it, pass `--resized`.
- **What the game needs to know of a drawing is measured from it:** how high a guardian stands, how wide it is to hit, how many frames a monster has, where a house's windows, chimney and clock are.
- `tools/sprites/try_edits.py` makes these edits in a copy of the repository, in CI, so that this stays true.

## People at 24 x 32: `art/person3/` (roadmap 183)

Full colour, drawn by Nuno: no palette, no letters. The only person sheet since 183f (the 16 x 20 and 16 x 32 art was retired; the history has it). Every file is 24 x 32 frames, the feet on the bottom row; rows down, up, right, left (the left drawn, not mirrored). Keep each pixel fully opaque or clear.

| File | What it is |
| --- | --- |
| `body.png` | the farmer: columns stand, step a, pass, step b, the other pass, seated |
| `fitted-body.png`, `fitted.json` | written by the build, not to paint: the body the outfits and poses were last fitted to, and which of them are still as their script drew them |
| `body-child.png`, `body-<type>.png` | the child, and the body types (slim, broad, round, tall, petite) |
| `hair.png` | the bald scalp, then one row per hair style and beard |
| `hair-reference.png` | 245: Nuno's second hair sheet at its own pixels, same rows and cells as `hair.png`. For looking at only: `hair.png` was shaded from it and finished by hand, and nothing reads it |
| `faces.png` | one row per face style (eyes, brows, nose, mouth, face shape, mark) |
| `hats.png`, `extras.png` | hats (253: one a row, `tools/sprites/hat_draft.py`: its `HATS` give each hat's shades, its band's and what is kept as drawn); glasses, the scarf, jewels (all in one gold, which becomes the jewellery colour) and the satchel (`tools/sprites/extras_draft.py --only <rows>` draws those rows again) |
| `outfits/<style>.png` | dresses, coats, overalls, aprons, cardigans, skirts, shorts, waistcoats. 251: the five jackets you can wear are drawn by `tools/sprites/jacket_draft.py`, 252: what is worn on the legs, the two sewn dresses included, by `tools/sprites/legwear_draft.py`, the rest by `outfit_draft.py`; the ribbon (`RIBBON`) and the Frostlight coat's fur (`F`, `f` of `FIXED`) are kept as drawn |
| `shirts/<name>.png` | 249: the nine shirts you can sew. Trims in the exact colours of `FIXED` in `tools/sprites/shirt_draft.py` are kept as drawn, the vest's sleeves (`SLEEVE`) are a layer of their own, the rest takes the shirt's colour |
| `shirts-reference.png` | 249: Nuno's sheet of the shirts at its own pixels. For looking at only |
| `jackets-reference.png` | 251: Nuno's sheet of the jackets at its own pixels. For looking at only |
| `hats-reference.png` | 253: Nuno's sheets of the nineteen hats at their own pixels. For looking at only |
| `footwear/<name>.png` | 265: the farmer in each pair of shoes, in every frame, by `tools/sprites/footwear_draft.py` (`FOOTWEAR`: a few letters a pair; `FIXED` colours, the steel, embers and spikes, are kept as drawn) |
| `footwear-reference.png` | 265: Nuno's sheet of the eight pairs. For looking at only |
| `legwear-reference.png` | 252: Nuno's sheet of the trousers, skirt and dresses at its own pixels. For looking at only |
| `poses.png` | the 12 idle poses (stretch, watch, hat hold, wave, scratch, fan, hug, umbrella...) |

- **Build:** `build_art.py` (267; `people.py` is its part for the people, 188). It first refits the outfits, shirts and poses to `body.png`: those you never painted are drawn again; those you painted keep your paint, and only the pixels still showing the old body follow the new one. `body-child.png` and `body-<type>.png` are previews, always drawn again. Then it writes `assets/sprites/person3.png` and `src/data/personSheet3.js`; `check_art.py` checks that they match and that the outfits fit the body.
- **Parts by colour (183b):** `tools/sprites/person3_split.py` says which part each pixel is (write a check image with `python3 tools/sprites/person3_split.py check.png`). Hair is warm yellow to brown, and pink above row 17 (the fringe line); skin is pink below it, on the face side from the side; eyes are blue, whites very light; the shirt is teal; trousers rows 28-30, shoes row 31, except the body's own paint (188: `PAINT` in `person3_split.py`), which keeps its part wherever it stands, so a lifted shoe stays a shoe, and an eyelid's line in (30, 15, 38) stays dark; black (lightness under 10%) is the line, kept as drawn. A part drawn in another colour needs a rule there, or its own layer file.
- **Recolour:** each part is stored as a grey (its middle brightness at 204; the body's and each outfit's range is fixed in `RANGE` and `WORN_RANGE` in `person_full.py`, so adding a frame never shifts a shade) and recoloured by gradient map in the game, so draw each part in one hue family and let light and shade be brightness.
- **The walk (310):** four frames, step a, pass, step b, pass, and none may be the stand again (`check_art.py` fails), or the walk seems to pause. Facing you or away, a step lifts one foot two pixels, and the pass after it has the other foot already a pixel up. There the torso is four rows, not five: the clothes' scripts leave out the row that shows least (`torso` in `outfit_draft.py`).
- **Walking and seated (183c):** draw the head a pixel lower on each step and two lower seated; the builder reads how much lower from the top of the hair and moves the face with it.
- **Faces (183c):** each cell of `faces.png` is the whole farmer with that style painted on; the builder keeps only the pixels that differ from row 1 (round eyes). Eyes are painted in exact colours (188): pupil (0, 0, 160), the colour picked (60, 80, 230), its lit part (150, 170, 255), white or a glint (255, 255, 255), the white in shade (198, 196, 218), lash or lid line (30, 15, 38). Keep an eye to what a blink covers: columns 8 to 10 and 13 to 15 facing you, 15 to 17 from the right, rows 18 to 20 (from the side the lash line on row 17 too), or it leaves loose pixels when it shuts; `tools/sprites/face_draft.py` draws the bright ones, the wide ones, the lashes, the arched brows, the noses, the mouths and the face shapes (327). Glasses have a lens with an eye of their own on it, in the same colours (329): an empty frame crowds the eye below and swallows a narrow one. The marks are drawn by `tools/sprites/marks_draft.py`; run it again when row 1 changes. Brows go on rows 16 and 17, which every hair style leaves bare facing you and from the side (245, tests/brows-art.test.mjs). Brows are recoloured as hair; everything else on the face as skin, except blue in an eye (the eye colour) and white or black (kept as drawn). The face is drawn over the hair.
- **Done for you:** the hair's second colour (highlights, roots, tips, two-tone), short sleeves and mittens (from each frame's hands), hair trimmed under a hat, where the hands, eyes, mouth and portrait crop are (`PERSON.anchors`, `PERSON.hands`), and what a raised arm lifts above the collar (`reach`, drawn over the head).
- **A new style:** draw it in its file, rebuild, and label it so the game can use it: `HAIR_STYLES`, `BEARDS`, `TOPS`, `OUTFITS`, `EYES`, `BROWS`, `NOSES`, `MOUTHS`, `FACES` or `MARKS` in `src/data/people.js`, or a hat in `src/data/clothing.js` with `style: '<name>'`.

## Monsters: `art/monsters3/`

Every monster is full colour since 186f: see "Full colour" below. The key-colour form described first (`art/monsters/`, `art/monsters.gpl`) still builds, but no monster uses it.

One file per shape, `<shape>.png`: a strip of 24 x 24 frames, as many as you like up to 16 (242; the slimes' are always four: resting, landing, taking off, mid-hop), the animation played left to right (walk cycles, wing beats). To add frames, make the strip wider by 24 px each; the build measures the rest. A frame that is a warning (the spitter's open mouth) is named by `tell` in `src/data/sprites.js` `MONSTERS.kinds`: it is held while the creature is about to strike and left out otherwise (382). Walkers stand on the bottom centre; flyers are drawn at their resting height and the game bobs them. Shadows are drawn by the game, so leave them out.

Unlike people, monsters are drawn with their **outlines**, exactly as they look. The palette has keys for the parts the game colours:

| Key | Becomes |
| --- | --- |
| the four blues (B, b, c, x) | the body, lit to deepest: tinted to each monster's colour, flashing white when hit |
| the two greens (G, g) | the glow: tinted to the kind's glow colour |
| magenta (L) | the outline: a dark shade of the body, or a lighter rim on dark kinds |
| white (W) | a see-through shine over the body |

**Any other colour is drawn exactly as you paint it:** eyes, teeth, claws, moss, sparks. The build warns you if a colour is only a shade off one of the keys, as that is usually a slip.

One shape can serve several monsters, tinted differently (the beetle shape is also the scuttler). The colours, glow and rim of each monster are in `src/data/sprites.js` (`MONSTERS.kinds`).

**A new monster:** save `art/monsters3/<shape>.png`, rebuild, and give it an entry in `MONSTERS.kinds`, plus the monster's own data.

### Full colour: `art/monsters3/` (roadmap 186)

Monsters are painted in the people's manner, with no palette and no letters, so they look like the same game. A shape saved as `art/monsters3/<shape>.png` replaces its `art/monsters/` strip (keep only one of the two). It has the same layout: a strip of 24 x 24 frames, feet on the bottom row, no shadow.

- **Creatures on foot with a gait** (242, 243; any kind with a `gait` in `src/data/monsters.js`): the strip is one whole walk cycle, two steps, and the first frame is also how it stands still. For the golem the second and fourth frames have a foot up. Do not paint the lurch, the lean, the climb or the pauses: the game adds them to whatever you draw (`src/data/gaits.js`), and turns the frames by the ground covered, so the feet keep up. If you draw much longer or shorter steps and the feet slide, set `stride` on the kind in `src/data/sprites.js` to the px one cycle should cover (12 if you leave it out).

- **Paint the body in one hue family**, outline included: light and shade are brightness. The build stores each body pixel as a grey, by where its brightness falls among the body's (the darkest 0, the tone used most 204, the brightest 255). The game then recolours it per monster with the people's gradient map, so the darkest tone becomes the colour's own outline and shading turns cool in shadow and warm in light. Paint most of the body in the one tone that should be the colour each monster is given: the tone used most becomes that colour.
- **Everything else is drawn exactly as painted:** black, white, and any colour more than 45 degrees of hue from the body (eyes, a mouth, cheeks, a shine, moss).
- **A glow** (sparks, a lit eye, a glob) is painted in violet to magenta (hue 280 to 320 degrees, saturated) and tinted to the kind's glow colour; its dimmer tones stay dimmer light. Keep that hue for glows only (186b).
- **The outline is the body's darkest tone** (186c). The build moves it to the outline band, and the game draws it in the kind's rim if it has one (the dark kinds' lighter outline on the Hollow's floor), or else in the outline tone of the monster's colour. Paint the outline in one darkest tone and nothing else inside the body that dark.
- **Starting from the old art:** `python3 tools/sprites/monster3_from_key.py <shape>` repaints a key-colour strip in the ramp's tones, with the same pixels, and moves it to `art/monsters3/`. It paints the body in a hue far from the strip's own colours, so a moss cap stays moss. The slimes (186a, 186b), the dark kinds (186c), the beasts and chargers (186d), the undead and spirits (186e) and the rest (186f) were done this way; each is the same drawing. From then on the PNG is the source: edit it by hand.

- **Everything faces right**, flyers too: the game mirrors a creature that goes left. The boar, bristle hog, sand bull, hounds, dust devil, wasp, soot puff and ash swarm were first drawn by `tools/sprites/creature_draft.py` (305); paint over their strips as over any other.

- **Eyes and volume** (186f): give an eye 2 x 2 pixels with a glint, or a lit eye with a dark pupil, never one dot. Round a body with a step of light round its highlight and a step of shade along its underside. Keep the main tone the one used most: the build takes the most used tone as the monster's colour, so thinning it out shifts every shade.

### From a big painting (roadmap 360)

`python3 tools/sprites/monster_fit.py <shape> <picture> --sheet out.png`, then `build_art.py`. The first keeps the painting in `art/monsters3/source/` with a small recipe beside it (`<shape>.json`) and fits it to the strip; `--sheet` draws the strip before and after, to look at. Without a picture it fits the kept one again, after a change to its recipe.

- **The painting:** four poses in a grid of 2 x 2 on plain magenta or green, facing right, with room between them, in the order they are played (see the frames above); a sleeping disguise is one pose. Paint it chunky: at 24 px, what is thinner than a 24th of the creature is lost.
- **Its own colours:** a fitted creature is drawn as painted, on one `paint` band, and `color`, `glow` and `rim` in the game's data no longer colour it. A blow's white and a wind-up's red wash over it (`wash` in `src/data/sprites.js` `MONSTERS`). The slime is the exception (`tinted`): the game colours it by floor, so paint its body in one hue.
- **The recipe** is written for you, from the creature as it was: `big` (how big its body is, in px: the middle between its width and height), `foot` (the row its feet stand on; less than 24 for one that flies), `line` (its outline's one colour, for the dark ones with a light rim; without it the outline is the dark of what it goes round) and `backdrop`. You can add:
  - `sizes`: how much bigger to draw each pose, `[1, 1.1, 1, 1]`, when the painting has them uneven (the tool says so); `flip`: the poses that face left, `[2]` for the third; `cells`: which places in the grid to play, in order; `grid`: another one, `[3, 2]`.
  - `small`: details too fine to survive, an eye or a smile, drawn in game pixels instead (373; `slime.json` has three). Each is taken out of the painting first: `at`, its middle in each pose, px of the painting (one wider than 1400 px is shrunk to that first; `[]` where a pose has none), and `clear`, how wide and tall a box round it to fill in. Then `pixels` are set there, in `colours` (`line` is the outline's own), moved by `by` in each pose, `[across, down]` in game px, when the face needs more room than the painting gives it. A new painting of the same creature drops them from the recipe: their places are read off again.
  - `loose`: `true` on a `small` detail that hangs off the body, legs or a feeler (`mite.json`): its box is emptied, and it is drawn outside the body too. Legs thinner than a 12th of the creature need it.
  - `fill`: on a `small` detail, the colour its box is filled with, when the one most of its border has is not the right one; with `pixels` `[""]` it only paints over (the brown thighs on `beetle.json`'s belly). A head painted a little differently in each pose is steadier drawn once, as one detail.
  - `trim`: `true` measures the creature after its `loose` boxes are emptied, so a long tail taken out (and drawn shorter) leaves its body more of the 24 px (`boar.json`).
  - `middle`: the x, px of the painting, in the first pose, that goes over the frame's middle, when a feeler or a tail to one side would push the body off it (the creature jumps aside as it turns).
  - `closed`: `true` draws the outline all the way round, over a light rim painted just inside it (a `tinted` one always is).
  - `colours`: how many the strip has (20); `rare`: how much a small spot such as an eye outweighs its size (0.2; more keeps more of them).
- **By hand after:** the strip is an ordinary one. Once you paint over it the tool leaves it alone (`--overwrite-painted` replaces it).
- It stops, with nothing changed, when the backdrop is not plain, a pose is missing or two poses touch.

How wide a creature is to a blow is measured from its frames (282: three quarters of what is drawn either side of its middle), so a redrawn creature needs no numbers changed. Its height is too, and how much room others leave it (283). A weapon's length and thickness in the hand are measured by tools/sprites/weapons.py into src/data/weaponSheet.js, and its light and its blows follow them.

## Guardians: `art/guardians/` (roadmap 266)

Each boss has a strip of its own, `<kind>.png`, full colour and drawn exactly as painted (nothing is tinted): 8 frames of 96 x 80 across, 4 rows down. The feet stand on row 76 at the middle; it faces right; leave out the shadow. Keep each pixel fully opaque or clear.

- **Frames:** 1 to 4 a step (a hopper's: resting, breathing, crouched, springing), 5 gathering itself or crying out, 6 and 8 the strike's two halves (a charger's gallop; a leaper's flight, and where it lands), 7 thrown open.
- **Rows:** its body; what glows on it (eyes, flames, a lit heart), alone on a clear row; then both again as it is in its last stage. Paint the glow's pixels dimmer on the body row: the game lays the bright ones over them, and fades them while it stands open.
- **Where blows land** follows the drawing: before and behind its middle, as far as holds three quarters of what is painted on that side of it standing, so the tip of a staff or a tail does not count, and it turns as the guardian does. `body: [front, back]` in its `boss` entry (`src/data/monsters.js`) overrules it.
- **From a big painting** (269): `python3 tools/sprites/guardian_fit.py <kind>`, then `build_art.py`. The painting and its recipe stand in `art/guardians/source/`: `<kind>.jpg` or `.png`, six poses in a grid of 3 x 2 on plain magenta (standing, gathering, striking; the strike's end, thrown open, standing in its last stage), all facing right, and `<kind>.json`:
  - `cells`: which place in the grid holds which pose; `wide`: px across its widest pose; `colours`: how many the strip has.
  - `legs`: each leg's hip and foot (its lowest px) in the standing and last-stage poses, in px of the painting's cell, and its `beat` in the step (0 to 3); a leg's `near`: how far to either side of its line it goes, when a coat or a lantern hangs beside it; `stride`: how far feet reach and lift, how far the body rises.
  - `wounds`: outlines, on the last stage, of what shines there and nowhere else; `marks`: the same two points of the body in each pose, so the wounds are laid where they belong.
  - `step`: for one that hops or has no legs to move, the four frames by name instead of `legs` and `stride`: a pose, or `breath` (standing, let down to `breath` of its height).
  - `shine`: which colours are light: at `least` and at `most` so much red, green and blue, and one `over` another by so much.
  - `small`: details too fine to survive (the Rootgnawer's axes, the Mossmother's lilies), drawn in game pixels, and where they stand in each pose.
  - `backdrop`: `magenta` (the default) or `green`, for one with violet or rose in it. `fringe` can be `all`: that tinge comes out of the whole picture.
  - `swaps`: a part one pose has wrong, cut from a pose that has it right (`from`, `cut`, a polygon, `middle`) and set down on it (`to`, `at`). `clear`: what is taken out first; `under`: the part goes behind the figure.
  - `stars`: painted stars and their halos to take out (`at`: per pose, centre, radius, and the y under which the hollow `behind` it shows), for `small` to set a crisp one there. A `small` item with `shines` is part of the light.
  - `step` can be `drift`: the picture's loose parts rise and sink `drift` px of the painting, each in its own time. `float`: px each pose hangs over the ground. `dull`: how bright the thrown-open pose is kept (1).
  - `pieces`: a last stage that is all loose parts and has one picture: how far each pose spreads them from its `middle`, or how far they `fall`. It needs no `wounds` or `marks`.
  - `from` (295): where a blow leaves it, for a guardian whose fire or beam does (the Ember Wyrm's mouth, the Prism Golem's star): `strike` and `last`, each `[x, y]` for the two halves of the strike, px in the finished 96 x 80 frame. Look at them again after a new painting: the build stops if nothing is drawn there.
  - `pad`: px of the painting kept on either side of each cell, for figures that reach into the next one; every x in the recipe counts from there.
  - `cracks`: glowing cracks drawn over the last stage, where the painting's are too fine to last: `lines` on the last stage's picture, `wide` at their start, a dark `rim`, colours `core` and `edge`. `marks` carries them to the other poses, in place of `wounds`.
    It can be a list, when an arm and a chest move apart: each entry has `lines`, `wide` and `marks` of its own, and `crack` holds what they share. Where a body changes shape (a gown), an entry's `lines` can be given by pose instead, each on that pose's own picture, with no `marks`.
  - `bare`: per pose, outlines of what the last stage no longer carries (a sceptre), taken out of that stage only. `closed`: outlines of the hand where it was, filled with the colour `fist`.
  - `worn`: a part of the last stage's picture that its other poses wear too (a bared head): `cut` it out, `clear` what it replaces, both outlined on the last stage's picture, and how far to move it `at` each pose. In place of `wounds`. It can be a list. With `marks` (two points of the part in each pose) in place of `at` it turns with the pose too; `within` outlines the most of it a pose shows, where an arm is in front. `shining` takes only what shines in the outline (flames, and not the hem behind them).
  - `burns`: the colour that what shines takes on in the last stage. In a `small` item's `at`, `last gather` is that pose in the last stage only.
  - `middle`: per pose, the x that goes over the frame's middle, when the picture's own middle is not the creature's (a long staff).
  - `step` can be `sway`: the body leans `sway` px of the painting to one side and the other, its hem where it was.
  - `heated`: the poses that take the last stage's colours, learnt from `stand` and `last`, when that stage is the same body in other colours. In place of `wounds`.
  - `step` can be `wave`: `wave` is how far, in px of the painting, a wave lifts a long body as it runs down it, and how long the wave is.
  - `contrast`: how far light and dark are pushed apart, and how much light is added ([0.18, 8]; less for a white creature).
  - `soft`: how far fine lines are smoothed first (5; 3 keeps more). `fringe`: px of magenta tinge to take off the edges. `specks`: scraps of fewer px than this are dropped.
  - `edge` (322): a clean outline. The silhouette loses its hairs, nicks and gaps up to `hole` px (what glows keeps its shape), the painting's own dark edge goes where it is darker than `lift` of what is behind it, and one line goes round, `tint` of the way from `line` to the colour beside it. `fine`: only what is one px deep goes, for a figure with fingers, a crown or a staff. Without `edge`: a plain line round the silhouette as it comes.
  A new painting of the same kind needs its places read off again.

## The Dunes' land (roadmap 273)

Four ordinary pictures in `assets/sprites/`, full colour and drawn as painted. Paint over them, keep the canvas size, run `build_art.py`. No code to touch: the game cuts the ridges' shape from the map and only fills it from here.

| File | What it is |
| --- | --- |
| `dunes-sand.png` | 256 x 256, the open sand. Laid end to end, so its left edge must meet its right and its top its bottom (most editors have a "tiled" view) |
| `dunes-rock.png` | rows 0 to 255: the top of a ridge, joining itself the same way. Rows 256 to 283: its cliff, lip at the top, foot at the bottom, joining itself left to right (a ridge too thin for all of it shows the lip and the foot). Rows 284 to 295: the low cliff of a second storey. Rows 296 to 303: eight squares of colour, for the outline, the sunlit rim (2), the shaded side (2), the shade on the rock, the shade on the sand, the sand at the foot |
| `dunes-palms.png` | three palms, 56 x 64 each, the foot at the bottom middle. No shadow |
| `dunes-bits.png` | 16 x 16 each. On the sand: dry grass (2), stones, a cactus, a bone, a thornbush. On the rock: boulders, a slab, a crack, sand in a hollow (and the thornbush) |

`tools/sprites/dunes_land.py` drew the first ones and keeps any you have painted since. How round the ridges are, how tall their storeys stand and what lies on them: `src/data/dunesLand.js`.

## The films and the great skeleton (roadmap 316)

Paint over them, keep the canvas size, run `build_art.py`; no code to touch.

| File | What it holds |
| --- | --- |
| `films.png` | 792 x 200, frames of 132 x 25. A row a film, in the order of `FILMS` (`src/data/theatre.js`: spring, summer, autumn, winter, then the even years' four). Left to right three shots of two frames each: the two frames alternate, so what differs between them moves. Fill every frame to its edges |
| `bones.png` | 80 x 60, the museum's skeleton on its plinth, see-through round it. The bottom row stands on the floor |

How long a frame and a shot last: `ms` in `src/data/showArt.js`. The lobby's poster is a 28 x 12 cut of the film that is on; which part: `poster` in `FILMS`.

## The quarry's floor (roadmap 315)

`assets/sprites/quarry-floor.png`, 384 x 512, full colour and drawn as painted: the whole pit as you see it, 24 x 16 tiles, and under it the same in winter. The outer 16 px lie under the rock walls, except at the gate (rows 112 to 127 on the left). Rocks stand on it anywhere and the farmer walks all of it, so leave out what looks solid. Paint over it, keep the canvas size, run `build_art.py`. `tools/sprites/quarry_floor.py` drew the first one and keeps any you have painted since.

The farm layouts with a quarry of their own show pieces of the same picture (`starts` in `src/data/quarryFloor.js` says from where), inside the edge the terrain sheets draw.

## The Dunes' landmarks (roadmap 277)

Five more pictures of the same kind. Paint over them, keep the canvas size, run `build_art.py`; no code to touch.

| File | What it is |
| --- | --- |
| `dunes-gate.png` | the Buried Gate, 208 x 128, shut and then open. Under them three discs, 12 x 12 (day, bone, deep), laid in the door's sockets as they are found |
| `dunes-ruins.png` | old columns, 24 x 48 each: three broken ones and a fallen one for the open sand, then a whole one and a stump for the halls below |
| `dunes-ribs.png` | ten ribs, 48 x 80 each: the far five, then the near five. Under them the skull, 112 x 96, with the disc in its eye and without, and three knobs of backbone, 24 x 16 |
| `dunes-sisters.png` | the eldest (looks east), the middle one (at her feet), the youngest (north), 40 x 72 each; bottom right, the Far Well's stone, 40 x 32 |
| `dunes-wagon.png` | the lost wagon, 72 x 64 each: laden, laden with its rags blown, searched, searched and blown |

Each stands on one point of its cell, `foot` in `MARKS` (`src/data/dunesLand.js`): keep its base there, or move the number with it. The sand against its foot is part of the picture; the shadow on the ground is not. Whoever walks behind one is seen through it, read off the painted pixels themselves. `tools/sprites/dunes_marks.py` drew the first ones and keeps any you have painted since.

## The falls (roadmap 304)

Cragmoor's falls, the hidden grove's and the island's share one water; the first two have painted rock. Paint over them, keep the canvas size, run `build_art.py`; no code to touch.

| File | What it holds |
| --- | --- |
| `falls-rock.png` | 640 x 192, cells of 160 x 96: Cragmoor's crag, then the grove's bank; spring, summer, autumn, winter. The top of the cell is the edge of the map |
| `falls-water.png` | 192 x 96. On top four strips of 32 x 64: the falling water, the bright threads that slide faster over it, then both for winter. Under them the foam where it lands, 48 x 16, four frames, then four for winter |

- **Leave the gap open:** the water shows through x 64 to 96 of each rock. What you paint in the gap stands in front of the water, as the two teeth of rock do.
- **The strips run on:** the bottom row of a strip meets its top row as it slides, so paint across that seam.
- **Where the rock is solid** is in `src/data/falls.js` (`ROCKS`), with how far the water drops. The island's cliff is on `isle.png`.

## The farm's rooms (roadmap 304)

The greenhouse, the farm cave, the shrine, the attic and the shed are each one picture. Paint over them, keep the canvas size, run `build_art.py`; no code to touch.

| File | What it holds |
| --- | --- |
| `room-greenhouse.png`, `room-cave.png`, `room-shrine.png`, `room-attic.png`, `room-shed.png` | 384 x 256 each: the whole room as you see it, 24 x 16 tiles. Set your grid to 16 px |
| `room-stands.png` | what stands in them, cells of 32 x 56, 12 a row, the foot at (16, 52): the six pedestals, a pillar, the fire (2), the crate empty and of fruit, a log; the six pedestals lit, a log in mushrooms, a bat (2), three potted plants; the crate of mushrooms |
| `room-sun.png` | 384 x 1280, a room under another in the order above: where the sun falls by day, as see-through light. The game fades it with the hour and the weather |

- **Where you walk does not change with the picture** (`src/data/maps.js`): keep the greenhouse's beds at (32, 64) to (368, 160), the attic's floor at (64, 48) to (320, 160), the shed's at (64, 48) to (320, 192), and every way out where it is.
- **The attic's and the shed's walls:** the 16 rows over the floor are the player's to hang pictures on, so keep them plain. The windows at (120, 16) and (248, 16) are drawn by the game, which knows the weather.
- **What stands** is seen through while somebody is behind it. No shadow on the ground: the game lays it.

`tools/sprites/farm_rooms.py` drew the first ones and keeps any you have painted since.

## The Sun Vault (roadmap 278)

Two pictures of the same kind: the rooms of the Sun Vault and the Sunless Stair, and what stands in them and in the Mirror Court. Paint over them, keep the canvas size, run `build_art.py`; no code to touch.

`dunes-vault.png`, 256 x 176:

| Where (x, y, size) | What it is |
| --- | --- |
| 0, 0, 128 x 128 | the floor, laid end to end: each edge must meet the opposite one |
| 128, 0, 80 x 80 | the sun set in the floor, clear outside its circle |
| 128, 96, eight of 16 x 16 | the inlaid border beside a wall to the north, south, west, east; then the turn where a wall only touches the north-west, north-east, south-west, south-east corner |
| 0, 128, 128 x 29 | a wall's face, joining itself left to right |
| 0, 160, 128 x 12 | the same where the wall is one tile thick |

`dunes-sun.png`, 320 x 120, cells of 32 x 40 unless said:

| Row | Cells |
| --- | --- |
| 1 | mirror set as `/`, as `\`, then both with the sun in them; the eye shut, open; the glass eye dark, lit; the light slot dark, lit |
| 2 | a wide door's left half, its right half, a narrow door (16 x 40 each); the chest shut, open; the stair down; the plaque |
| 3 | the hoard, 128 x 40; what is left of it once taken |

The beam meets a mirror 6 px above its foot, at the middle of the cell. Keep the two turns easy to tell apart: every puzzle rests on it. `tools/sprites/dunes_vault.py` drew the first ones and keeps any you have painted since. The dark tops of the walls are `cave-sun.png`, like any cave.

## The mines' fixtures: `assets/sprites/pieces.png` (roadmap 306)

One row of 16 x 16 frames, in the order of `PIECES_SHEET.names` (`src/data/sprites.js`): the smelter, anvil, chests, levers, crystals, gates and braziers among them. Paint over any of them, keep the canvas size, run `build_art.py`; no code to touch. Flames over a lit sconce or brazier, and spikes while they are up, are drawn by the game on top (`src/render/catacombs.js`): keep a cup or bowl where it is, and the plate's holes too.

## Buildings: `art/buildings/` (roadmap 271)

One picture per building, drawn exactly as painted: `cottage.<neighbour>.png`, `storefront.<shop>.png`, `house.png` (the farmhouse), `barn.barn.4x2.png` and so on; `scaffold.*` is each farm building going up. This is the only place a building is drawn: repaint it, run the build, and everything about it follows.

Each file is **four frames of the same size, side by side**:

| Frame | What to paint |
| --- | --- |
| 1 summer | the building (also spring and autumn) |
| 2 winter | the same in snow |
| 3 night | only the glass, in the colours it glows, everything else clear. Each separate patch is one window: it casts light on the ground after dusk, and is shuttered in a storm (homes and the lodge) |
| 4 marks | what moves on it, in these exact colours; leave it clear if nothing does |

| Mark | Colour | What the game does there |
| --- | --- | --- |
| one pixel | magenta `#ff00ff` | the top of the chimney: smoke rises from it |
| an upright line | cyan `#00ffff` | a clock: the bottom pixel is its middle and the line its minute hand at twelve. Paint the dial without hands |
| one pixel | yellow `#ffff00` | the hub a mill's sails turn on. Paint the mill without sails |
| upright lines | green `#00ff00` | falling water, from top to bottom |
| two pixels | blue `#0000ff` | the left and right ends of a basin's water |
| two pixels | red `#ff0000` | the left and right ends of the line bunting hangs along (the town hall) |
| single pixels | orange `#ff8000` | the farmhouse's four reckoning lamps: the top left corner of each (4 wide, 6 tall) |

- **Where it stands:** the corner of the building's first tile is at (16, 48) of each frame, so set your editor's grid to 16 px: one clear tile to the left, three above for the roof. A cottage's walls are the three by two tiles from there, its door in the middle of the bottom row.
- **Room to grow:** add whole tiles to the right or the bottom of all four frames. What stands in the way of people does not change with the picture: that is the map (`src/data/maps.js`).
- **The shadow** on the ground is see-through black and is kept. Any other see-through pixel is made solid or clear.
- **It is refused, with the pixel named,** if a frame is missing or of another size, a window is lit where the building is not, or a mark is in another colour.
- **The chimney** (345) stands on the roof or rises behind it: carry the stack down until all of it meets the tiles, with a strip of lead (`#a39f97`) where they meet, snow in winter. The build says `look at ...` if a stack of 5 px or wider has air under it; it builds all the same, and a thin pipe may bend.
- **A new building** needs a picture named after its key (`buildingKey` in `src/render/buildings.js`): copy the nearest one. `tests/houses.test.mjs` says which is missing.
- **The shops** (`storefront.*`) were first drawn by `tools/sprites/shopfronts_draft.py` (303); paint over them as over any other. Leave out of the night frame whatever stands in front of a window. The farmhouse's front came from `tools/sprites/farmhouse_draft.py` (313) the same way: keep x 66 to 79 clear from y 32 down, where the mailbox stands, and its roof below y -16, the top of the farm. `storefront.hall.ashgrove` is the town hall once the company has bought the old wing.
- **What you build on the farm** (347) was first drawn by `tools/sprites/farm_buildings_draft.py`, with the shops' brushes; paint over it as over any other. Keep the roof at or below y -15: a picture that covers the whole tile row behind it takes away the floor laid there (`tests/houses.test.mjs`).
- **A building going up** (348), `scaffold.*`, was first drawn by `tools/sprites/scaffolds_draft.py`. A new farm building needs one too.
- **See them all:** `node tools/homes_sheet.mjs` draws every neighbour's home in summer, in snow, at night, in a storm and inside, into `polish/homes/`.

## For whoever works on the scripts

`tools/sprites/artsrc.py` reads the monsters' palette and frames. `tools/sprites/person_full.py`, `monsters.py`, `guardian_sheet.py` and `building_sheet.py` build the sheets and write their layouts to `src/data/` (`personSheet3.js`, `monsterSheet.js`, `guardianSheet.js`, `buildings.js`). `tests/art-sources.test.mjs` checks that every style and shape the game uses has its file, in the right size, and `tools/sprites/check_art.py` (CI's Art workflow) that the committed sheets are what `art/` builds: commit the rebuilt sheets with any change to `art/`. A script that draws a sheet saves it with `artsrc.save_sheet`, so that painted work is kept.

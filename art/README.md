# Editable art: people and monsters

The people (the farmer, every neighbour, the child) and the monsters are drawn here, as ordinary PNG files you can open in any pixel editor: Aseprite, LibreSprite, Pixelorama, Piskel, GIMP, Krita or Photoshop. A build script turns them into the game's sprite sheets in `assets/sprites/`. Never edit `assets/sprites/person3.png` or `monsters.png` directly: the next build overwrites them.

## The loop

1. Monsters: load `art/monsters.gpl` into your editor (or pick colours from `monsters-palette.png`). People are full colour, with no palette.
2. Edit a PNG and save it as PNG, without changing its size. Zoom in a lot; one pixel is one game pixel.
3. Rebuild the sheet, from the repository's root (needs Python 3 and Pillow, `pip install pillow`):

```bash
python3 tools/sprites/person_full.py
```

```bash
python3 tools/sprites/monsters.py assets/sprites/monsters.png preview-monsters.png
```

4. Check it in the game, and with `node tools/sprites/people_lineup.mjs lineup.png` (every neighbour, four ways).

## People at 24 x 32: `art/person3/` (roadmap 183)

Full colour, drawn by Nuno: no palette, no letters. The only person sheet since 183f (the 16 x 20 and 16 x 32 art was retired; the history has it). Every file is 24 x 32 frames, the feet on the bottom row; rows down, up, right, left (the left drawn, not mirrored). Keep each pixel fully opaque or clear.

| File | What it is |
| --- | --- |
| `body.png` | the farmer: columns stand, step a, pass, step b, seated |
| `body-child.png`, `body-<type>.png` | the child, and the body types (slim, broad, round, tall, petite) |
| `hair.png` | the bald scalp, then one row per hair style and beard |
| `faces.png` | one row per face style (eyes, brows, nose, mouth, face shape, mark) |
| `hats.png`, `extras.png` | hats; glasses, the scarf, jewels and the satchel |
| `outfits/<style>.png` | dresses, coats, overalls, aprons, cardigans, skirts, shorts, waistcoats |
| `poses.png` | the 12 idle poses (stretch, watch, hat hold, wave, scratch, fan, hug, umbrella...) |

- **Build:** `python3 tools/sprites/person_full.py` writes `assets/sprites/person3.png` and `src/data/personSheet3.js`; `check_art.py` checks they match.
- **Parts by colour (183b):** `tools/sprites/person3_split.py` says which part each pixel is (write a check image with `python3 tools/sprites/person3_split.py check.png`). Hair is warm yellow to brown, and pink above row 17 (the fringe line); skin is pink below it, on the face side from the side; eyes are blue, whites very light; the shirt is teal; trousers rows 28-30, shoes row 31; black (lightness under 10%) is the line, kept as drawn. A part drawn in another colour needs a rule there, or its own layer file.
- **Recolour:** each part is stored as a grey (its middle brightness at 204) and recoloured by gradient map in the game, so draw each part in one hue family and let light and shade be brightness.
- **Walking and seated (183c):** draw the head a pixel lower on each step and two lower seated; the builder reads how much lower from the top of the hair and moves the face with it.
- **Faces (183c):** each cell of `faces.png` is the whole farmer with that style painted on; the builder keeps only the pixels that differ from row 1 (round eyes). Brows are recoloured as hair; everything else on the face as skin, except blue in an eye (the eye colour) and white or black (kept as drawn). The face is drawn over the hair.
- **Done for you:** the hair's second colour (highlights, roots, tips, two-tone), short sleeves and mittens (from each frame's hands), hair trimmed under a hat, where the hands, eyes, mouth and portrait crop are (`PERSON.anchors`, `PERSON.hands`), and what a raised arm lifts above the collar (`reach`, drawn over the head).
- **A new style:** draw it in its file, rebuild, and label it so the game can use it: `HAIR_STYLES`, `BEARDS`, `OUTFITS`, `EYES`, `BROWS`, `NOSES`, `MOUTHS`, `FACES` or `MARKS` in `src/data/people.js`, or a hat in `src/data/clothing.js` with `style: '<name>'`.

## Monsters: `art/monsters/`

One file per shape, `<shape>.png`: a strip of four 24 x 24 frames, the animation played left to right (walk cycles, wing beats, a slime's hop). Walkers stand on the bottom centre; flyers are drawn at their resting height and the game bobs them. Shadows are drawn by the game, so leave them out.

Unlike people, monsters are drawn with their **outlines**, exactly as they look. The palette has keys for the parts the game colours:

| Key | Becomes |
| --- | --- |
| the four blues (B, b, c, x) | the body, lit to deepest: tinted to each monster's colour, flashing white when hit |
| the two greens (G, g) | the glow: tinted to the kind's glow colour |
| magenta (L) | the outline: a dark shade of the body, or a lighter rim on dark kinds |
| white (W) | a see-through shine over the body |

**Any other colour is drawn exactly as you paint it:** eyes, teeth, claws, moss, sparks. The build warns you if a colour is only a shade off one of the keys, as that is usually a slip.

One shape can serve several monsters, tinted differently (the beetle shape is also the scuttler). The colours, glow and rim of each monster are in `src/data/sprites.js` (`MONSTERS.kinds`).

**A new monster:** save `art/monsters/<shape>.png`, rebuild, and give it an entry in `MONSTERS.kinds`, plus the monster's own data.

## For whoever works on the scripts

`tools/sprites/artsrc.py` reads the monsters' palette and frames. `tools/sprites/person_full.py` and `monsters.py` build the sheets and write their layouts to `src/data/personSheet3.js` and `src/data/monsterSheet.js`. `tests/art-sources.test.mjs` checks that every style and shape the game uses has its file, in the right size, and `tools/sprites/check_art.py` (CI's Art workflow) that the committed sheets are what `art/` builds: commit the rebuilt sheets with any change to `art/`.

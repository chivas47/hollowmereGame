# Editable art: people and monsters

The people (the farmer, every neighbour, the child) and the monsters are drawn here, as ordinary PNG files you can open in any pixel editor: Aseprite, LibreSprite, Pixelorama, Piskel, GIMP, Krita or Photoshop. A build script turns them into the game's sprite sheets in `assets/sprites/`. Never edit `assets/sprites/person.png` or `monsters.png` directly: the next build overwrites them.

## The loop

1. Load the palette into your editor: `art/person.gpl` for people, `art/monsters.gpl` for monsters. Most editors import `.gpl` files; if yours does not, pick colours from `person-palette.png` or `monsters-palette.png`.
2. Edit a PNG and save it as PNG, without changing its size. Zoom in a lot; one pixel is one game pixel.
3. Rebuild the sheet and a preview, from the repository's root (needs Python 3 and Pillow, `pip install pillow`):

```bash
python3 tools/sprites/person.py assets/sprites/person.png src/data/personSheet.js preview-people.png
```

```bash
python3 tools/sprites/monsters.py assets/sprites/monsters.png preview-monsters.png
```

4. Open the preview to check it, then the game itself. If a colour is wrong the script stops and names the file, the pixel and the nearest palette colour.

## Chibi people at 32 x 40: `art/person3/` (roadmap 182)

The same parts, palette and rules, in frames 32 wide and 40 tall (the feet at (16, 40)), in the style of `art/pilot/farmer.png`: a head about 60% of the figure, eyes three columns wide (white, highlight, pupil), hair in locks with a dark line between them. Build with `PERSON_SET=person3 python3 tools/sprites/person.py` (writes `assets/sprites/person3.png` and `src/data/personSheet3.js`); its anchors are `ANCHORS['person3']`. The game draws it only with `?people=chibi` until roadmap 182f.

- **Inner lines:** the outline round a figure is still worked out, never drawn. A line inside it (between an arm and the torso, the legs, an ear and the hair) is drawn with the outline letters `7` skin, `8` shirt, `9` trousers, `0` shoes and `d` hair, so it takes that colour's near-black like the outline does.
- **Rows:** eyes on rows 23-24 (each three columns: 11-13 and 18-20 facing you, 20-21 from the side), brows on row 22, the mouth on row 26, the collar on row 29, the belt on row 34. Draw the steps level: the build drops rows 0-34 a pixel on each step.
- **Child and poses (182b):** `body-child.png` is the adult head 4 rows lower (`childDy`) on a six-row body: collar row 33, arms columns 10-11 and 20-21, hands row 36, legs and shoes rows 37-38. The 12 idle poses are ops in `tools/sprites/poses3.py`, never drawn: keep the arm columns and rows above, or move them there too.
- **Faces (182c):** `tools/sprites/person3_faces.py` wrote the other face styles (eyes, brows, noses, mouths, face shapes, marks). Keep an eye inside its three columns on rows 23-24, or the blink and faces leave it showing.
- **Hair and beards (182d):** `tools/sprites/person3_hair.py` wrote the other 14 hair styles and the beards from the head's shape. A fringe stops at row 20 over columns 10-21; side hair runs down columns 8-9 and 22-23 and further out.
- **Clothes (182e):** `tools/sprites/person3_clothes.py` wrote the outfits (5 columns per view, from body.png's frames), hats, extras, jewels and the satchel (one column per view). Hats cover rows up to 17; glasses frame the eyes on rows 22-25; earrings hang at columns 7 and 24 facing you and at 14 from the side; necklaces lie on rows 29-31. Rerunning the script overwrites these files, so edit by hand only once it is retired.
- **Where it came from:** `tools/sprites/person3_from_pilot.py` cut the first parts from the pilot's letter grids (`tools/sprites/pilot_farmer.py`). Once an artist edits the PNGs, edit the PNGs; rerunning that script overwrites body, body-child, eyes-round, brows-soft, mouth-small and hair-short.

## People at 16 x 32: `art/person2/` (roadmap 181b)

The same parts, palette and rules as `art/person/`, in frames 16 wide and 32 tall (the feet at (8, 32)). Build with `PERSON_SET=person2 python3 tools/sprites/person.py`, which writes `assets/sprites/person2.png` and `src/data/personSheet2.js`. Its anchors (eye and mouth rows, collar, hips) are `ANCHORS['person2']` in the script, checked against the art. The game draws from it only with `?people=big` until roadmap 181f.

181b2 adds `body-child.png` (a child about 24 px tall: the adult head `childDy` = 5 rows lower on a short body, every view, step and seated frame like `body.png`). Body types and poses are worked out, never drawn: the types reshape the adult (`TYPES`, `typeRows` = 2 for tall and petite) and the 12 idle poses are ops on the standing frame in `tools/sprites/poses2.py` (one arm drawn facing you, mirrored for the back view). Keep a raised arm within column 13 below the collar, so the broad type still fits the frame; whatever a pose raises above the shoulders becomes the `reach` part, drawn over the head.

181c draws every face part here. Keep eyes on rows 8-9 (each two columns, the white on the outer side, so a blink covers it), brows on row 7, the nose's tip on row 10 and the mouth on row 11, or move `ANCHORS['person2']` with them: the build checks the eye columns and the short hair's width (`head`).

181d draws every hair style and beard here. A fringe stays off row 7 over the brows (columns 3-6 and 9-12 facing you, 9-13 from the side), or its outline hides them. Short hair sets the `head` anchor: keep it 14 columns wide (1 to 14).

181e draws every outfit, hat, pair of glasses, jewel, the scarf and the satchel here. Outfits may have a fifth column, the seated frame drawn in place (a skirt or a coat over the lap); without one, seated takes the standing column moved down by the seat. Hats cover the head down to row 6: under a hat the hair shows from row 7 (`hatLine` 3), so a brim on row 6 keeps the brows in view. A garland (`OPEN_HATS` in `src/data/people.js`) sits on the whole hair instead. Keep worn parts within columns 2-13 facing you and 3-12 seated from the side, so the broad type still fits the frame.

## People: `art/person/`

A person is built from parts stacked over each other, so one hat fits every head and every neighbour can mix styles. Each part is its own file:

| File | What it is |
| --- | --- |
| `body.png` | head, hands, shirt, trousers and shoes |
| `body-child.png` | the child's body: the same head on a short body |
| `eyes-<style>.png` | eyes (`eyes-round.png` is the eyes everyone had; the body itself has none) |
| `brows-<style>.png`, `nose-<style>.png`, `mouth-<style>.png` | brows, noses and lips |
| `face-<style>.png` | face shapes: skin added to the jaw or cheeks |
| `mark-<style>.png` | freckles, a mole, a scar, a birthmark, a tattoo |
| `hair-<style>.png` | hair styles |
| `beard-<style>.png` | beards |
| `hat-<style>.png` | hats (they may stick up above the head, into the 4 rows of headroom) |
| `outfit-<style>.png` | dresses, coats, overalls, aprons, cardigans, skirts, shorts, waistcoats. Cardigans, aprons, waistcoats and coats are jackets (`JACKETS` in `src/data/people.js`), drawn over the rest in the acc keys; the coat is drawn in shirt keys and tinted to the jacket's colour |
| `extra-<style>.png` | glasses (round, square, sunglasses, a monocle), the scarf |
| `jewel-<style>.png` | 180e3: earrings and necklaces, in the jewel keys (`o`, `r`), tinted to the look's jewellery colour and never outlined |
| `gear-<style>.png` | things carried: the satchel |

**Frames** are 16 wide and 20 tall, the feet at the bottom centre. Every file has three rows: facing **down**, **up** and **right**. Left is drawn for you, by mirroring right.

- The bodies have five columns: standing, step a, passing (legs together), step b, and seated.
- Other parts have one column (the same on every step) or four (stand, step a, pass, step b; seated uses the standing one), or five: the fifth is the seated frame, drawn in place (181e).
- Draw parts in place, as they sit on `body.png`. Many editors let you open `body.png` as a layer underneath to line things up; delete that layer before saving.

**Colours** are the palette's, and only those: they say what each pixel *is*, not its final colour, because every neighbour wears their own colours. The skin key becomes each person's skin colour, the shirt key their shirt colour, and so on, each with a light colour, a shade and (for most) a deep shade. Eyes and brows have keys of their own, so each person's eye and brow colour can differ. A few colours are drawn as they are: cheeks, shines, brass, spectacle frames, buttons, lips and the marks.

The face's parts (eyes, brows, nose, mouth, face shape, marks) are drawn under the hair, so a fringe or a beard covers them; draw them where the face is, rows 3 to 8 of the head.

**Done for you:** patterns (stripes, check, dots, worked out over the shirt, trouser and jacket keys when drawn, so a new garment takes them with nothing to draw), the body types (slim, broad, round, tall, petite: the adult's finished frames reshaped, so every outfit, satchel, sleeve and pose fits them with no new art), a second hair colour for every style (highlights, roots, tips, two-tone, picked out of the style's own pixels, so a new hair style gets them all), the outline round every part, the one-pixel bob on walking frames, mirroring for left, hair trimmed to sit under a hat (`hair:<style>@hat`), the seated frames of hair and hats, and the idle poses (waving, stretching, holding a hat), which move the arms of the standing frame.

**A new style:** save a new file, for example `hat-sunhat.png`, rebuild, and give it a label so the game can use it: `HAIR_STYLES`, `BEARDS`, `OUTFITS`, `EYES`, `BROWS`, `NOSES`, `MOUTHS`, `FACES` or `MARKS` in `src/data/people.js`, or a hat in `src/data/clothing.js` with `style: 'sunhat'`.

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

`tools/sprites/artsrc.py` reads the palettes and frames. `tools/sprites/person.py` and `monsters.py` build the sheets and write their layouts to `src/data/personSheet.js` and `src/data/monsterSheet.js`. `tests/art-sources.test.mjs` checks that every style and shape the game uses has its file, in the right size, and `tools/sprites/check_art.py` (CI's Art workflow) that the committed sheets are what `art/` builds: commit the rebuilt sheets with any change to `art/`.

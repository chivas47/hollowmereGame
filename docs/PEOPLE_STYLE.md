# People: the art brief (Nuno, December 2026)

Nuno's brief for the person sprites, recorded as given, with the open questions it raises. No art is built from it yet: the questions at the end decide the size, the roadmap and how the sprites are made.

## The brief

He wants hand-crafted pixel art matching the density, detail and polish of a reference sprite sheet he supplied (a ripped top-down action-RPG hero sheet). It is for style and quality only: PROJECT_INSTRUCTIONS rule 1 still applies, so its character, palette and poses are not traced or copied.

**Size**

- Frames about 32 x 40, with the character's visible area about 18-22 x 25-30.
- He wants a smaller character than today's 16 x 32 "like the reference". Measured on the reference, a standing figure is 18-20 x 23-24 px: wider and shorter than our 12 x 27 adult, with a big head.
- Transparent RGBA, the same frame size and anchor in every frame, pixel-perfect (no antialiasing), nearest-neighbour scaling.

**Face**

- Eyes with their own pupils and a highlight, and dark contour pixels.
- Subtle brows and forehead.
- Skin in several tones, with ears and the jaw's contour drawn.
- Expressions readable at 1x, and features in the same place in every frame.

**Hair**

- Separate strands and locks, spiky or layered silhouettes, three or more shades.
- Deliberate clusters, with overlapping strands.
- The same volume in every frame.
- No flat, single-colour shapes.

**Shading and colour**

- Several shades per material, with one clear light direction.
- Clustered highlights and shadows.
- A controlled palette with complementary tones.
- Different treatment for skin, hair, cloth, accessories and shoes.

**Outlines**

- Clean 1 px dark outlines, thicker only where needed.
- Outlines separate overlapping parts.
- No stray pixels, noise, heavy dithering or gradients. Every pixel has a purpose.

**Anatomy and clothing**

- Consistent proportions.
- Arms, hands, legs and feet clearly separate.
- Cloth with folds, shadows and highlights.
- Accessories as their own pieces.

**Animation**

- Frame-by-frame, with weight, anticipation and follow-through.
- Anatomy, hair, clothes, palette and proportions kept in every frame.
- (The list of animations in the brief was cut off: to be supplied.)

**Above all**

- Craftsmanship over quantity.
- Not basic or simplified art, and not illustrations shrunk down.

## Where today's art falls short of it

- **181e outfits are generated, not drawn.** They are worked out from the body's frames by a script. Hats, glasses and jewellery are quick letter art. Both are below this bar.
- **Shading is shared.** Every part is drawn in grey tones and tinted per neighbour (`render/ramp.js`), so materials differ only by ramp, not by technique. The brief's per-material shading fits that model only if each part is drawn with its own clusters.
- **The adult is too narrow.** At 12 x 27 there is no room for the reference's wide head, ears and spiky hair.

## Open questions (for Nuno)

1. **Frame size.** A 32 x 40 frame is two tiles wide on our 16 px grid. Seats, doorways, click picking and collisions all assume one tile. Choose one:
   - keep a 16 px wide footprint and draw within about 20 x 26 in a 24 x 32 frame; or
   - accept wider people.
2. **What happens to 181f** (switching everyone to 16 x 32)? Shipping 16 x 32 and then replacing it moves every neighbour twice. The alternative is to pause 181f and start a new set (`person3`) behind the same flag.
3. **Modular or per-character?** The game composes about 30 neighbours from parts (15 hair styles, 8 outfits, 9 hats, faces, body types, poses), tinted per person. Hand-crafting each neighbour as a whole sprite gives the reference's quality but drops the creator and the mix-and-match. Hand-crafting each part keeps them, but every part must fit every frame by hand.
4. **Animations.** Which animations, and how many frames each? Walk, idle, sit and the 12 poses exist today. The brief's list was cut off.
5. **Who draws it.** Hand-crafted art at this bar is slow to write as pixel letters in code. Should a person draw the base body and one head in an editor, with Claude fitting the parts to it?

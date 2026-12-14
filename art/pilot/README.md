# Pilot: hand-placed farmer at 32 x 40

A quality test, not wired into the game. `farmer.png` is the sheet: 32 x 40 frames, feet at the bottom centre, figure about 20 x 28.
Rows: down, up, right, left (left is right mirrored). Columns: stand, step a, pass, step b, and a blink (down only).
`preview.png` is the sheet at 6x on grass, `walk.gif` the walk in all four directions.

Edit `farmer.png` in any pixel editor, or the letter grids in `tools/sprites/pilot_farmer.py` and run it.
Palette: 4 tones each for hair and skin, 4 for the shirt, 3 for trousers and boots, one warm outline colour; light from the top left.
Known rough edges for the artist: the left view mirrors the light, the side arms are simple, no tool or idle animations yet.

## The second size: 24 x 32 (roadmap 183a)

At 32 x 40 the figure towered over the world's doors and cottages, so the pilot is smaller: 24 x 32 frames, the figure 18 x 23, drawn by Nuno in full colour. Since 183b it is the game's source, `art/person3/body.png` (art/README.md); `preview24.png` here shows the four views at 8x.

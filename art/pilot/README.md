# Pilot: hand-placed farmer at 32 x 40

A quality test, not wired into the game. `farmer.png` is the sheet: 32 x 40 frames, feet at the bottom centre, figure about 20 x 28.
Rows: down, up, right, left (left is right mirrored). Columns: stand, step a, pass, step b, and a blink (down only).
`preview.png` is the sheet at 6x on grass, `walk.gif` the walk in all four directions.

Edit `farmer.png` in any pixel editor, or the letter grids in `tools/sprites/pilot_farmer.py` and run it.
Palette: 4 tones each for hair and skin, 4 for the shirt, 3 for trousers and boots, one warm outline colour; light from the top left.
Known rough edges for the artist: the left view mirrors the light, the side arms are simple, no tool or idle animations yet.

## The second size: 24 x 32 (roadmap 183a)

At 32 x 40 the figure towered over the world's doors and cottages, so the pilot is drawn again smaller: `farmer24.png`, 24 x 32 frames, the figure 16 x 22 (head 13 rows, body 9), feet at the bottom centre, the same rows, columns and palette. `preview24.png` at 6x, `walk24.gif`. Edit the letter grids in `tools/sprites/pilot_farmer24.py` and run it.
Eyes are 3 x 2 (a white, a highlight, the pupil over the iris); the hair keeps its locks in four tones; the kerchief, belt buckle and boots stay.

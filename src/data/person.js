// The person sheet the game draws: the 24 x 32 one (data/personSheet3.js, assets/sprites/person3.png, built by
// tools/sprites/person_full.py from art/person3/). 183f: the switch; the 16 x 20 and 16 x 32 sheets and their flags
// are retired. Everything that draws people imports PERSON from here, never the sheet file.
import { PERSON3 } from './personSheet3.js';

export const PERSON = PERSON3;

// Roadmap 316: two sheets to paint on (art/README.md, "The films and the great skeleton"), first drawn by render/showArt.js.
// films.png: a row a film in the order of FILMS (data/theatre.js), its shots left to right, each shot's frames side by
// side. w, h: one frame; ms: how long a frame and a shot stay on the screen.
export const FILM_SHEET = { sheet: 'films', w: 132, h: 25, shots: 3, frames: 2, ms: { frame: 450, shot: 4500 } };
// The column of the frame showing at a time in ms.
export const filmFrame = (t, F = FILM_SHEET) => (Math.floor(t / F.ms.shot) % F.shots) * F.frames + (Math.floor(t / F.ms.frame) % F.frames);
// bones.png: the museum's great skeleton on its plinth, whole. It stands on the bottom of its 4 x 2 tiles, in their middle.
export const BONES_SHEET = { sheet: 'bones', w: 80, h: 60 };

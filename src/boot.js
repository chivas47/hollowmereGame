// The page's entry: the title screen first, with its art, from a handful of light modules (ui/titleScreen.js),
// then the game itself (main.js, about 470 modules) loads behind it and brings the buttons to life.
// index.html's inline fallback says so, with a Reload, if the game never arrives.
import { showTitle } from './ui/titleScreen.js';

showTitle();   // a live reload that carries a farm closes it again at once (main.js)
import('./main.js').catch((e) => { console.error(e); window.__titleFail?.(); });

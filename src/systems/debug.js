// Shortcuts for testing. Each returns a message for the UI.
import { G, me } from '../core/game.js';
import { musicDebug, skipTrack } from './musicDirector.js';
import { changed } from '../core/events.js';
import { dateParts } from '../core/time.js';
import { SEASON_LENGTH } from '../data/seasons.js';
import { CROPS } from '../data/crops.js';
import { sleep } from './days.js';
import { ripenAll } from './farming.js';
import { SKILLS } from '../data/skills.js';
import { festivalOn } from '../data/festivals.js';
import { emit } from '../core/events.js';
import { toggleCheat } from './cheats.js';

// v318 (roadmap 110): the music director's tools. "Why this track" names the track, the layer and the reason, and turns
// on the console log of every pick (or set localStorage 'hollowmere-music-debug' to '1'); "next track" skips ahead.
const musicWhy = () => {
  G.musicDebug = true;
  const d = musicDebug();
  console.info('[music]', d);
  return d.track ? `Music: ${d.name} (${d.track}). ${d.reason}. Picks are now logged in the console.` : 'Music: nothing playing.';
};
export const DEBUG = {
  music: musicWhy,
  musicNext: () => { skipTrack(); return musicWhy(); },
  day: () => { sleep(false); return null; },
  season: () => {
    const d = dateParts(G.S.day);
    G.S.day += SEASON_LENGTH - d.d;   // jump to the last day of this season
    sleep(false);                     // sleeping then turns the season
    return null;
  },
  grow: () => { ripenAll(); changed(); return 'Every living crop is ready to harvest.'; },
  gold: () => { G.S.gold += 1000; changed(); return 'Added 1000g.'; },
  ore: () => { G.S.bag.stone += 60; G.S.bag.copper += 15; G.S.bag.iron += 10; G.S.bag.wood += 50; G.S.bag.hardwood += 10; changed(); return 'Added 60 stone, 15 copper, 10 iron, 50 wood and 10 hardwood.'; },
  seeds: () => { Object.keys(CROPS).forEach((k) => { G.S.seeds[k] += 5; }); changed(); return 'Added 5 seeds of every crop.'; },
  heal: () => { me().hp = me().maxHp; changed(); return 'Health restored.'; },
  build: () => {
    G.S.built.coop = true; G.S.built.barn = true; G.S.hay += 20;
    emit('game:loaded'); changed();
    return 'Coop and barn built. Added 20 hay.';
  },
  xp: () => { Object.keys(SKILLS).forEach((k) => emit('gather', { skill: k, xp: 100 })); return null; },
  festival: () => {
    let n = 1; while (!festivalOn(dateParts(G.S.day + n))) n++;
    G.S.day += n - 1;                 // the night before the next festival
    sleep(false);
    return null;
  },
  cheat: toggleCheat,   // v363: the same as typing the code word
  energy: () => { me().energy = me().maxEnergy; G.S.water = G.S.maxw; changed(); return 'Energy and water refilled.'; },
};

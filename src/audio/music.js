// Music playback. v318 (roadmap 110): systems/musicDirector.js decides which track plays and emits 'music:play' and
// 'music:sting'; this file plays them: the track's file (data/musicTracks.js, assets/audio/music/) looped, or, if it
// could not be had, the same tune from its generator recipe. Each track plays through its own fader: a new track fades
// in as the old one fades out (a crossfade over the director's fade), so two background tracks only overlap during a
// change. 464: while a track's file is still loading there is a short silence, never its generated tune under the old
// track or the file; whichever a track began with, it keeps. Stingers duck the background, play once, and let it back up. The level
// follows the track's volume, the weather and the night. Each finished loop is reported ('music:looped') so the
// director can move on to another track of the same kind.
import { G } from '../core/game.js';
import { emit, on } from '../core/events.js';
import { MUSIC_VOLUME } from '../data/music.js';
import { MUSIC, TRACKS, WEATHER_VOLUME, NIGHT_VOLUME } from '../data/musicTracks.js';
import { rng } from '../core/random.js';
import { audio, tone, noise, hz, stats } from './engine.js';
import { underSky, skyIn } from '../data/weather.js';
import { playFile, fileState, ready, warm } from './files.js';

const STEPS = 16, AHEAD = 0.3;
const cache = {};

// The generator: bars of melody (null = rest) and bass for a recipe { root, scale, bpm, lead, seed }, the same
// every time (seeded). Four bars loop; a stinger is one bar that comes home to the root.
export function song(gen, bars = 4) {
  const key = `${JSON.stringify(gen)}|${bars}`;
  if (cache[key]) return cache[key];
  const m = gen, R = rng(m.seed), notes = m.scale.length;
  let deg = 0;
  const lead = [];
  for (let i = 0; i < STEPS * bars; i++) {
    const lastBar = i >= STEPS * (bars - 1);
    if (i % 2 === 1 && R() < 0.5) { lead.push(null); continue; }
    if (R() < 0.18) { lead.push(null); continue; }
    deg = Math.max(-2, Math.min(notes + 2, deg + Math.round((R() - 0.5) * 3)));
    if (lastBar && i % STEPS >= 12) deg = i % STEPS === 12 ? 0 : deg;
    const oct = Math.floor(deg / notes), idx = ((deg % notes) + notes) % notes;
    lead.push(m.root + m.scale[idx] + 12 * oct);
  }
  // Bass on every beat: the root, and the fifth on the third beat of each bar.
  const bass = lead.map((_, i) => (i % 4 === 0 ? m.root - 24 + (Math.floor(i / 4) % 4 === 2 ? 7 : 0) : null));
  return (cache[key] = { lead, bass, m, stepDur: 60 / m.bpm / 4 });
}

// 264: a recipe's drums (`beat`), sixteen steps to the bar: K a low drum, S a dry one, h a tick, B a bell on the root;
// and its `drone`, the root and fifth held under each bar in that voice. A recipe with neither plays as it always has.
const BEATS = {
  gallop: 'K..KS..hK..KS.S.', sway: 'K..h..S.K..h....', march: 'K...S..hK...S.S.', toll: 'B.....h.K.....S.', drive: 'K.hKS.h.K.hKS.SS',
};
const DRUM = {
  K: (m, at, to) => { tone({ freq: 120, dur: 0.2, type: 'sine', vol: MUSIC_VOLUME * 3, slide: 42, at, bus: 'music', to }); noise({ dur: 0.04, vol: MUSIC_VOLUME * 0.8, freq: 300, at, bus: 'music', to }); },
  S: (m, at, to) => noise({ dur: 0.1, vol: MUSIC_VOLUME * 1.3, filter: 'bandpass', freq: 1500, sweep: 700, at, bus: 'music', to }),
  h: (m, at, to) => noise({ dur: 0.03, vol: MUSIC_VOLUME * 0.6, filter: 'highpass', freq: 5000, at, bus: 'music', to }),
  B: (m, at, to) => { DRUM.K(m, at, to); [12, 19, 24].forEach((n, i) => tone({ freq: hz(m.root + n), dur: 1.4, type: 'sine', vol: MUSIC_VOLUME * (0.7 - i * 0.18), at, bus: 'music', to })); },
};
function under(m, i, at, stepDur, to = null) {
  const s = i % STEPS;
  DRUM[BEATS[m.beat]?.[s]]?.(m, at, to);
  if (m.drone && s === 0) for (const n of [0, 7]) tone({ freq: hz(m.root - 12 + n + (Math.floor(i / STEPS) % 4 === 2 ? -2 : 0)), dur: stepDur * STEPS * 1.1, type: m.drone, vol: MUSIC_VOLUME * (m.drone === 'sine' ? 0.7 : 0.3), at, bus: 'music', to });
}

// One loop of a recipe, for tools/render_audio.mjs to record (at the day's level). Returns its length in seconds;
// the tool folds notes ringing past the end back over the start, so the file loops without a seam.
export function renderSong(gen, bars = 4) {
  const { lead, bass, m, stepDur } = song(gen, bars);
  lead.forEach((n, i) => { if (n !== null) tone({ freq: hz(n), dur: stepDur * 1.8, type: m.lead, vol: MUSIC_VOLUME, at: i * stepDur, bus: 'music' }); });
  bass.forEach((n, i) => { if (n !== null) tone({ freq: hz(n), dur: stepDur * 3.5, type: 'triangle', vol: MUSIC_VOLUME * 1.3, at: i * stepDur, bus: 'music' }); });
  for (let i = 0; i < lead.length; i++) under(m, i, i * stepDur, stepDur);
  return lead.length * stepDur;
}

// --- Voices --------------------------------------------------------------------------------------------------------
let voice = null;          // the background playing: { track, fader, kind: 'file' | 'gen', src, step, nextAt, loopAt }
let wanted = null, over = MUSIC.fade;   // the track the director asked for (kept until audio opens and its file is here), and its fade
let pace = 1;              // 264: how fast the background runs (a guardian's last stage)
let duck = 1;              // under a stinger

// How loud a track plays now (the file's own gain is applied by playFile; the generator's notes carry the mix level).
// 465: the weather and the night hush a place's music out of doors, unless the track is made for them; never the title's,
// a scene's, a fight's or a festival's, nor any underground or indoors.
const OUTDOOR = ['location', 'season', 'default'];
export function level(track, S = G.S, title = G.title) {
  let k = (track.volume ?? 1) * duck;
  if (title || !S || !underSky(S.map) || ![track.category].flat().some((c) => OUTDOOR.includes(c))) return k;
  if (!track.weather) k *= WEATHER_VOLUME[skyIn(S.map, S.weather)] ?? 1;
  if (S.time >= 20 * 60 && ![track.time].flat().includes('night')) k *= NIGHT_VOLUME;
  return k;
}

function startVoice(track, fade, loop = track.loop !== false) {
  const a = audio(); if (!a) return null;
  const fader = a.ctx.createGain(), t = a.ctx.currentTime;
  fader.gain.setValueAtTime(0.0001, t); fader.gain.linearRampToValueAtTime(level(track), t + Math.max(0.05, fade));
  fader.connect(a.music);
  const v = { track, fader, kind: 'gen', step: 0, nextAt: t + 0.05, loop, fadeUntil: t + Math.max(0.05, fade) };
  const f = playFile(track, { bus: 'music', to: fader, loop });
  if (f) {
    v.kind = 'file'; v.src = f.src; if (loop) v.src.playbackRate.value = pace;
    // v342: a track with an intro loops from loopStart to loopEnd; the intro plays once, before the first loop ends.
    const end = track.loopEnd > 0 ? Math.min(track.loopEnd, f.buffer.duration) : f.buffer.duration;
    if (loop) { v.loopAt = t + end / pace; v.each = end - (track.loopStart || 0); }   // 464: by the audio clock, which stops with the sound
    else v.endsIn = f.buffer.duration;
  }
  if (v.kind === 'gen' && !loop) { const s = song(track.gen, track.bars || 4); v.endsIn = s.lead.length * s.stepDur + 0.6; }
  return v;
}

function stopVoice(v, fade) {
  const a = audio(); if (!a || !v) return;
  const t = a.ctx.currentTime;
  v.fader.gain.cancelScheduledValues(t); v.fader.gain.setValueAtTime(Math.max(0.0001, v.fader.gain.value), t);
  v.fader.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.05, fade));
  v.stopped = true;
  setTimeout(() => { try { v.src?.stop(); } catch (e) { /* already stopped */ } v.fader.disconnect(); }, fade * 1000 + 300);
}

// The director's choice: crossfade to it (or fade out to silence for null).
function play({ track, fade = MUSIC.fade }) {
  if (wanted?.id !== track?.id) pace = 1;
  wanted = track; over = fade;
  settle();
}

// Brings what sounds in line with what is wanted. Run by every choice and every tick, so a choice made while audio was
// shut, asleep or still loading is caught up with.
function settle() {
  if (!audio()) return;
  if (voice && voice.track.id !== wanted?.id) { stopVoice(voice, over); voice = null; }   // never restart what is already playing
  if (!voice && wanted && fileState(wanted) !== 'loading') voice = startVoice(wanted, over);
}

// A stinger: the background ducks, the stinger plays once, the background comes back. 464: one at a time, and its generated version only if its file failed.
let stinger = null;
function sting({ track }) {
  if (!audio() || fileState(track) === 'loading') return;   // late, it would be out of place
  if (stinger) { clearTimeout(stinger.timer); stopVoice(stinger, 0.1); }
  duck = MUSIC.duck; refresh(MUSIC.fastFade);
  const s = stinger = startVoice(track, 0.05, false);
  s.fader.gain.cancelScheduledValues(0); s.fader.gain.setValueAtTime(track.volume ?? 1, audio().ctx.currentTime);
  if (s.kind === 'gen') schedule(s, s.endsIn, track.bars || 4);   // 464: all of it at once (it was silent)
  s.timer = setTimeout(() => { stopVoice(s, 0.3); stinger = null; duck = 1; refresh(MUSIC.fastFade); }, s.endsIn * 1000);
}

// The level after the night, the weather or a stinger changed it.
function refresh(secs = 1) {
  const a = audio(); if (!a || !voice || voice.stopped || a.ctx.currentTime < voice.fadeUntil) return;   // never over a fade in progress
  voice.fader.gain.setTargetAtTime(level(voice.track), a.ctx.currentTime, secs / 3);
}

// The generator, scheduled a little ahead on the audio clock, into the voice's fader. A stinger's bars play once.
function schedule(v, ahead = AHEAD, bars = 4) {
  const a = audio(), { lead, bass, m, stepDur } = song(v.track.gen, bars), till = a.ctx.currentTime + ahead;
  if (v.nextAt < a.ctx.currentTime) v.nextAt = a.ctx.currentTime + 0.02;
  while (v.nextAt < till && (v.loop || v.step < lead.length)) {
    const at = v.nextAt - a.ctx.currentTime, i = v.step % lead.length;
    if (lead[i] !== null) { tone({ freq: hz(lead[i]), dur: stepDur * 1.8, type: m.lead, vol: MUSIC_VOLUME, at, to: v.fader }); stats.notes++; }
    if (bass[i] !== null) tone({ freq: hz(bass[i]), dur: stepDur * 3.5, type: 'triangle', vol: MUSIC_VOLUME * 1.3, at, to: v.fader });
    under(m, i, at, stepDur, v.fader);
    v.nextAt += stepDur / (v.loop ? pace : 1); v.step++;
    if (v.loop && v.step % lead.length === 0) emit('music:looped', v.track.id);
  }
}

// 464: what must start on the moment: the stingers decoded (they are short), the music of these layers on the device.
const AT_ONCE = ['cutscene', 'combat', 'fishing'];
let warmed = false;
function getReady() {
  warmed = true;
  for (const t of TRACKS) { const c = [t.category].flat(); if (c.some((k) => k.startsWith('sting:'))) ready(t); else if (c.some((k) => AT_ONCE.includes(k))) warm(t); }
}

export function tick() {
  const a = audio(); if (!a) return;
  if (!warmed) getReady();
  settle();
  if (!voice) return;
  if (voice.kind === 'gen') schedule(voice);
  else {
    stats.notes++;   // a file is sounding (tests count it)
    if (a.ctx.currentTime >= voice.loopAt) { voice.loopAt += voice.each / pace; emit('music:looped', voice.track.id); }
  }
  refresh(2);
}

on('music:play', play);
on('music:pace', (k) => { pace = k; if (voice?.kind === 'file' && audio()) voice.src.playbackRate.setTargetAtTime(k, audio().ctx.currentTime, 0.4); });
on('music:sting', sting);
export function startMusic() { setInterval(tick, 100); }
export const nowPlaying = () => (voice && !voice.stopped ? { id: voice.track.id, kind: voice.kind } : null);

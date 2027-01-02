// The Sound page (v342, roadmap 119: a slider per volume group, audio/mixer.js), the footer toggles and M key, the
// Steps switch (v109), the Voices setting (134b: the neighbours' babble, full, soft or off), and unlocking audio on
// the first input.
import { unlock, sleep, settings, setSetting, setVolume, setVoices } from '../audio/engine.js';
import { VOICE_LEVELS } from '../data/babble.js';
import { startMusic } from '../audio/music.js';
import { $ } from './dom.js';

const sliders = () => document.querySelectorAll('input[data-vol]');

function label() {
  $('#sfxToggle').textContent = `Sound: ${settings.sfx ? 'on' : 'off'}`;
  $('#musicToggle').textContent = `Music: ${settings.music ? 'on' : 'off'}`;
  $('#sfxToggle').setAttribute('aria-pressed', String(settings.sfx));
  $('#musicToggle').setAttribute('aria-pressed', String(settings.music));
  for (const el of sliders()) {
    const v = Math.round(settings.volume[el.dataset.vol] * 100);
    el.value = v; el.nextElementSibling.textContent = `${v}%`;
  }
  $('#stepsToggle').textContent = `Steps: ${settings.steps ? 'on' : 'off'}`; $('#stepsToggle').setAttribute('aria-pressed', String(settings.steps));
  $('#voicesToggle').textContent = `Voices: ${settings.voices}`;
}
const LEVELS = Object.keys(VOICE_LEVELS);

export function toggleAll() {
  const on = !(settings.sfx || settings.music);
  setSetting('sfx', on); setSetting('music', on); label();
}

export function initSound() {
  for (const ev of ['keydown', 'pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(ev, unlock, { capture: true, passive: true });   // 464: whichever the browser counts as a press, and after every interruption
  document.addEventListener('visibilitychange', () => sleep(document.hidden));
  $('#sfxToggle').addEventListener('click', (e) => { setSetting('sfx', !settings.sfx); label(); e.currentTarget.blur(); });
  $('#musicToggle').addEventListener('click', (e) => { setSetting('music', !settings.music); label(); e.currentTarget.blur(); });
  $('#stepsToggle').addEventListener('click', (e) => { setSetting('steps', !settings.steps); label(); e.currentTarget.blur(); });
  $('#voicesToggle').addEventListener('click', (e) => { setVoices(LEVELS[(LEVELS.indexOf(settings.voices) + 1) % LEVELS.length]); label(); e.currentTarget.blur(); });
  for (const el of sliders()) el.addEventListener('input', () => { setVolume(el.dataset.vol, el.value / 100); label(); });
  label();
  startMusic();
}

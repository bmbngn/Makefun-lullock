// Sound for winding down: a warm pad that never startles, and one soft
// chime each time a star settles. Everything is synthesized with WebAudio;
// no audio files. Volume follows the dimming: the quieter the night gets,
// the quieter the sound gets. Nothing starts until the player touches
// Begin, so browsers never block it.
import { PIECE_COUNT } from './puzzle.js';

// Gentle pentatonic steps, one per settle, rising as the night settles.
const CHIME_NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];

export function createAudio() {
  return {
    ctx: null,
    padGain: null,
    master: null,
    muted: false,
    started: false,
  };
}

function ensureContext(audio) {
  if (audio.ctx) return true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = audio.muted ? 0 : 0.9;
    audio.master.connect(audio.ctx.destination);
    return true;
  } catch {
    return false;
  }
}

// Start the pad: two soft oscillators through a low-pass filter, slowly
// breathing in volume. Called once, from the Begin button.
export function startPad(audio) {
  if (audio.started) return;
  if (!ensureContext(audio)) return;
  const ctx = audio.ctx;
  audio.padGain = ctx.createGain();
  audio.padGain.gain.value = 0.0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 750;
  filter.Q.value = 0.4;
  audio.padGain.connect(filter);
  filter.connect(audio.master);
  // A major chord, low and warm: A2, C#3, E3, A3.
  const notes = [110.0, 138.59, 164.81, 220.0];
  for (const [i, freq] of notes.entries()) {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    osc.detune.value = (i % 2 === 0 ? 1 : -1) * 3;
    const g = ctx.createGain();
    g.gain.value = i === 0 ? 0.16 : 0.07;
    osc.connect(g);
    g.connect(audio.padGain);
    osc.start();
  }
  // Slow swell in, so the sound arrives like the room dimming.
  audio.padGain.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 4);
  audio.started = true;
}

// Set the pad's loudness from the dim level: 0 is bright and full,
// 1 is the darkest, quietest end of the night.
export function setDimLevel(audio, dim) {
  if (!audio.ctx || !audio.padGain) return;
  const level = 0.55 * (1 - dim * 0.62);
  audio.padGain.gain.setTargetAtTime(level, audio.ctx.currentTime, 1.5);
}

// One soft chime when a star settles. The note rises with each settle.
export function playChime(audio, settleIndex) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const freq = CHIME_NOTES[Math.min(settleIndex, PIECE_COUNT - 1)];
  const t = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0, t);
  gain.gain.linearRampToValueAtTime(0.22, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
  gain.connect(audio.master);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  osc.connect(gain);
  osc.start(t);
  osc.stop(t + 2.5);
  // A quiet fifth above it, for warmth.
  const gain2 = ctx.createGain();
  gain2.gain.setValueAtTime(0.0, t);
  gain2.gain.linearRampToValueAtTime(0.07, t + 0.03);
  gain2.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  gain2.connect(audio.master);
  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.value = freq * 1.5;
  osc2.connect(gain2);
  osc2.start(t);
  osc2.stop(t + 1.9);
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master && audio.ctx) {
    audio.master.gain.setTargetAtTime(muted ? 0 : 0.9, audio.ctx.currentTime, 0.3);
  }
}

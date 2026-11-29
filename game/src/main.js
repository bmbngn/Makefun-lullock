// Lullock: one slow night. Title, then the puzzle, then the breathing
// cue, then good night. The loop is gentle on purpose: dt is clamped,
// the ring eases, and nothing ever hurries the player.
// ?scene=title|play|dimmed|breath opens a fixed moment of the night,
// so screenshots show the real game at each stage.
import {
  createPuzzle, easeRing, nudgeRing, dragRing, checkSettles,
  advanceSettles, allSettled, PIECE_COUNT,
} from './puzzle.js';
import { createAudio, startPad, setDimLevel, playChime, setMuted } from './audio.js';
import { createBreath, advanceBreath, breathRadius, breathLabel } from './breath.js';
import { createStars, drawScene } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const dotsEl = document.getElementById('dots');
const hintEl = document.getElementById('hint');
const controlsEl = document.getElementById('controls');
const breathLabelEl = document.getElementById('breath-label');
const titleEl = document.getElementById('overlay-title');
const nightEl = document.getElementById('overlay-night');
const btnBegin = document.getElementById('btn-begin');
const btnAgain = document.getElementById('btn-again');
const btnSound = document.getElementById('btn-sound');
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene') || 'title';

const state = {
  phase: 'title', // title | play | breath | night
  puzzle: createPuzzle(),
  audio: createAudio(),
  breath: createBreath(),
  stars: createStars(),
  time: 0,
  dim: 0, // 0 bright .. 1 darkest
  w: 0,
  h: 0,
  dpr: 1,
  dragging: false,
  lastPointerAngle: 0,
  settlePause: 0, // quiet beat after the last settle, before breathing
  lastBreathLabel: '',
  lastDots: -1,
};

function resize() {
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.w = window.innerWidth;
  state.h = window.innerHeight;
  canvas.width = Math.floor(state.w * state.dpr);
  canvas.height = Math.floor(state.h * state.dpr);
  canvas.style.width = `${state.w}px`;
  canvas.style.height = `${state.h}px`;
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function ringCenter() {
  return { x: state.w / 2, y: state.h * 0.44 };
}

function pointerAngle(e) {
  const c = ringCenter();
  return Math.atan2(e.clientY - c.y, e.clientX - c.x);
}

canvas.addEventListener('pointerdown', (e) => {
  if (state.phase !== 'play') return;
  state.dragging = true;
  state.lastPointerAngle = pointerAngle(e);
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!state.dragging || state.phase !== 'play') return;
  const a = pointerAngle(e);
  let d = a - state.lastPointerAngle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  dragRing(state.puzzle, d);
  state.lastPointerAngle = a;
});
function endDrag() {
  state.dragging = false;
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

btnLeft.addEventListener('click', () => {
  if (state.phase === 'play') nudgeRing(state.puzzle, -1);
});
btnRight.addEventListener('click', () => {
  if (state.phase === 'play') nudgeRing(state.puzzle, 1);
});
window.addEventListener('keydown', (e) => {
  if (state.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    begin();
    return;
  }
  if (state.phase !== 'play') return;
  if (e.key === 'ArrowLeft') nudgeRing(state.puzzle, -1);
  if (e.key === 'ArrowRight') nudgeRing(state.puzzle, 1);
});

btnSound.addEventListener('click', () => {
  const muted = !state.audio.muted;
  setMuted(state.audio, muted);
  btnSound.textContent = muted ? 'sound off' : 'sound on';
  btnSound.setAttribute('aria-pressed', String(!muted));
});

function begin() {
  startPad(state.audio);
  state.phase = 'play';
  titleEl.classList.add('hidden');
  hintEl.classList.remove('hidden');
  controlsEl.classList.remove('hidden');
  dotsEl.classList.remove('hidden');
}
btnBegin.addEventListener('click', begin);

btnAgain.addEventListener('click', () => {
  state.puzzle = createPuzzle();
  state.breath = createBreath();
  state.dim = 0;
  state.settlePause = 0;
  nightEl.classList.add('hidden');
  breathLabelEl.classList.add('hidden');
  state.phase = 'play';
  hintEl.classList.remove('hidden');
  controlsEl.classList.remove('hidden');
  dotsEl.classList.remove('hidden');
  setDimLevel(state.audio, 0);
});

// Dots: one soft dot per star, filled as they settle. Progress, not score.
function renderDots() {
  const n = state.puzzle.settledCount;
  if (n === state.lastDots) return;
  state.lastDots = n;
  dotsEl.innerHTML = '';
  for (let i = 0; i < PIECE_COUNT; i++) {
    const dot = document.createElement('span');
    dot.className = 'dot' + (i < n ? ' filled' : '');
    dotsEl.appendChild(dot);
  }
}

// Fixed moments for screenshots: the app's own states, set directly.
function applyScene() {
  if (scene === 'play' || scene === 'dimmed') {
    const settleIds = scene === 'play' ? [0, 1, 2] : [0, 1, 2, 3, 4, 5, 6];
    for (const id of settleIds) {
      const piece = state.puzzle.pieces.find((p) => p.id === id);
      piece.settled = true;
      piece.settleAnim = 1;
      state.puzzle.settledCount += 1;
    }
    state.puzzle.targetAngle = 0.35;
    state.puzzle.angle = 0.35;
    state.phase = 'play';
    titleEl.classList.add('hidden');
    hintEl.classList.remove('hidden');
    controlsEl.classList.remove('hidden');
    dotsEl.classList.remove('hidden');
    state.time = 8; // fixed light, so the shot is stable
  } else if (scene === 'breath') {
    state.phase = 'breath';
    state.breath.elapsed = 2; // mid-breath-in
    titleEl.classList.add('hidden');
    breathLabelEl.classList.remove('hidden');
    state.time = 8;
  }
}
applyScene();

// Small debug handle for playtesting (harmless in play).
window.__lullock = state;

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min((now - lastNow) / 1000, 0.05);
  lastNow = now;
  if (!scene || scene === 'title') state.time += dt;

  if (state.phase === 'play') {
    easeRing(state.puzzle, dt);
    advanceSettles(state.puzzle, dt);
    const settled = checkSettles(state.puzzle);
    for (const piece of settled) {
      playChime(state.audio, state.puzzle.settledCount - 1);
    }
    // Dim and quiet a little with every settle.
    const targetDim = (state.puzzle.settledCount / PIECE_COUNT) * 0.55;
    state.dim += (targetDim - state.dim) * Math.min(1, dt * 1.2);
    setDimLevel(state.audio, state.dim);
    renderDots();
    if (allSettled(state.puzzle)) {
      state.settlePause += dt;
      if (state.settlePause > 1.5) {
        state.phase = 'breath';
        state.breath = createBreath();
        hintEl.classList.add('hidden');
        controlsEl.classList.add('hidden');
        dotsEl.classList.add('hidden');
        breathLabelEl.classList.remove('hidden');
      }
    }
  } else if (state.phase === 'breath') {
    // The night deepens a little more while breathing.
    state.dim += (0.8 - state.dim) * Math.min(1, dt * 0.5);
    setDimLevel(state.audio, state.dim);
    const label = breathLabel(state.breath);
    if (label !== state.lastBreathLabel) {
      state.lastBreathLabel = label;
      breathLabelEl.textContent = label;
    }
    if (advanceBreath(state.breath, dt)) {
      state.phase = 'night';
      state.dim = 0.85;
      breathLabelEl.classList.add('hidden');
      nightEl.classList.remove('hidden');
    }
  }

  const breathR = state.phase === 'breath' ? breathRadius(state.breath) : 1;
  drawScene(ctx, {
    w: state.w,
    h: state.h,
    time: state.time,
    dim: state.dim,
    puzzle: state.puzzle,
    stars: state.stars,
    phase: state.phase,
    breathRadius: breathR,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The closing breathing cue. After the last star settles, the puzzle
// fades and one soft circle breathes: in for four seconds, hold, out
// for four seconds, hold. Four slow breaths, then the night is over.
// No counting on screen, no rush: the circle is the only instruction.
export const BREATH_IN_SECONDS = 4;
export const BREATH_HOLD_SECONDS = 1.5;
export const BREATH_OUT_SECONDS = 4;
export const BREATH_COUNT = 4;

const CYCLE = BREATH_IN_SECONDS + BREATH_HOLD_SECONDS + BREATH_OUT_SECONDS + BREATH_HOLD_SECONDS;

export function createBreath() {
  return { elapsed: 0 };
}

// Advance the breathing clock. Returns true once all breaths are done.
export function advanceBreath(breath, dt) {
  breath.elapsed += dt;
  return breath.elapsed >= CYCLE * BREATH_COUNT;
}

// Which breath are we on (1-based), and where inside its cycle (0..1)?
export function breathState(breath) {
  const t = breath.elapsed % CYCLE;
  const breathNumber = Math.min(BREATH_COUNT, Math.floor(breath.elapsed / CYCLE) + 1);
  let phase;
  let phaseT;
  if (t < BREATH_IN_SECONDS) {
    phase = 'in';
    phaseT = t / BREATH_IN_SECONDS;
  } else if (t < BREATH_IN_SECONDS + BREATH_HOLD_SECONDS) {
    phase = 'hold-in';
    phaseT = 1;
  } else if (t < BREATH_IN_SECONDS + BREATH_HOLD_SECONDS + BREATH_OUT_SECONDS) {
    phase = 'out';
    phaseT = (t - BREATH_IN_SECONDS - BREATH_HOLD_SECONDS) / BREATH_OUT_SECONDS;
  } else {
    phase = 'hold-out';
    phaseT = 0;
  }
  return { breathNumber, phase, phaseT };
}

// The circle's radius as a fraction of its full size (0.55..1), easing
// gently in and out so the motion never jumps.
export function breathRadius(breath) {
  const { phase, phaseT } = breathState(breath);
  const ease = (x) => x * x * (3 - 2 * x); // smoothstep
  if (phase === 'in') return 0.55 + 0.45 * ease(phaseT);
  if (phase === 'hold-in') return 1;
  if (phase === 'out') return 1 - 0.45 * ease(phaseT);
  return 0.55;
}

export function breathLabel(breath) {
  const { phase } = breathState(breath);
  if (phase === 'in') return 'breathe in…';
  if (phase === 'hold-in') return 'hold…';
  if (phase === 'out') return 'breathe out…';
  return 'rest…';
}

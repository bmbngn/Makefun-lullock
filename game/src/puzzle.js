// The puzzle: one slow ring of eight star-pieces, turned by hand.
// Each piece has a colour and a shape; each socket around the ring wants
// exactly one of them. Turn the ring until a piece rests over its socket
// and it settles there softly, on its own. Nothing is timed, nothing
// fails, nothing is scored. Eight settles and the night is done.
import { shuffled, mulberry32 } from './random.js';

export const PIECE_COUNT = 8;
export const SLOT_ANGLE = (Math.PI * 2) / PIECE_COUNT;
// A piece settles when its centre is this close to its socket (radians).
export const SETTLE_TOLERANCE = 0.21;

// Soft pastel colours, one per piece. Low contrast on purpose.
export const PIECE_COLORS = [
  '#f6d8a8', // warm sand
  '#f2b8c6', // rose
  '#c9b8ec', // lavender
  '#a8d8ea', // pale blue
  '#b8e6c9', // mint
  '#f9e2ae', // honey
  '#e8b8d8', // lilac
  '#b8c8f2', // periwinkle
];

// Shape names, drawn by render.js. One per piece.
export const PIECE_SHAPES = [
  'circle',
  'diamond',
  'triangle',
  'square',
  'crescent',
  'star',
  'drop',
  'hexagon',
];

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function createPuzzle(seed = 20261129) {
  // Shuffle until no piece starts already sitting on its socket: the
  // night should begin with something to turn, not a free settle.
  let slots;
  let trySeed = seed;
  for (;;) {
    const rand = mulberry32(trySeed);
    slots = shuffled([0, 1, 2, 3, 4, 5, 6, 7], rand);
    const startsSettled = slots.some((pieceId, slot) => {
      const d = Math.abs(angleDiff(slot * SLOT_ANGLE, pieceId * SLOT_ANGLE));
      return d <= SETTLE_TOLERANCE + 0.05;
    });
    if (!startsSettled) break;
    trySeed += 1;
  }
  const pieces = slots.map((pieceId, slot) => ({
    id: pieceId,
    color: PIECE_COLORS[pieceId],
    shape: PIECE_SHAPES[pieceId],
    // The socket this piece belongs to, as an angle around the ring.
    homeAngle: pieceId * SLOT_ANGLE,
    slot,
    settled: false,
    // 0..1: how far the settle animation has run.
    settleAnim: 0,
  }));
  return {
    pieces,
    // The ring's current angle and the angle it is easing toward.
    angle: 0,
    targetAngle: 0,
    settledCount: 0,
  };
}

// Current angle of a piece around the ring, given the ring's angle.
export function pieceAngle(puzzle, piece) {
  return puzzle.angle + piece.slot * SLOT_ANGLE;
}

// Ease the ring toward its target. Slow on purpose: the ring never
// whips round. Returns nothing; mutates puzzle.angle.
export function easeRing(puzzle, dt) {
  const diff = angleDiff(puzzle.targetAngle, puzzle.angle);
  // Gentle exponential approach, capped so a big drag still turns slowly.
  const maxStep = 1.1 * dt; // radians per second, at most
  const step = Math.max(-maxStep, Math.min(maxStep, diff * 4 * dt));
  puzzle.angle += step;
  return Math.abs(diff) < 0.001;
}

// Nudge the ring one slot left or right (arrow keys, on-screen buttons).
export function nudgeRing(puzzle, dir) {
  puzzle.targetAngle += dir * SLOT_ANGLE;
}

// Drag the ring by a change in pointer angle around the centre.
export function dragRing(puzzle, deltaAngle) {
  puzzle.targetAngle += deltaAngle;
}

// Check every unsettled piece against its home socket. Pieces that are
// close enough settle: they lock in place and leave the ring.
// Returns the list of pieces that settled on this call.
export function checkSettles(puzzle) {
  const settled = [];
  for (const piece of puzzle.pieces) {
    if (piece.settled) continue;
    const d = Math.abs(angleDiff(pieceAngle(puzzle, piece), piece.homeAngle));
    if (d <= SETTLE_TOLERANCE) {
      piece.settled = true;
      piece.settleAnim = 0.0001; // starts the settle animation
      puzzle.settledCount += 1;
      settled.push(piece);
    }
  }
  return settled;
}

// Advance settle animations (0..1 over about 1.2 seconds).
export function advanceSettles(puzzle, dt) {
  for (const piece of puzzle.pieces) {
    if (piece.settled && piece.settleAnim < 1) {
      piece.settleAnim = Math.min(1, piece.settleAnim + dt / 1.2);
    }
  }
}

export function allSettled(puzzle) {
  return puzzle.settledCount >= PIECE_COUNT;
}

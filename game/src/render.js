// Everything the night looks like, drawn on one canvas: the sky, the
// moon in the middle, the slow ring of stars around it, and the
// breathing circle at the end. All shapes are drawn in code — no images.
// The palette stays low-contrast on purpose, and `dim` (0 bright to 1
// darkest) fades the whole scene as the puzzle settles.
import { mulberry32 } from './random.js';
import { PIECE_COUNT, SLOT_ANGLE, PIECE_COLORS, PIECE_SHAPES, pieceAngle } from './puzzle.js';

export function createStars(seed = 7, count = 140) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand(), // fraction of width
      y: rand(), // fraction of height
      r: 0.6 + rand() * 1.5,
      phase: rand() * Math.PI * 2,
      speed: 0.15 + rand() * 0.35,
      warm: rand() < 0.25,
    });
  }
  return stars;
}

function drawShape(ctx, shape, x, y, r, color) {
  ctx.beginPath();
  switch (shape) {
    case 'circle':
      ctx.arc(x, y, r, 0, Math.PI * 2);
      break;
    case 'diamond':
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
      break;
    case 'triangle':
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.95, y + r * 0.75);
      ctx.lineTo(x - r * 0.95, y + r * 0.75);
      ctx.closePath();
      break;
    case 'square':
      ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
      break;
    case 'crescent': {
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.moveTo(x + r * 0.45, y - r * 0.7);
      ctx.arc(x + r * 0.45, y - r * 0.1, r * 0.85, -Math.PI * 0.45, Math.PI * 0.55, true);
      ctx.closePath();
      break;
    }
    case 'star': {
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r : r * 0.45;
        const px = x + Math.cos(ang) * rad;
        const py = y + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'drop':
      ctx.moveTo(x, y - r);
      ctx.bezierCurveTo(x + r, y - r * 0.1, x + r * 0.7, y + r, x, y + r);
      ctx.bezierCurveTo(x - r * 0.7, y + r, x - r, y - r * 0.1, x, y - r);
      break;
    case 'hexagon':
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 3;
        const px = x + Math.cos(ang) * r;
        const py = y + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    default:
      ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawScene(ctx, s) {
  const { w, h, time, dim } = s;
  const cx = w / 2;
  const cy = h * 0.44;
  const R = Math.min(w, h) * 0.3;
  const pieceR = Math.min(w, h) * 0.042;

  // Sky: deep indigo, darker as the night dims.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  const top = dim < 0.5 ? '#1c2340' : '#12172e';
  sky.addColorStop(0, top);
  sky.addColorStop(1, '#0a0d1f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Stars: slow twinkle that calms as the night dims.
  const twinkle = 1 - dim * 0.7;
  for (const st of s.stars) {
    const a = (0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * st.speed + st.phase))) * twinkle;
    ctx.globalAlpha = Math.max(0.05, a);
    ctx.fillStyle = st.warm ? '#f6d8a8' : '#dfe8ff';
    ctx.beginPath();
    ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (s.phase === 'breath' || s.phase === 'night') {
    drawBreathScene(ctx, s, cx, cy);
    return;
  }

  // The moon in the middle, soft and low.
  const moonR = R * 0.34;
  const glow = ctx.createRadialGradient(cx, cy, moonR * 0.4, cx, cy, moonR * 2.6);
  glow.addColorStop(0, `rgba(246, 226, 178, ${0.28 - dim * 0.12})`);
  glow.addColorStop(1, 'rgba(246, 226, 178, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - moonR * 2.6, cy - moonR * 2.6, moonR * 5.2, moonR * 5.2);
  ctx.fillStyle = '#f6e2b2';
  ctx.globalAlpha = 0.92 - dim * 0.25;
  ctx.beginPath();
  ctx.arc(cx, cy, moonR, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Two quiet craters.
  ctx.fillStyle = 'rgba(214, 190, 140, 0.55)';
  ctx.beginPath();
  ctx.arc(cx - moonR * 0.3, cy - moonR * 0.15, moonR * 0.16, 0, Math.PI * 2);
  ctx.arc(cx + moonR * 0.25, cy + moonR * 0.3, moonR * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // The ring guide.
  ctx.strokeStyle = `rgba(190, 200, 235, ${0.28 - dim * 0.1})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  // Sockets: faint homes for each piece, drawn by colour and shape.
  for (let i = 0; i < PIECE_COUNT; i++) {
    const ang = i * SLOT_ANGLE - Math.PI / 2;
    const x = cx + Math.cos(ang) * R;
    const y = cy + Math.sin(ang) * R;
    const piece = s.puzzle.pieces.find((p) => p.id === i);
    const settled = piece && piece.settled;
    ctx.globalAlpha = settled ? 0.85 : 0.4 - dim * 0.12;
    ctx.strokeStyle = '#8f9cc4';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(x, y, pieceR * 1.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // The shape the socket is waiting for, drawn faintly inside it.
    ctx.globalAlpha = settled ? 0.9 : 0.28;
    drawShape(ctx, PIECE_SHAPES[i], x, y, pieceR * 0.55, PIECE_COLORS[i]);
    ctx.globalAlpha = 1;
  }

  // Pieces on the ring, glowing softly. Settled ones sit in their sockets.
  for (const piece of s.puzzle.pieces) {
    let x;
    let y;
    let scale = 1;
    if (piece.settled) {
      const ang = piece.homeAngle - Math.PI / 2;
      x = cx + Math.cos(ang) * R;
      y = cy + Math.sin(ang) * R;
      // Settle animation: a soft arrival, slightly larger, then resting.
      const a = piece.settleAnim;
      scale = 1 + 0.25 * (1 - a) * (1 - a);
    } else {
      const ang = pieceAngle(s.puzzle, piece) - Math.PI / 2;
      x = cx + Math.cos(ang) * R;
      y = cy + Math.sin(ang) * R;
    }
    const alpha = piece.settled ? 0.95 - dim * 0.2 : 0.95 - dim * 0.15;
    // Halo.
    const halo = ctx.createRadialGradient(x, y, pieceR * 0.2, x, y, pieceR * 2.1);
    halo.addColorStop(0, hexA(piece.color, 0.35 * alpha));
    halo.addColorStop(1, hexA(piece.color, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, pieceR * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    drawShape(ctx, piece.shape, x, y, pieceR * scale, piece.color);
    ctx.globalAlpha = 1;
  }

  // The dimming veil: a slow, even darkening over everything.
  if (dim > 0) {
    ctx.fillStyle = `rgba(4, 6, 18, ${dim * 0.45})`;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawBreathScene(ctx, s, cx, cy) {
  const { w, h, dim } = s;
  // Near-dark sky for the breathing cue.
  ctx.fillStyle = '#070a18';
  ctx.fillRect(0, 0, w, h);
  const R = Math.min(w, h) * 0.3;
  const radius = R * (0.55 + 0.45 * s.breathRadius);
  // Concentric soft rings, breathing with the circle.
  for (let i = 3; i >= 1; i--) {
    ctx.strokeStyle = `rgba(168, 216, 234, ${0.12 * i})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (1 + i * 0.16), 0, Math.PI * 2);
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius);
  glow.addColorStop(0, 'rgba(168, 216, 234, 0.5)');
  glow.addColorStop(1, 'rgba(168, 216, 234, 0.05)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a8d8ea';
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (dim > 0) {
    ctx.fillStyle = `rgba(4, 6, 18, ${dim * 0.2})`;
    ctx.fillRect(0, 0, w, h);
  }
}

// '#rrggbb' with an alpha, as an rgba() string.
function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

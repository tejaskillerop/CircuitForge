import React from 'react';
import type { SparkyMood } from '@/state/useSparkyLiveStore';

/**
 * Full face expression library derived directly from Reference Picture 1 & Picture 2:
 * glowing warm yellow minimalist vector line-art on a glossy black visor screen.
 */
export type SparkyFaceId =
  | 'happy'
  | 'big_smile'
  | 'wink'
  | 'sleepy'
  | 'bored'
  | 'doubtful'
  | 'sad'
  | 'angry'
  | 'surprised'
  | 'in_love'
  | 'tongue_out'
  | 'worried'
  | 'dizzy'
  | 'celebrate'
  | 'low_battery'
  | 'thinking'
  | 'talking'
  | 'fanning';

export const ALL_SPARKY_FACES: SparkyFaceId[] = [
  'happy',
  'big_smile',
  'wink',
  'sleepy',
  'bored',
  'doubtful',
  'sad',
  'angry',
  'surprised',
  'in_love',
  'tongue_out',
  'worried',
  'dizzy',
  'celebrate',
  'low_battery',
  'thinking',
  'talking',
  'fanning',
];

export const MOOD_TO_FACE: Record<SparkyMood, SparkyFaceId> = {
  idle: 'happy',
  sitting: 'happy',
  low_battery: 'low_battery',
  walking: 'happy',
  playing: 'big_smile',
  sad: 'sad',
  happy: 'happy',
  bored: 'bored',
  doubtful: 'doubtful',
  waving: 'wink',
  jumping: 'big_smile',
  thinking: 'thinking',
  talking: 'talking',
  curious: 'surprised',
  worried: 'worried',
  celebrating: 'celebrate',
  fanning: 'fanning',
  sleeping: 'sleepy',
};

export function resolveSparkyFace(mood: SparkyMood, faceOverride?: SparkyFaceId | null): SparkyFaceId {
  return faceOverride ?? MOOD_TO_FACE[mood] ?? 'happy';
}

const YELLOW = '#fde047';
const YELLOW_CORE = '#fef08a';
const AMBER_TEAR = '#fb923c';
const RED_WARN = '#f87171';

export interface SparkyFaceRenderOptions {
  faceId: SparkyFaceId;
  blinkFactor?: number; // 0 = wide open, 1 = fully closed horizontal line
  mouthOpen?: number; // 0..1 when talking
  lookX?: number; // -1..1
  lookY?: number; // -1..1
}

/**
 * Draws Sparky's glowing yellow screen artwork onto a 2D canvas (used for 3D Three.js CanvasTexture).
 */
export function drawSparkyScreenCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: SparkyFaceRenderOptions
): void {
  const { faceId, blinkFactor = 0, mouthOpen = 0.35, lookX = 0, lookY = 0 } = opts;

  ctx.clearRect(0, 0, w, h);

  // Deep glossy piano-black OLED background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#090b10');
  bg.addColorStop(0.5, '#050609');
  bg.addColorStop(1, '#020305');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle top-left glass reflection sheen
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(w * 0.3, h * 0.14, w * 0.48, h * 0.12, -0.14, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.fill();
  ctx.restore();

  const cx = w * 0.5 + lookX * w * 0.045;
  const cy = h * 0.5 + lookY * h * 0.035;
  const eyeDx = w * 0.21;
  const eyeY = cy - h * 0.055;
  const mouthY = cy + h * 0.145;
  const blinkScaleY = Math.max(0.06, 1 - Math.min(1, Math.max(0, blinkFactor)));

  ctx.save();
  ctx.strokeStyle = YELLOW;
  ctx.fillStyle = YELLOW;
  ctx.lineWidth = w * 0.026;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(253, 224, 71, 0.78)';
  ctx.shadowBlur = w * 0.042;

  const drawClosedEye = (ex: number, ey: number, width = w * 0.115) => {
    ctx.beginPath();
    ctx.moveTo(ex - width * 0.5, ey);
    ctx.lineTo(ex + width * 0.5, ey);
    ctx.stroke();
  };

  const drawRoundEye = (ex: number, ey: number, rx = w * 0.062, ry = h * 0.088) => {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(1, blinkScaleY);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawDSmile = (mx: number, my: number, rw = w * 0.072, rh = h * 0.068) => {
    ctx.beginPath();
    ctx.moveTo(mx - rw, my - rh * 0.2);
    ctx.quadraticCurveTo(mx, my + rh * 1.15, mx + rw, my - rh * 0.2);
    ctx.closePath();
    ctx.fill();
  };

  const drawWSmile = (mx: number, my: number, span = w * 0.11) => {
    ctx.beginPath();
    ctx.moveTo(mx - span * 0.5, my - h * 0.015);
    ctx.quadraticCurveTo(mx - span * 0.25, my + h * 0.055, mx, my);
    ctx.quadraticCurveTo(mx + span * 0.25, my + h * 0.055, mx + span * 0.5, my - h * 0.015);
    ctx.stroke();
  };

  if (blinkFactor > 0.86 && faceId !== 'low_battery' && faceId !== 'sleepy') {
    drawClosedEye(cx - eyeDx, eyeY);
    drawClosedEye(cx + eyeDx, eyeY);
    drawDSmile(cx, mouthY, w * 0.052, h * 0.036);
    ctx.restore();
    return;
  }

  switch (faceId) {
    case 'low_battery': {
      // Picture 1 exact segmented low-battery outline icon
      const bw = w * 0.34;
      const bh = h * 0.21;
      const bx = w * 0.5 - bw * 0.5 - w * 0.01;
      const by = h * 0.5 - bh * 0.5;
      ctx.lineWidth = w * 0.022;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, w * 0.024);
      ctx.stroke();
      // Positive battery nub
      ctx.fillRect(bx + bw + w * 0.012, h * 0.5 - bh * 0.24, w * 0.026, bh * 0.48);
      // 4 internal vertical cells (first 1–2 lit amber/yellow + outline cells matching Pic 1!)
      const cellPad = w * 0.024;
      const cellW = (bw - cellPad * 5) / 4;
      for (let i = 0; i < 4; i++) {
        const rx = bx + cellPad + i * (cellW + cellPad);
        const ry = by + cellPad;
        const rh = bh - cellPad * 2;
        if (i === 0) {
          ctx.fillStyle = RED_WARN;
          ctx.fillRect(rx, ry, cellW, rh);
        } else {
          ctx.strokeStyle = YELLOW;
          ctx.lineWidth = w * 0.015;
          ctx.strokeRect(rx, ry, cellW, rh);
        }
      }
      break;
    }

    case 'big_smile': {
      drawRoundEye(cx - eyeDx, eyeY, w * 0.068, h * 0.095);
      drawRoundEye(cx + eyeDx, eyeY, w * 0.068, h * 0.095);
      drawDSmile(cx, mouthY - h * 0.01, w * 0.095, h * 0.095);
      break;
    }

    case 'wink': {
      drawRoundEye(cx - eyeDx, eyeY);
      // Right eye curved happy wink arc (^ shape from Pic 2)
      ctx.save();
      ctx.translate(cx + eyeDx, eyeY);
      ctx.scale(1, blinkScaleY);
      ctx.beginPath();
      ctx.arc(0, h * 0.03, w * 0.065, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
      drawWSmile(cx, mouthY);
      break;
    }

    case 'sleepy': {
      // Picture 2 row 1 col 1: `— w —` flat closed eyes + gentle w mouth
      drawClosedEye(cx - eyeDx, eyeY, w * 0.13);
      drawClosedEye(cx + eyeDx, eyeY, w * 0.13);
      drawWSmile(cx, mouthY, w * 0.12);
      // Tiny Zzz at top right
      ctx.font = `700 ${Math.round(w * 0.075)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = YELLOW_CORE;
      ctx.fillText('z', w * 0.78, h * 0.25);
      break;
    }

    case 'bored': {
      // Picture 1 "boring": half-moon flat-top heavy eyelids + flat short mouth
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.save();
        ctx.translate(ex, eyeY);
        ctx.scale(1, blinkScaleY);
        ctx.beginPath();
        ctx.arc(0, -h * 0.01, w * 0.066, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.045, mouthY + h * 0.01);
      ctx.lineTo(cx + w * 0.045, mouthY + h * 0.01);
      ctx.stroke();
      break;
    }

    case 'doubtful': {
      // Picture 1 "doubt": thick rounded horizontal rectangle slit eyes + short flat mouth
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.save();
        ctx.translate(ex, eyeY);
        ctx.scale(1, blinkScaleY);
        ctx.beginPath();
        ctx.roundRect(-w * 0.072, -h * 0.036, w * 0.144, h * 0.072, h * 0.025);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.048, mouthY);
      ctx.quadraticCurveTo(cx, mouthY + h * 0.02, cx + w * 0.048, mouthY);
      ctx.stroke();
      break;
    }

    case 'thinking': {
      // Doubtful eyes + glowing yellow `?` bubble right on visor edge
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx - w * 0.04;
        ctx.save();
        ctx.translate(ex, eyeY);
        ctx.scale(1, blinkScaleY);
        ctx.beginPath();
        ctx.roundRect(-w * 0.062, -h * 0.034, w * 0.124, h * 0.068, h * 0.022);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.08, mouthY);
      ctx.lineTo(cx, mouthY);
      ctx.stroke();
      ctx.font = `800 ${Math.round(w * 0.15)}px "JetBrains Mono", sans-serif`;
      ctx.fillStyle = YELLOW_CORE;
      ctx.fillText('?', w * 0.78, h * 0.34);
      break;
    }

    case 'sad': {
      // Picture 1 "Sad": sloped inner eyes + flat frown + Picture 2 glowing teardrops!
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.save();
        ctx.translate(ex, eyeY);
        ctx.rotate(side * -0.25);
        ctx.scale(1, blinkScaleY);
        ctx.beginPath();
        ctx.arc(0, -h * 0.015, w * 0.065, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Teardrop outline (Picture 2 amber/yellow drop)
        ctx.save();
        ctx.strokeStyle = AMBER_TEAR;
        ctx.lineWidth = w * 0.018;
        ctx.beginPath();
        ctx.moveTo(ex, eyeY + h * 0.11);
        ctx.quadraticCurveTo(ex + w * 0.032, eyeY + h * 0.18, ex, eyeY + h * 0.21);
        ctx.quadraticCurveTo(ex - w * 0.032, eyeY + h * 0.18, ex, eyeY + h * 0.11);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.045, mouthY + h * 0.03);
      ctx.quadraticCurveTo(cx, mouthY - h * 0.02, cx + w * 0.045, mouthY + h * 0.03);
      ctx.stroke();
      break;
    }

    case 'angry': {
      // Picture 2 furrowed brows + sharp slanted eyes + inverted U frown
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.beginPath();
        ctx.moveTo(ex - side * w * 0.07, eyeY - h * 0.09);
        ctx.lineTo(ex + side * w * 0.06, eyeY - h * 0.03);
        ctx.stroke();
        drawRoundEye(ex, eyeY + h * 0.02, w * 0.042, h * 0.056);
      }
      ctx.beginPath();
      ctx.arc(cx, mouthY + h * 0.045, w * 0.052, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      break;
    }

    case 'surprised': {
      // Picture 2 row 4: wide hollow circle `O w O`
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.save();
        ctx.translate(ex, eyeY);
        ctx.scale(1, blinkScaleY);
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.072, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      drawWSmile(cx, mouthY, w * 0.1);
      break;
    }

    case 'in_love': {
      // Glowing yellow hearts + happy smile
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.save();
        ctx.translate(ex, eyeY);
        ctx.scale(1, blinkScaleY);
        const s = w * 0.055;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.85);
        ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.8, -s * 1.15, 0, -s * 0.4);
        ctx.bezierCurveTo(s * 0.8, -s * 1.15, s * 1.4, -s * 0.1, 0, s * 0.85);
        ctx.fill();
        ctx.restore();
      }
      drawWSmile(cx, mouthY, w * 0.115);
      break;
    }

    case 'tongue_out': {
      // Picture 2 row 2 col 2: happy curve eyes + playful sticking-out tongue
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.save();
        ctx.translate(ex, eyeY);
        ctx.scale(1, blinkScaleY);
        ctx.beginPath();
        ctx.arc(0, h * 0.02, w * 0.065, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.075, mouthY - h * 0.02);
      ctx.lineTo(cx + w * 0.075, mouthY - h * 0.02);
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.036, mouthY - h * 0.015, w * 0.072, h * 0.11, [0, 0, w * 0.036, w * 0.036]);
      ctx.stroke();
      break;
    }

    case 'worried': {
      // Worried slanted brows + Picture 2 wavy anxious mouth
      ctx.strokeStyle = YELLOW;
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.save();
        ctx.translate(ex, eyeY + h * 0.01);
        ctx.rotate(side * -0.2);
        ctx.scale(1, blinkScaleY);
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.056, h * 0.078, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(ex - w * 0.06, eyeY - h * 0.08 + side * h * 0.03);
        ctx.lineTo(ex + w * 0.06, eyeY - h * 0.08 - side * h * 0.03);
        ctx.stroke();
      }
      // Wavy mouth
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.08, mouthY + h * 0.01);
      ctx.quadraticCurveTo(cx - w * 0.04, mouthY - h * 0.035, cx, mouthY + h * 0.01);
      ctx.quadraticCurveTo(cx + w * 0.04, mouthY + h * 0.05, cx + w * 0.08, mouthY + h * 0.01);
      ctx.stroke();
      break;
    }

    case 'dizzy': {
      // Picture 2 row 6 col 2: `@ m @` spiral eyes + zigzag mouth
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 3.8; a += 0.35) {
          const r = (a / (Math.PI * 3.8)) * w * 0.075;
          const px = ex + Math.cos(a) * r;
          const py = eyeY + Math.sin(a) * r;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.075, mouthY + h * 0.02);
      ctx.lineTo(cx - w * 0.035, mouthY - h * 0.02);
      ctx.lineTo(cx, mouthY + h * 0.02);
      ctx.lineTo(cx + w * 0.035, mouthY - h * 0.02);
      ctx.lineTo(cx + w * 0.075, mouthY + h * 0.02);
      ctx.stroke();
      break;
    }

    case 'celebrate': {
      // Picture 2 bottom-right: glowing round eyes + glowing yellow CROWN!
      drawRoundEye(cx - eyeDx, eyeY, w * 0.06, h * 0.082);
      drawRoundEye(cx + eyeDx, eyeY, w * 0.06, h * 0.082);
      const cw = w * 0.19;
      const ch = h * 0.15;
      const mx = cx - cw * 0.5;
      const my = mouthY - ch * 0.25;
      ctx.beginPath();
      ctx.moveTo(mx, my + ch);
      ctx.lineTo(mx, my + ch * 0.1);
      ctx.lineTo(mx + cw * 0.25, my + ch * 0.45);
      ctx.lineTo(mx + cw * 0.5, my);
      ctx.lineTo(mx + cw * 0.75, my + ch * 0.45);
      ctx.lineTo(mx + cw, my + ch * 0.1);
      ctx.lineTo(mx + cw, my + ch);
      ctx.closePath();
      ctx.stroke();
      break;
    }

    case 'talking': {
      // Bright yellow eyes + smoothly animating open oval mouth synced with speech
      drawRoundEye(cx - eyeDx, eyeY);
      drawRoundEye(cx + eyeDx, eyeY);
      const openRh = h * (0.022 + Math.max(0, Math.min(1, mouthOpen)) * 0.085);
      ctx.beginPath();
      ctx.ellipse(cx, mouthY + h * 0.005, w * 0.072, openRh, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'fanning': {
      // Picture 2 `> x <` squinted eyes + little 'o' breath mouth
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeDx;
        ctx.beginPath();
        ctx.moveTo(ex - side * w * 0.05, eyeY - h * 0.045);
        ctx.lineTo(ex + side * w * 0.04, eyeY);
        ctx.lineTo(ex - side * w * 0.05, eyeY + h * 0.045);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(cx, mouthY + h * 0.01, w * 0.036, h * 0.048, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'happy':
    default: {
      // Picture 1 exact warm rounded yellow eyes + cute filled half-circle smile
      drawRoundEye(cx - eyeDx, eyeY);
      drawRoundEye(cx + eyeDx, eyeY);
      drawDSmile(cx, mouthY, w * 0.068, h * 0.065);
      break;
    }
  }
  ctx.restore();
}

/**
 * Matching SVG glowing yellow line-art faces inside `<svg viewBox="0 0 120 80">` for 2D Lite mascot & tests.
 */
export const SparkyFaceSvg: React.FC<SparkyFaceRenderOptions> = ({
  faceId,
  mouthOpen = 0.4,
  lookX = 0,
  lookY = 0,
}) => {
  const ox = lookX * 3.5;
  const oy = lookY * 2.5;
  const lx = 37 + ox;
  const rx = 83 + ox;
  const ey = 35 + oy;
  const my = 53 + oy;

  return (
    <g
      data-sparky-face={faceId}
      stroke={YELLOW}
      fill="none"
      strokeWidth={3.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {faceId === 'low_battery' && (
        <g>
          <rect x="38" y="29" width="40" height="22" rx="3" stroke={YELLOW} strokeWidth="2.8" />
          <rect x="79" y="35" width="4" height="10" rx="1" fill={YELLOW} stroke="none" />
          <rect x="42" y="33" width="6" height="14" fill={RED_WARN} stroke="none" />
          <rect x="51" y="33" width="6" height="14" stroke={YELLOW} strokeWidth="1.6" />
          <rect x="60" y="33" width="6" height="14" stroke={YELLOW} strokeWidth="1.6" />
          <rect x="69" y="33" width="6" height="14" stroke={YELLOW} strokeWidth="1.6" />
        </g>
      )}
      {faceId === 'sleepy' && (
        <g>
          <line x1={lx - 8} y1={ey} x2={lx + 8} y2={ey} />
          <line x1={rx - 8} y1={ey} x2={rx + 8} y2={ey} />
          <path d={`M ${52 + ox} ${my - 1} Q ${56 + ox} ${my + 5} ${60 + ox} ${my} Q ${64 + ox} ${my + 5} ${68 + ox} ${my - 1}`} />
        </g>
      )}
      {faceId === 'bored' && (
        <g>
          <path d={`M ${lx - 8} ${ey - 1} A 8 8 0 0 0 ${lx + 8} ${ey - 1} Z`} fill={YELLOW} stroke="none" />
          <path d={`M ${rx - 8} ${ey - 1} A 8 8 0 0 0 ${rx + 8} ${ey - 1} Z`} fill={YELLOW} stroke="none" />
          <line x1={54 + ox} y1={my} x2={66 + ox} y2={my} />
        </g>
      )}
      {(faceId === 'doubtful' || faceId === 'thinking') && (
        <g>
          <rect x={lx - 8} y={ey - 3.5} width="16" height="7" rx="3" fill={YELLOW} stroke="none" />
          <rect x={rx - 8} y={ey - 3.5} width="16" height="7" rx="3" fill={YELLOW} stroke="none" />
          <line x1={54 + ox} y1={my} x2={66 + ox} y2={my} />
          {faceId === 'thinking' && (
            <text x="96" y="27" fill={YELLOW_CORE} stroke="none" fontSize="14" fontWeight="800" fontFamily="monospace">
              ?
            </text>
          )}
        </g>
      )}
      {faceId === 'sad' && (
        <g>
          <path d={`M ${lx - 7} ${ey - 2} L ${lx + 7} ${ey + 2} A 7 6 0 0 1 ${lx - 7} ${ey - 2} Z`} fill={YELLOW} stroke="none" />
          <path d={`M ${rx + 7} ${ey - 2} L ${rx - 7} ${ey + 2} A 7 6 0 0 0 ${rx + 7} ${ey - 2} Z`} fill={YELLOW} stroke="none" />
          <path d={`M ${lx} ${ey + 9} Q ${lx + 4} ${ey + 16} ${lx} ${ey + 19} Q ${lx - 4} ${ey + 16} ${lx} ${ey + 9} Z`} stroke={AMBER_TEAR} strokeWidth="2" />
          <path d={`M ${rx} ${ey + 9} Q ${rx + 4} ${ey + 16} ${rx} ${ey + 19} Q ${rx - 4} ${ey + 16} ${rx} ${ey + 9} Z`} stroke={AMBER_TEAR} strokeWidth="2" />
          <path d={`M ${54 + ox} ${my + 3} Q ${60 + ox} ${my - 3} ${66 + ox} ${my + 3}`} />
        </g>
      )}
      {faceId === 'celebrate' && (
        <g>
          <circle cx={lx} cy={ey} r="6.8" fill={YELLOW} stroke="none" />
          <circle cx={rx} cy={ey} r="6.8" fill={YELLOW} stroke="none" />
          <path d={`M ${49 + ox} ${my + 6} L ${49 + ox} ${my - 5} L ${55 + ox} ${my} L ${60 + ox} ${my - 7} L ${65 + ox} ${my} L ${71 + ox} ${my - 5} L ${71 + ox} ${my + 6} Z`} />
        </g>
      )}
      {faceId === 'worried' && (
        <g>
          <ellipse cx={lx} cy={ey + 1} rx="6" ry="7" fill={YELLOW} stroke="none" />
          <ellipse cx={rx} cy={ey + 1} rx="6" ry="7" fill={YELLOW} stroke="none" />
          <line x1={lx - 6} y1={ey - 7} x2={lx + 6} y2={ey - 10} strokeWidth="2.4" />
          <line x1={rx - 6} y1={ey - 10} x2={rx + 6} y2={ey - 7} strokeWidth="2.4" />
          <path d={`M ${50 + ox} ${my} Q ${55 + ox} ${my - 4} ${60 + ox} ${my} Q ${65 + ox} ${my + 4} ${70 + ox} ${my}`} />
        </g>
      )}
      {faceId === 'dizzy' && (
        <g>
          <path d={`M ${lx - 5} ${ey - 4} a 4 4 0 1 1 8 0 a 6 6 0 1 1 -10 2`} />
          <path d={`M ${rx + 5} ${ey - 4} a 4 4 0 1 0 -8 0 a 6 6 0 1 0 10 2`} />
          <path d={`M ${51 + ox} ${my} Q ${55 + ox} ${my - 4} ${60 + ox} ${my} Q ${65 + ox} ${my + 4} ${69 + ox} ${my}`} />
        </g>
      )}
      {faceId === 'fanning' && (
        <g>
          <path d={`M ${lx - 5} ${ey - 4} L ${lx + 4} ${ey} L ${lx - 5} ${ey + 4}`} />
          <path d={`M ${rx + 5} ${ey - 4} L ${rx - 4} ${ey} L ${rx + 5} ${ey + 4}`} />
          <ellipse cx={60 + ox} cy={my} rx="4.5" ry="5.5" />
        </g>
      )}
      {faceId === 'angry' && (
        <g>
          <path d={`M ${lx - 8} ${ey - 5} L ${lx + 5} ${ey} L ${lx - 8} ${ey + 4}`} />
          <path d={`M ${rx + 8} ${ey - 5} L ${rx - 5} ${ey} L ${rx + 8} ${ey + 4}`} />
          <path d={`M ${53 + ox} ${my + 3} L ${60 + ox} ${my - 2} L ${67 + ox} ${my + 3}`} />
        </g>
      )}
      {faceId === 'surprised' && (
        <g>
          <circle cx={lx} cy={ey} r="7.5" />
          <circle cx={rx} cy={ey} r="7.5" />
          <path d={`M ${52 + ox} ${my - 1} Q ${56 + ox} ${my + 5} ${60 + ox} ${my} Q ${64 + ox} ${my + 5} ${68 + ox} ${my - 1}`} />
        </g>
      )}
      {faceId === 'in_love' && (
        <g fill={YELLOW} stroke="none">
          <path d={`M ${lx} ${ey + 7} C ${lx - 11} ${ey - 1} ${lx - 6} ${ey - 10} ${lx} ${ey - 3} C ${lx + 6} ${ey - 10} ${lx + 11} ${ey - 1} ${lx} ${ey + 7} Z`} />
          <path d={`M ${rx} ${ey + 7} C ${rx - 11} ${ey - 1} ${rx - 6} ${ey - 10} ${rx} ${ey - 3} C ${rx + 6} ${ey - 10} ${rx + 11} ${ey - 1} ${rx} ${ey + 7} Z`} />
          <path d={`M ${51 + ox} ${my - 2} Q ${60 + ox} ${my + 9} ${69 + ox} ${my - 2} Z`} />
        </g>
      )}
      {faceId === 'tongue_out' && (
        <g>
          <path d={`M ${lx - 7} ${ey + 2} A 7 7 0 0 1 ${lx + 7} ${ey + 2} Z`} fill={YELLOW} stroke="none" />
          <path d={`M ${rx - 7} ${ey + 2} A 7 7 0 0 1 ${rx + 7} ${ey + 2} Z`} fill={YELLOW} stroke="none" />
          <line x1={52 + ox} y1={my - 2} x2={68 + ox} y2={my - 2} />
          <path d={`M ${55.5 + ox} ${my - 2} L ${55.5 + ox} ${my + 5} A 4.5 4.5 0 0 0 ${64.5 + ox} ${my + 5} L ${64.5 + ox} ${my - 2}`} />
        </g>
      )}
      {(faceId === 'happy' || faceId === 'big_smile' || faceId === 'wink' || faceId === 'talking') && (
        <g>
          <ellipse cx={lx} cy={ey} rx="7.2" ry="7.8" fill={YELLOW} stroke="none" />
          {faceId === 'wink' ? (
            <path d={`M ${rx - 7} ${ey + 2} A 8 7 0 0 1 ${rx + 7} ${ey + 2}`} />
          ) : (
            <ellipse cx={rx} cy={ey} rx="7.2" ry="7.8" fill={YELLOW} stroke="none" />
          )}
          {faceId === 'talking' ? (
            <ellipse cx={60 + ox} cy={my + 1} rx="8" ry={2 + mouthOpen * 6} fill={YELLOW} stroke="none" />
          ) : (
            <path
              d={`M ${51 + ox} ${my - 2} Q ${60 + ox} ${my + (faceId === 'big_smile' ? 11 : 7)} ${69 + ox} ${my - 2} Z`}
              fill={YELLOW}
              stroke="none"
            />
          )}
        </g>
      )}
    </g>
  );
};

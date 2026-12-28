import React from 'react';
import type { SparkyMood } from '@/state/useSparkyLiveStore';
import {
  SparkyFaceSvg,
  resolveSparkyFace,
  type SparkyFaceId,
} from '@/components/sparky/sparkyFaces';

interface Sparky2DLiteProps {
  mood: SparkyMood;
  faceOverride?: SparkyFaceId | null;
  sizePx: number;
  reducedMotion?: boolean;
  lookX?: number;
  lookY?: number;
}

/**
 * Lightweight 2D SVG Sparky matching Reference Picture 1 & Picture 2:
 * matte charcoal-gray squircle helmet, lighter gray screen rim, glossy black visor screen,
 * glowing warm yellow line-art expression, headphone ear-cups, two tiny top antenna nubs,
 * and a chunky matte dark body with stubby arms and legs.
 */
export const Sparky2DLite: React.FC<Sparky2DLiteProps> = React.memo(({
  mood,
  faceOverride = null,
  sizePx,
  reducedMotion = false,
  lookX = 0,
  lookY = 0,
}) => {
  const faceId = resolveSparkyFace(mood, faceOverride);

  const headTransform =
    mood === 'sad'
      ? 'translate(0, 5) rotate(-7 80 62)'
      : mood === 'doubtful' || mood === 'curious'
        ? 'rotate(7 80 62)'
        : mood === 'playing' || mood === 'celebrating'
          ? 'translate(0, -3) rotate(-6 80 62)'
          : mood === 'thinking'
            ? 'rotate(-5 80 62)'
            : mood === 'sleeping'
              ? 'translate(0, 4) rotate(5 80 62)'
              : '';

  const isSeated = mood === 'sitting' || mood === 'idle' || mood === 'low_battery';
  const leftArmRot =
    mood === 'waving'
      ? 'rotate(115 47 116)'
      : mood === 'playing' || mood === 'celebrating' || mood === 'jumping'
        ? 'rotate(58 47 116)'
        : mood === 'fanning'
          ? 'rotate(95 47 116)'
          : mood === 'walking'
            ? 'rotate(-26 47 116)'
            : mood === 'sad'
              ? 'rotate(-14 47 116)'
              : isSeated
                ? 'rotate(-22 47 116)'
                : 'rotate(12 47 116)';

  const rightArmRot =
    mood === 'celebrating' || mood === 'jumping'
      ? 'rotate(-58 113 116)'
      : mood === 'doubtful' || mood === 'thinking'
        ? 'rotate(-85 113 116)'
        : mood === 'walking'
          ? 'rotate(24 113 116)'
          : mood === 'sad'
            ? 'rotate(14 113 116)'
            : isSeated
              ? 'rotate(22 113 116)'
              : 'rotate(-12 113 116)';

  const leftLegTrans =
    mood === 'walking'
      ? 'translate(-2, -6) rotate(12 63 142)'
      : mood === 'playing'
        ? 'translate(-2, -5) rotate(16 63 142)'
        : isSeated
          ? 'translate(-5, -3) rotate(28 63 142)'
          : '';

  const rightLegTrans =
    mood === 'walking'
      ? 'translate(1, 1) rotate(-8 97 142)'
      : mood === 'playing'
        ? 'translate(2, 0)'
        : isSeated
          ? 'translate(5, -3) rotate(-28 97 142)'
          : '';

  const bounceAnim =
    reducedMotion
      ? undefined
      : mood === 'jumping'
        ? 'sparky-lite-jump 0.65s ease-in-out infinite'
        : mood === 'walking'
          ? 'sparky-lite-walk 0.6s ease-in-out infinite'
          : mood === 'celebrating'
            ? 'sparky-lite-celebrate 0.7s ease-in-out infinite'
            : undefined;

  return (
    <div
      data-testid="sparky-2d-lite"
      data-sparky-2d="true"
      data-sparky-mood={mood}
      data-sparky-face={faceId}
      className="pointer-events-none relative flex items-center justify-center select-none"
      style={{
        width: sizePx,
        height: sizePx,
        animation: bounceAnim,
      }}
    >
      <style>{`
        @keyframes sparky-lite-jump {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-9px); }
        }
        @keyframes sparky-lite-walk {
          0%, 100% { transform: translateY(0px) rotate(-2deg); }
          50% { transform: translateY(-4px) rotate(2deg); }
        }
        @keyframes sparky-lite-celebrate {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-7px) scale(1.04); }
        }
      `}</style>
      <svg
        viewBox="0 0 160 176"
        className="h-full w-full overflow-visible drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
        aria-label={`Sparky mascot (${mood})`}
      >
        <defs>
          <radialGradient id="sparkyBodyMatte" cx="42%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#3e434d" />
            <stop offset="55%" stopColor="#2c3038" />
            <stop offset="100%" stopColor="#1b1e24" />
          </radialGradient>
          <linearGradient id="sparkyRimGray" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#828995" />
            <stop offset="50%" stopColor="#656c77" />
            <stop offset="100%" stopColor="#464b54" />
          </linearGradient>
          <linearGradient id="sparkyScreenBlack" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#12151c" />
            <stop offset="45%" stopColor="#080a0e" />
            <stop offset="100%" stopColor="#050608" />
          </linearGradient>
          <linearGradient id="sparkyGlassSheen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.12" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse cx="80" cy="164" rx="34" ry="7" fill="rgba(0,0,0,0.34)" />

        {/* Short chunky legs & stubby torso/arms */}
        <g>
          <g transform={leftLegTrans}>
            <rect
              x="53"
              y="132"
              width="20"
              height="29"
              rx="10"
              fill="url(#sparkyBodyMatte)"
              stroke="#14171c"
              strokeWidth="2.4"
            />
          </g>
          <g transform={rightLegTrans}>
            <rect
              x="87"
              y="132"
              width="20"
              height="29"
              rx="10"
              fill="url(#sparkyBodyMatte)"
              stroke="#14171c"
              strokeWidth="2.4"
            />
          </g>

          {/* Stubby left & right arms */}
          <g transform={leftArmRot}>
            <rect
              x="36"
              y="112"
              width="17"
              height="28"
              rx="8.5"
              fill="url(#sparkyBodyMatte)"
              stroke="#14171c"
              strokeWidth="2.3"
            />
          </g>
          <g transform={rightArmRot}>
            <rect
              x="107"
              y="112"
              width="17"
              height="28"
              rx="8.5"
              fill="url(#sparkyBodyMatte)"
              stroke="#14171c"
              strokeWidth="2.3"
            />
          </g>

          {/* Squat chunky matte torso */}
          <rect
            x="48"
            y="102"
            width="64"
            height="43"
            rx="21"
            fill="url(#sparkyBodyMatte)"
            stroke="#14171c"
            strokeWidth="2.5"
          />
          <ellipse cx="80" cy="112" rx="18" ry="6" fill="#ffffff" opacity="0.06" />
        </g>

        {/* Head / Helmet Group */}
        <g transform={headTransform}>
          {/* Two tiny angled antenna nubs on top */}
          <g transform="rotate(-18 44 17)">
            <rect
              x="40"
              y="8"
              width="8"
              height="15"
              rx="4"
              fill="url(#sparkyBodyMatte)"
              stroke="#14171c"
              strokeWidth="2"
            />
            <circle cx="44" cy="9" r="4.2" fill="#3a3f49" stroke="#14171c" strokeWidth="1.8" />
          </g>
          <g transform="rotate(18 116 17)">
            <rect
              x="112"
              y="8"
              width="8"
              height="15"
              rx="4"
              fill="url(#sparkyBodyMatte)"
              stroke="#14171c"
              strokeWidth="2"
            />
            <circle cx="116" cy="9" r="4.2" fill="#3a3f49" stroke="#14171c" strokeWidth="1.8" />
          </g>

          {/* Round headphone ear-pieces */}
          <g>
            <ellipse cx="14" cy="61" rx="8.5" ry="15" fill="url(#sparkyRimGray)" stroke="#14171c" strokeWidth="2.2" />
            <ellipse cx="12.5" cy="61" rx="4.5" ry="9" fill="#181b21" />
            <ellipse cx="146" cy="61" rx="8.5" ry="15" fill="url(#sparkyRimGray)" stroke="#14171c" strokeWidth="2.2" />
            <ellipse cx="147.5" cy="61" rx="4.5" ry="9" fill="#181b21" />
          </g>

          {/* Outer rounded squarish helmet */}
          <rect
            x="16"
            y="18"
            width="128"
            height="92"
            rx="31"
            fill="url(#sparkyBodyMatte)"
            stroke="#14171c"
            strokeWidth="2.8"
          />

          {/* Thin lighter gray inner bezel rim */}
          <rect
            x="24"
            y="25"
            width="112"
            height="78"
            rx="24"
            fill="url(#sparkyRimGray)"
            stroke="#22262e"
            strokeWidth="1.6"
          />

          {/* Glossy piano-black screen */}
          <rect
            x="27.5"
            y="28.5"
            width="105"
            height="71"
            rx="21"
            fill="url(#sparkyScreenBlack)"
          />
          {/* Subtle top glass sheen */}
          <path
            d="M 44 30 L 116 30 C 124 30 128 34 128 42 C 102 45 64 52 32 62 L 32 42 C 32 34 36 30 44 30 Z"
            fill="url(#sparkyGlassSheen)"
          />

          {/* Expressive glowing yellow vector artwork */}
          <svg x="27.5" y="28.5" width="105" height="71" viewBox="0 0 120 80">
            <SparkyFaceSvg
              faceId={faceId}
              mouthOpen={mood === 'talking' ? 0.65 : 0}
              lookX={lookX}
              lookY={lookY}
            />
          </svg>
        </g>

        {/* Celebration sparkles or floating ? badge */}
        {mood === 'celebrating' && (
          <g fill="#fde047" opacity="0.9">
            <circle cx="24" cy="14" r="3" />
            <circle cx="136" cy="14" r="3" />
            <circle cx="80" cy="4" r="2.5" />
          </g>
        )}
      </svg>
    </div>
  );
});

export default Sparky2DLite;

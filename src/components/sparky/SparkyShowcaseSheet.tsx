import React, { useState } from 'react';
import type { SparkyMood } from '@/state/useSparkyLiveStore';
import { Sparky3DCanvas } from './Sparky3DCanvas';
import { Sparky2DLite } from './Sparky2DLite';
import { ALL_SPARKY_FACES, SparkyFaceSvg } from './sparkyFaces';

interface PoseTile {
  label: string;
  mood: SparkyMood;
}

const PIC1_POSES: PoseTile[] = [
  { label: 'sit', mood: 'sitting' },
  { label: 'low battery', mood: 'low_battery' },
  { label: 'walk', mood: 'walking' },
  { label: 'play', mood: 'playing' },
  { label: 'sad', mood: 'sad' },
  { label: 'happy', mood: 'happy' },
  { label: 'boring', mood: 'bored' },
  { label: 'doubt', mood: 'doubtful' },
];

const EXTRA_POSES: PoseTile[] = [
  { label: 'wave', mood: 'waving' },
  { label: 'jump', mood: 'jumping' },
  { label: 'think', mood: 'thinking' },
  { label: 'celebrate', mood: 'celebrating' },
  { label: 'worried', mood: 'worried' },
  { label: 'fanning', mood: 'fanning' },
  { label: 'sleep', mood: 'sleeping' },
  { label: 'talk', mood: 'talking' },
];

export const SparkyShowcaseSheet: React.FC<{ mode: string }> = ({ mode }) => {
  const [webglBroken, setWebglBroken] = useState(false);

  if (mode === 'faces') {
    return (
      <div className="min-h-screen w-screen bg-[#0c0e13] p-8 text-white">
        <div className="mx-auto max-w-5xl">
          <h1 className="mb-1 text-xl font-semibold">Sparky Screen Expression Sheet</h1>
          <p className="mb-6 text-xs text-slate-400">
            Glowing yellow minimalist line-art visor faces matching Picture 2
          </p>
          <div className="grid grid-cols-6 gap-4">
            {ALL_SPARKY_FACES.map((faceId) => (
              <div
                key={faceId}
                className="flex flex-col items-center rounded-2xl border border-white/10 bg-[#050608] p-3"
              >
                <svg viewBox="0 0 120 80" className="h-20 w-28">
                  <SparkyFaceSvg faceId={faceId} mouthOpen={0.6} />
                </svg>
                <span className="mt-2 font-mono text-[11px] text-amber-300/90">{faceId}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const useLite = mode === 'lite' || webglBroken;
  const tiles = mode === 'extra' ? EXTRA_POSES : PIC1_POSES;

  return (
    <div
      data-testid="sparky-showcase-sheet"
      className="flex min-h-screen w-screen flex-col items-center justify-center bg-[#f1f2f4] p-8 text-[#22252a]"
    >
      <div className="mb-5 text-center">
        <h1 className="text-lg font-semibold tracking-tight text-[#1e2126]">
          {mode === 'extra'
            ? 'Sparky Character — Extended Poses & Reactions (3D)'
            : useLite
              ? 'Sparky Character — 2D Lite Fallback'
              : 'Sparky Character — 8 Reference Poses (3D)'}
        </h1>
      </div>
      <div className="grid max-w-5xl grid-cols-4 gap-x-10 gap-y-8">
        {tiles.map((tile) => (
          <div key={tile.label} className="flex flex-col items-center">
            {useLite ? (
              <Sparky2DLite mood={tile.mood} sizePx={195} reducedMotion />
            ) : (
              <Sparky3DCanvas
                mood={tile.mood}
                sizePx={195}
                reducedMotion
                onWebglUnavailable={() => setWebglBroken(true)}
                onLowFpsDetected={() => undefined}
              />
            )}
            <span className="mt-1 font-sans text-xs font-medium tracking-wide text-[#454a54]">
              {tile.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SparkyShowcaseSheet;

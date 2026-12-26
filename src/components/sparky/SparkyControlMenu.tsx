import React from 'react';
import {
  Eye,
  EyeOff,
  Gamepad2,
  PhoneCall,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { sparkyLiveCall } from '@/mentor/liveCallManager';
import { SparkyQuietMode, sparkyVoice } from '@/mentor/voiceEngine';
import { useSparkyVoice } from '@/mentor/voiceReact';
import { LiteModePreference, useUiStore } from '@/state/useUiStore';
import { SparkySize, useSparkyLiveStore } from '@/state/useSparkyLiveStore';
import { GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

/**
 * Sparky Live control & privacy menu.
 * Covers character visibility, size, quiet level, voice/speed, call settings, 2D Lite, and privacy notice.
 */
export const SparkyControlMenu: React.FC = () => {
  const menuOpen = useSparkyLiveStore((s) => s.menuOpen);
  const setMenuOpen = useSparkyLiveStore((s) => s.setMenuOpen);
  const visible = useSparkyLiveStore((s) => s.visible);
  const setVisible = useSparkyLiveStore((s) => s.setVisible);
  const size = useSparkyLiveStore((s) => s.size);
  const setSize = useSparkyLiveStore((s) => s.setSize);
  const pushToTalkOnly = useSparkyLiveStore((s) => s.pushToTalkOnly);
  const setPushToTalkOnly = useSparkyLiveStore((s) => s.setPushToTalkOnly);
  const bargeInEnabled = useSparkyLiveStore((s) => s.bargeInEnabled);
  const setBargeInEnabled = useSparkyLiveStore((s) => s.setBargeInEnabled);
  const resetAutoRoam = useSparkyLiveStore((s) => s.resetAutoRoam);
  const startGame = useSparkyLiveStore((s) => s.startGame);

  const liteMode = useUiStore((s) => s.liteMode);
  const autoLiteActive = useUiStore((s) => s.autoLiteActive);
  const setLiteMode = useUiStore((s) => s.setLiteMode);

  const voice = useSparkyVoice();

  if (!menuOpen) return null;

  const sizes: Array<{ id: SparkySize; label: string }> = [
    { id: 'sm', label: 'Small' },
    { id: 'md', label: 'Medium' },
    { id: 'lg', label: 'Large' },
  ];

  const quietOptions: Array<{ id: SparkyQuietMode; label: string }> = [
    { id: 'off', label: 'Off' },
    { id: 'important', label: 'Important' },
    { id: 'chatty', label: 'Chatty' },
  ];

  const liteOptions: Array<{ id: LiteModePreference; label: string }> = [
    { id: 'auto', label: autoLiteActive ? 'Auto (2D Lite active)' : 'Auto' },
    { id: 'off', label: '3D Full' },
    { id: 'on', label: '2D Lite' },
  ];

  return (
    <div
      className="fixed bottom-20 right-4 z-50 w-[min(92vw,356px)]"
      data-testid="sparky-control-menu"
    >
      <GlassPanel
        ariaLabel="Sparky Live Controls"
        className="max-h-[calc(100vh-6rem)] overflow-y-auto rounded-[24px] p-4 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-orange-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Sparky Live Menu</h3>
          </div>
          <button
            type="button"
            aria-label="Close Sparky menu"
            onClick={() => setMenuOpen(false)}
            className="rounded-full p-1 text-slate-600 transition hover:bg-slate-900/10 hover:text-slate-900 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Character Show / Hide, Sound Toggle & Position */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <GlassPillButton
            data-testid="sparky-visibility-toggle"
            active={visible}
            onClick={() => setVisible(!visible)}
            className="flex-1 justify-center whitespace-nowrap py-1.5 text-xs"
          >
            {visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{visible ? 'Shown' : 'Hidden'}</span>
          </GlassPillButton>

          <GlassPillButton
            data-testid="sparky-sound-toggle"
            active={!voice.settings.muted}
            onClick={() => sparkyVoice.setMuted(!voice.settings.muted)}
            title={voice.settings.muted ? 'Turn Sparky voice back on' : 'Mute Sparky voice'}
            className="flex-1 justify-center whitespace-nowrap py-1.5 text-xs"
          >
            {voice.settings.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span>{voice.settings.muted ? 'Sound Off' : 'Sound On'}</span>
          </GlassPillButton>

          <GlassPillButton
            onClick={() => resetAutoRoam()}
            title="Let Sparky roam freely around active parts again"
            className="whitespace-nowrap py-1.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Roam</span>
          </GlassPillButton>
        </div>

        {/* Quick Action: Live Call + Mini-Games */}
        <div className="mt-2.5 flex items-center gap-2">
          <GlassPillButton
            active
            onClick={() => {
              setMenuOpen(false);
              sparkyLiveCall.startCall();
            }}
            className="flex-1 justify-center py-1.5 text-xs"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            <span>Call Sparky</span>
          </GlassPillButton>

          <GlassPillButton
            onClick={() => {
              setMenuOpen(false);
              startGame('resistor-quiz');
            }}
            className="flex-1 justify-center py-1.5 text-xs"
          >
            <Gamepad2 className="h-3.5 w-3.5 text-orange-500" />
            <span>Play Quiz</span>
          </GlassPillButton>
        </div>

        {/* Size & 3D/Lite */}
        <div className="mt-3 space-y-2 rounded-2xl border border-white/15 bg-slate-900/85 p-3 text-[11px] text-slate-100">
          <div>
            <span className="text-slate-300">Character Size</span>
            <div className="mt-1 flex gap-1.5">
              {sizes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSize(item.id)}
                  className={`flex-1 rounded-full border py-1 font-medium transition ${
                    size === item.id
                      ? 'border-orange-400 bg-orange-500/35 text-white'
                      : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-slate-300">Render Mode (Performance)</span>
            <div className="mt-1 flex gap-1.5">
              {liteOptions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLiteMode(item.id)}
                  className={`flex-1 rounded-full border py-1 font-medium transition ${
                    liteMode === item.id
                      ? 'border-orange-400 bg-orange-500/35 text-white'
                      : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quiet mode */}
          <div>
            <span className="text-slate-300">Quiet Level</span>
            <div className="mt-1 flex gap-1.5">
              {quietOptions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => sparkyVoice.setQuietMode(item.id)}
                  className={`flex-1 rounded-full border py-1 font-medium transition ${
                    voice.settings.quietMode === item.id
                      ? 'border-orange-400 bg-orange-500/35 text-white'
                      : 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Voice & Speed */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="flex flex-col gap-1">
              <span className="flex items-center gap-1 text-slate-300">
                <Volume2 className="h-3 w-3" /> Voice
              </span>
              <select
                value={voice.settings.voiceURI ?? ''}
                onChange={(e) => sparkyVoice.updateSettings({ voiceURI: e.target.value || '' })}
                className="rounded-lg border border-white/20 bg-slate-950 px-2 py-1 text-[11px] text-white outline-none"
              >
                <option value="">Auto English</option>
                {voice.voices.slice(0, 12).map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-slate-300">Speed ({voice.settings.rate.toFixed(2)}×)</span>
              <input
                type="range"
                min={0.8}
                max={1.35}
                step={0.05}
                value={voice.settings.rate}
                onChange={(e) => sparkyVoice.updateSettings({ rate: Number(e.target.value) })}
                className="mt-1.5 accent-orange-500"
              />
            </label>
          </div>

          {/* Call settings */}
          <div className="space-y-1.5 rounded-xl border border-white/15 bg-white/5 p-2.5">
            <span className="font-medium text-white">Live Call Settings</span>
            <label className="flex items-center justify-between gap-2 text-slate-200">
              <span>Push-to-talk mode</span>
              <input
                type="checkbox"
                checked={pushToTalkOnly}
                onChange={(e) => setPushToTalkOnly(e.target.checked)}
                className="accent-orange-500"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-slate-200">
              <span>Interrupt Sparky when I talk</span>
              <input
                type="checkbox"
                checked={bargeInEnabled}
                onChange={(e) => setBargeInEnabled(e.target.checked)}
                className="accent-orange-500"
              />
            </label>
          </div>
        </div>

        {/* Privacy Notice */}
        <div
          className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-slate-900/85 px-2.5 py-2 text-[10px] leading-relaxed text-emerald-100"
          data-testid="sparky-privacy-notice"
        >
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
          <span>
            Voice is processed by your browser. Your circuit state is sent to your chat provider only when you ask a question. Audio is never recorded or stored.
          </span>
        </div>
      </GlassPanel>
    </div>
  );
};

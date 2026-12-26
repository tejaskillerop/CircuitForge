import React, { useState } from 'react';
import {
  AlertCircle,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { sparkyLiveCall } from '@/mentor/liveCallManager';
import { sparkyVoice } from '@/mentor/voiceEngine';
import { useSparkyVoice } from '@/mentor/voiceReact';
import { useSparkyLiveStore } from '@/state/useSparkyLiveStore';
import { GlassCircleButton, GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

function cleanCaptionMarkdown(raw: string): string {
  return raw
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\$(.*?)\$/g, '$1')
    .replace(/\\_/g, '_')
    .replace(/`([^`]*)`/g, '$1')
    .trim();
}

/**
 * Floating Hands-Free Live Call HUD overlay.
 * Appears only while a voice call with Sparky is active (or showing unsupported fallback).
 */
export const SparkyLiveHud: React.FC = () => {
  const callState = useSparkyLiveStore((s) => s.callState);
  const callTranscript = useSparkyLiveStore((s) => s.callTranscript);
  const callReplyText = useSparkyLiveStore((s) => s.callReplyText);
  const callError = useSparkyLiveStore((s) => s.callError);
  const pushToTalkOnly = useSparkyLiveStore((s) => s.pushToTalkOnly);
  const setPushToTalkOnly = useSparkyLiveStore((s) => s.setPushToTalkOnly);

  const voice = useSparkyVoice();
  const [typedDraft, setTypedDraft] = useState('');

  if (callState === 'idle') return null;

  const isListening = callState === 'listening';
  const isThinking = callState === 'thinking';
  const isSpeaking = callState === 'speaking';
  const isUnsupported = callState === 'unsupported';

  const statusLabel = isListening
    ? 'Mic ON · Listening'
    : isThinking
    ? 'Thinking about your circuit…'
    : isSpeaking
    ? 'Sparky speaking (talk anytime to interrupt)'
    : 'Voice recognition unsupported here';

  const statusDotClass = isListening
    ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.9)] animate-pulse'
    : isThinking
    ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)] animate-pulse'
    : isSpeaking
    ? 'bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.95)]'
    : 'bg-rose-500';

  const handleSendTyped = (e: React.FormEvent) => {
    e.preventDefault();
    const text = typedDraft.trim();
    if (!text) return;
    setTypedDraft('');
    void sparkyLiveCall.submitTurn(text);
  };

  const displayReply = cleanCaptionMarkdown(callReplyText);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4"
      data-testid="sparky-live-hud"
    >
      <GlassPanel
        ariaLabel="Sparky Live Voice Call"
        className="pointer-events-auto w-full max-w-xl rounded-[24px] px-4 py-3 shadow-2xl"
      >
        {/* Top bar: status indicator, mute, interrupt, end call */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${statusDotClass}`} />
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
              <Sparkles className="h-3.5 w-3.5 text-orange-500" />
              <span>Call Sparky</span>
              <span className="rounded-full bg-slate-900/10 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-white/15 dark:text-slate-100">
                {statusLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {pushToTalkOnly && !isUnsupported && (
              <GlassPillButton
                active={isListening}
                onClick={() => sparkyLiveCall.openListeningWindow()}
                title="Tap to speak one turn (Push-to-Talk)"
                className="px-2.5 py-1 text-[11px]"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>{isListening ? 'Listening…' : 'Push to Talk'}</span>
              </GlassPillButton>
            )}

            {isSpeaking && (
              <GlassPillButton
                onClick={() => sparkyLiveCall.interruptForUserSpeech()}
                title="Interrupt Sparky and speak"
                className="px-2.5 py-1 text-[11px]"
              >
                <Mic className="h-3.5 w-3.5 text-emerald-500" />
                <span>Interrupt</span>
              </GlassPillButton>
            )}

            <GlassCircleButton
              label={voice.settings.muted ? 'Unmute Sparky' : 'Mute Sparky'}
              active={voice.settings.muted}
              data-testid="live-call-mute-btn"
              onClick={() => sparkyVoice.setMuted(!voice.settings.muted)}
            >
              {voice.settings.muted ? (
                <VolumeX className="h-4 w-4 text-rose-500" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
              )}
            </GlassCircleButton>

            <button
              type="button"
              data-testid="live-call-end-btn"
              onClick={() => sparkyLiveCall.endCall()}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg transition hover:bg-rose-500"
              title="End Live Call"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              <span>End Call</span>
            </button>
          </div>
        </div>

        {/* Unsupported notice or live captions inside crisp dark slate stage */}
        {isUnsupported ? (
          <div className="mt-2.5 space-y-2">
            <div className="flex items-start gap-2 rounded-2xl border border-amber-400/40 bg-slate-900/85 px-3 py-2 text-xs text-amber-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <p className="font-medium">
                  {callError ?? 'Continuous voice input is not supported in this browser.'}
                </p>
                <p className="mt-0.5 text-[11px] text-amber-100/80">
                  Type below to talk to Sparky with spoken answers, or switch to Chrome / Edge for hands-free calls.
                </p>
              </div>
            </div>
            {displayReply && (
              <div
                className="rounded-2xl border border-white/15 bg-slate-900/85 px-3 py-2 text-[12px] leading-relaxed text-orange-100"
                data-testid="live-call-captions"
              >
                <span className="font-semibold text-orange-300">Sparky: </span>
                {displayReply}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-2.5 space-y-1.5 rounded-2xl border border-white/15 bg-slate-900/85 px-3 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-200">
              {isListening ? (
                <Mic className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <MicOff className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              )}
              <span className="truncate italic">
                {callTranscript
                  ? `You: "${callTranscript}"`
                  : 'Listening for your voice… ask about any part, wire, or bug.'}
              </span>
            </div>
            {displayReply && (
              <div
                className="text-[12px] leading-relaxed text-orange-100"
                data-testid="live-call-captions"
              >
                <span className="font-semibold text-orange-300">Sparky: </span>
                {displayReply}
              </div>
            )}
            {callError && <div className="text-[11px] text-amber-300">{callError}</div>}
          </div>
        )}

        {/* Fallback text turn input + privacy note */}
        <form onSubmit={handleSendTyped} className="mt-2 flex items-center gap-2">
          <input
            type="text"
            value={typedDraft}
            onChange={(e) => setTypedDraft(e.target.value)}
            placeholder={
              isUnsupported
                ? 'Type a question for Sparky (voice replies still work)…'
                : 'Or type a quick follow-up during the call…'
            }
            className="flex-1 rounded-full border border-slate-900/15 bg-white/70 px-3 py-1.5 text-xs text-slate-900 placeholder-slate-500 outline-none focus:border-orange-500 dark:border-white/15 dark:bg-white/10 dark:text-white dark:placeholder-white/45"
          />
          <GlassCircleButton label="Send turn" type="submit">
            <Send className="h-3.5 w-3.5" />
          </GlassCircleButton>
        </form>

        <div className="mt-1.5 flex items-center justify-between text-[10px] font-medium text-slate-700 dark:text-slate-300">
          <span>Browser speech only · Audio is never recorded or stored</span>
          {!isUnsupported && (
            <button
              type="button"
              onClick={() => setPushToTalkOnly(!pushToTalkOnly)}
              className="underline decoration-dotted hover:text-slate-950 dark:hover:text-white"
            >
              {pushToTalkOnly ? 'Switch to Continuous Mic' : 'Switch to Push-to-Talk'}
            </button>
          )}
        </div>
      </GlassPanel>
    </div>
  );
};

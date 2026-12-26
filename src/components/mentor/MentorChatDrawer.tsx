import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Award,
  ChevronDown,
  ChevronRight,
  Cloud,
  Crosshair,
  ExternalLink,
  Gamepad2,
  Hammer,
  KeyRound,
  Lightbulb,
  MessageSquare,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { sparkyLiveCall } from '@/mentor/liveCallManager';
import { useSparkyLiveStore } from '@/state/useSparkyLiveStore';
import { sparkyVoice, SparkyQuietMode } from '@/mentor/voiceEngine';
import { useSparkyVoice } from '@/mentor/voiceReact';
import { SparkyBuilderView } from './SparkyBuilderView';
import {
  analyzeMentorContext,
  buildAutoTeachReply,
  ChatTurn,
  clearMentorApiKey,
  createMentorProvider,
  loadMentorSettings,
  MentorAISettings,
  MentorProviderKind,
  MentorReply,
  PROVIDER_PRESETS,
  saveMentorSettings,
} from '@/mentor/aiProvider';
import { subscribeMentorSnapshot } from '@/mentor/mentorHook';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useBadgeStore } from '@/state/useBadgeStore';
import { GlassCircleButton, GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

interface ChatMessage {
  id: string;
  role: 'user' | 'mentor';
  text: string;
  streaming?: boolean;
  reply?: MentorReply;
}

const SparkyAvatar: React.FC<{ thinking?: boolean }> = ({ thinking }) => {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div
      animate={
        reducedMotion
          ? undefined
          : thinking
          ? { scale: [1, 1.1, 1], rotate: [0, 6, -6, 0] }
          : { scale: [1, 1.04, 1] }
      }
      transition={{ duration: thinking ? 1.1 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
      className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/60 text-white shadow-md"
      style={{
        background: 'var(--accent-gradient)',
        boxShadow: '0 0 20px rgba(255, 114, 56, 0.55)',
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <rect
          x="4"
          y="6"
          width="16"
          height="12"
          rx="6"
          fill="rgba(255,255,255,0.22)"
          stroke="#fff"
          strokeWidth="1.5"
        />
        <circle cx="9.5" cy="12" r="1.5" fill="#fff" />
        <circle cx="14.5" cy="12" r="1.5" fill="#fff" />
        <path d="M12 3v3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </motion.div>
  );
};

function renderFormattedText(text: string): React.ReactNode {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {parts.map((seg, j) => {
          if (seg.startsWith('**') && seg.endsWith('**')) {
            return (
              <strong key={j} className="font-semibold text-[var(--text-primary)]">
                {seg.slice(2, -2)}
              </strong>
            );
          }
          if (seg.startsWith('`') && seg.endsWith('`')) {
            return (
              <code
                key={j}
                className="rounded bg-black/10 px-1 py-0.5 font-mono text-[11px] dark:bg-white/15"
              >
                {seg.slice(1, -1)}
              </code>
            );
          }
          return <span key={j}>{seg}</span>;
        })}
      </p>
    );
  });
}

const CallAndGameButtons: React.FC = () => {
  const callState = useSparkyLiveStore((s) => s.callState);
  const toggleMenu = useSparkyLiveStore((s) => s.toggleMenu);
  const menuOpen = useSparkyLiveStore((s) => s.menuOpen);
  const startGame = useSparkyLiveStore((s) => s.startGame);

  return (
    <>
      <GlassPillButton
        active={callState !== 'idle'}
        data-testid="drawer-call-sparky-btn"
        onClick={() => {
          if (callState === 'idle') sparkyLiveCall.startCall();
          else sparkyLiveCall.endCall();
        }}
        title={callState === 'idle' ? 'Start hands-free live voice call' : 'End live call'}
        className="px-2.5 py-1 text-[11px]"
      >
        {callState === 'idle' ? (
          <PhoneCall className="h-3.5 w-3.5 text-emerald-400" />
        ) : (
          <PhoneOff className="h-3.5 w-3.5 text-rose-400" />
        )}
        <span>{callState === 'idle' ? 'Call Sparky' : 'End Call'}</span>
      </GlassPillButton>

      <GlassCircleButton
        label="Play Sparky Mini-Games"
        onClick={() => startGame('resistor-quiz')}
      >
        <Gamepad2 className="h-4 w-4 text-orange-400" />
      </GlassCircleButton>

      <GlassCircleButton
        label="Sparky 3D Character & Call Menu"
        active={menuOpen}
        onClick={toggleMenu}
      >
        <SlidersHorizontal className="h-4 w-4" />
      </GlassCircleButton>
    </>
  );
};

export const MentorChatDrawer: React.FC = () => {
  const isOpen = useSimulationStore((s) => s.isMentorOpen);
  const setOpen = useSimulationStore((s) => s.setMentorOpen);
  const setMentorHighlight = useSimulationStore((s) => s.setMentorHighlight);
  const diagnostics = useSimulationStore((s) => s.diagnostics);
  const parts = useCircuitStore((s) => s.parts);
  const setProfileOpen = useBadgeStore((s) => s.setProfileOpen);
  const level = useBadgeStore((s) => s.level);
  const voice = useSparkyVoice();
  const reducedMotion = useReducedMotion();

  const [settings, setSettings] = useState<MentorAISettings>(() => loadMentorSettings());
  const [agentMode, setAgentMode] = useState<'chat' | 'builder'>('chat');
  const [showSettings, setShowSettings] = useState(false);
  const [showAdvancedKeySettings, setShowAdvancedKeySettings] = useState(false);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const agentModeRef = useRef<'chat' | 'builder'>('chat');
  agentModeRef.current = agentMode;
  const autoSendTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'mentor',
      text: "Hi! I'm **Sparky**, your electronics mentor. I read your live parts, pin voltages, currents, sketch, and Serial output directly. Ask me when a part will burn out, how to fix a warning, or for fresh real-world project ideas!",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const prevPartIdsRef = useRef<string[]>(parts.map((p) => p.instanceId));
  const suggestedIdeasRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Teaching Mode: briefly explain when a single new part is added to the canvas
  useEffect(() => {
    const unsub = subscribeMentorSnapshot((snapshot) => {
      const currentIds = snapshot.parts.map((p) => p.instanceId);
      const prevIds = prevPartIdsRef.current;
      const added = snapshot.parts.filter((p) => !prevIds.includes(p.instanceId));
      prevPartIdsRef.current = currentIds;

      if (added.length === 1 && currentIds.length === prevIds.length + 1 && agentModeRef.current === 'chat') {
        const part = added[0];
        const autoReply = buildAutoTeachReply(part.partId, part.instanceId);
        if (autoReply) {
          setMessages((prev) => [
            ...prev.slice(-24),
            {
              id: `teach_${part.instanceId}_${Date.now()}`,
              role: 'mentor',
              text: autoReply.text,
              reply: autoReply,
            },
          ]);
        }
      }
    });
    return unsub;
  }, []);

  const updateSettings = (patch: Partial<MentorAISettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveMentorSettings(next);
  };

  const handleProviderChange = (provider: MentorProviderKind) => {
    const preset = PROVIDER_PRESETS[provider];
    updateSettings({
      provider,
      baseUrl: preset.defaultBaseUrl,
      model: preset.defaultModel,
      explicitOffline: provider === 'offline',
    });
  };

  const askSparky = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || isThinking) return;
    if (autoSendTimerRef.current) {
      clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
    }
    if (sparkyVoice.isMicOpen()) {
      sparkyVoice.stopListening();
    }

    const history: ChatTurn[] = messages
      .filter((m) => m.id !== 'welcome' && !m.reply?.errorCode)
      .slice(-12)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        text: m.text,
      }));

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const streamMsgId = `m_${Date.now() + 1}`;
    const placeholderMsg: ChatMessage = {
      id: streamMsgId,
      role: 'mentor',
      text: '',
      streaming: true,
    };

    setMessages((prev) => [...prev.slice(-24), userMsg, placeholderMsg]);
    setInput('');
    setIsThinking(true);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('circuitforge:sparky-signal', { detail: { type: 'thinking-start' } })
      );
    }

    try {
      const analysis = analyzeMentorContext();
      const provider = createMentorProvider(settings);
      const reply = await provider.generateReply({
        userMessage: trimmed,
        history,
        analysis,
        alreadySuggestedIdeas: suggestedIdeasRef.current,
        onChunk: (partial) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === streamMsgId ? { ...m, text: partial } : m))
          );
        },
      });

      if (reply.highlight) {
        setMentorHighlight(reply.highlight);
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === streamMsgId
            ? { ...m, text: reply.text, streaming: false, reply }
            : m
        )
      );

      sparkyVoice.speak(reply.text, { category: 'reply', interrupt: true });
    } finally {
      setIsThinking(false);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('circuitforge:sparky-signal', { detail: { type: 'thinking-end' } })
        );
      }
    }
  };

  const handleToggleMic = () => {
    if (autoSendTimerRef.current) {
      clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
    }
    if (voice.isMicOpen) {
      sparkyVoice.stopListening();
      return;
    }
    sparkyVoice.startListening({
      onTranscript: (transcript) => {
        setInput(transcript);
        if (sparkyVoice.getSettings().autoSendAfterPause && transcript.trim()) {
          if (autoSendTimerRef.current) clearTimeout(autoSendTimerRef.current);
          autoSendTimerRef.current = setTimeout(() => {
            sparkyVoice.stopListening();
            void askSparky(transcript);
          }, 1300);
        }
      },
      onError: () => {
        sparkyVoice.stopListening();
      },
    });
  };

  if (!isOpen) return null;

  const hasKey = Boolean(settings.apiKey.trim());
  const isCustomKeyActive =
    settings.provider !== 'hosted' && settings.provider !== 'offline' && hasKey;
  const isOfflineOnly = settings.provider === 'offline';
  const lastMentorReply = [...messages]
    .reverse()
    .find((m) => m.role === 'mentor' && m.reply)?.reply;
  const isOfflineFallbackActive =
    isOfflineOnly ||
    (settings.provider === 'hosted' &&
      Boolean(lastMentorReply?.fallbackNotice));

  const modeBadge = isCustomKeyActive
    ? `Custom • ${settings.model}`
    : isOfflineFallbackActive
    ? 'Offline Checks'
    : 'Sparky Cloud';

  const activePreset = PROVIDER_PRESETS[settings.provider];

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-20 z-40 flex justify-end sm:inset-x-auto sm:right-5">
      <GlassPanel
        ariaLabel="Sparky AI Mentor"
        className="pointer-events-auto flex h-[480px] max-h-[72vh] w-full flex-col overflow-hidden p-4 sm:w-[420px] md:w-[440px]"
      >
        {/* Header */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <SparkyAvatar thinking={isThinking} />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Sparky</h3>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                    isOfflineFallbackActive
                      ? 'border-orange-400/40 bg-orange-500/20 text-orange-950 dark:text-orange-200'
                      : 'border-teal-500/40 bg-teal-500/20 text-teal-950 dark:text-teal-200'
                  }`}
                >
                  {modeBadge}
                </span>
              </div>
              <p className="text-[10px] text-[var(--text-secondary)]">
                {parts.length} parts • {diagnostics.length} checker notice
                {diagnostics.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <CallAndGameButtons />

            <GlassPillButton
              onClick={() => setProfileOpen(true)}
              title="Open Student Badges & Profile"
              className="px-2.5 py-1 text-[11px]"
            >
              <Award className="h-3.5 w-3.5 text-orange-500" />
              <span>{level}</span>
            </GlassPillButton>

            <GlassCircleButton
              label={voice.settings.muted ? 'Unmute Sparky voice' : 'Mute Sparky voice'}
              active={voice.settings.muted}
              onClick={() => sparkyVoice.setMuted(!voice.settings.muted)}
            >
              {voice.settings.muted ? (
                <VolumeX className="h-4 w-4 text-rose-500" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </GlassCircleButton>

            <GlassCircleButton
              label="Mentor AI settings"
              active={showSettings}
              onClick={() => setShowSettings((v) => !v)}
            >
              <Settings className="h-4 w-4" />
            </GlassCircleButton>

            <GlassCircleButton
              label="Close Sparky Mentor"
              onClick={() => {
                setOpen(false);
                setMentorHighlight(null);
              }}
            >
              <X className="h-4 w-4" />
            </GlassCircleButton>
          </div>
        </div>

        {/* Agent Mode Toggle: Chat | Builder */}
        <div
          role="tablist"
          aria-label="Sparky mode"
          className="mb-2 grid grid-cols-2 gap-1 rounded-full border border-white/30 bg-white/25 p-1 dark:bg-black/25"
        >
          <button
            type="button"
            role="tab"
            aria-selected={agentMode === 'chat'}
            onClick={() => setAgentMode('chat')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1 text-[11px] font-semibold transition ${
              agentMode === 'chat'
                ? 'glass-accent-btn'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <MessageSquare className="h-3 w-3" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={agentMode === 'builder'}
            onClick={() => setAgentMode('builder')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1 text-[11px] font-semibold transition ${
              agentMode === 'builder'
                ? 'glass-accent-btn'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Hammer className="h-3 w-3" />
            <span>Builder</span>
          </button>
        </div>

        {/* Live Accessible Captions Bar */}
        {voice.settings.captionsEnabled && voice.caption && (
          <div
            role="status"
            aria-live="polite"
            className="mb-2 flex items-center justify-between gap-2 rounded-2xl border border-teal-500/35 bg-teal-500/10 px-3 py-1.5 text-[11px] text-[var(--text-primary)]"
          >
            <div className="flex min-w-0 items-center gap-2">
              {voice.isSpeaking && !reducedMotion && (
                <span className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-orange-500" />
              )}
              <span className="truncate font-medium">
                {voice.isSpeaking ? 'Speaking: ' : 'Caption: '}
                {voice.caption}
              </span>
            </div>
            {voice.isSpeaking && (
              <button
                type="button"
                onClick={() => sparkyVoice.stopSpeaking('esc')}
                className="shrink-0 rounded-full border border-white/30 px-2 py-0.5 text-[10px] font-semibold hover:bg-white/20"
              >
                Stop (Esc)
              </button>
            )}
          </div>
        )}

        {/* Settings Panel (Cloud & Voice by default; BYOK hidden behind Advanced link) */}
        {showSettings && (
          <div className="glass-scroll mb-2.5 max-h-[270px] space-y-2.5 overflow-y-auto rounded-2xl border border-white/35 bg-white/45 p-3 text-xs dark:bg-slate-900/80">
            {/* Voice & Quiet Mode */}
            <div className="space-y-2 border-b border-white/25 pb-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--text-primary)]">
                  Sparky Voice &amp; Quiet Mode
                </span>
                <span className="text-[10px] text-[var(--text-secondary)]">
                  Esc stops speech
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1" role="group" aria-label="Sparky Quiet Mode">
                {(
                  [
                    { id: 'off', label: 'Off' },
                    { id: 'important', label: 'Important only' },
                    { id: 'chatty', label: 'Chatty' },
                  ] as Array<{ id: SparkyQuietMode; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => sparkyVoice.setQuietMode(mode.id)}
                    className={`rounded-full px-2 py-1 text-[10px] font-medium transition ${
                      voice.settings.quietMode === mode.id
                        ? 'glass-accent-btn'
                        : 'glass-btn'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {voice.ttsSupported ? (
                <div className="space-y-1.5">
                  <select
                    aria-label="Sparky voice selection"
                    value={voice.settings.voiceURI}
                    onChange={(e) => sparkyVoice.updateSettings({ voiceURI: e.target.value })}
                    className="glass-focus w-full rounded-xl border border-white/40 bg-white/65 px-2.5 py-1 text-[11px] text-slate-900 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">Natural English (Auto Best)</option>
                    {voice.voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">Speed</span>
                    <div className="flex gap-1">
                      {[0.85, 1.0, 1.15, 1.3].map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => sparkyVoice.updateSettings({ rate: spd })}
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                            Math.abs(voice.settings.rate - spd) < 0.03
                              ? 'glass-accent-btn'
                              : 'glass-btn'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-[var(--text-secondary)]">
                  Spoken speech playback is not supported in this browser; captions &amp; text chat work normally.
                </p>
              )}

              <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-secondary)]">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={voice.settings.captionsEnabled}
                    onChange={(e) =>
                      sparkyVoice.updateSettings({ captionsEnabled: e.target.checked })
                    }
                    className="accent-orange-500"
                  />
                  <span>Live captions</span>
                </label>

                {voice.micSupported && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={voice.settings.autoSendAfterPause}
                      onChange={(e) =>
                        sparkyVoice.updateSettings({ autoSendAfterPause: e.target.checked })
                      }
                      className="accent-orange-500"
                    />
                    <span>Auto-send after pause</span>
                  </label>
                )}
              </div>
            </div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-teal-500" />
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    Sparky Cloud Mentor
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                    Ready right away with no setup or API key. If the shared free quota runs out or
                    you go offline, Sparky automatically uses Offline Basic Checks.
                  </p>
                </div>
              </div>
              {settings.provider !== 'hosted' && (
                <button
                  type="button"
                  onClick={() => handleProviderChange('hosted')}
                  className="shrink-0 rounded-full border border-teal-500/40 bg-teal-500/15 px-2.5 py-1 text-[10px] font-semibold text-teal-800 dark:text-teal-200"
                >
                  Use Cloud
                </button>
              )}
            </div>

            <div className="border-t border-white/25 pt-2">
              <button
                type="button"
                onClick={() => setShowAdvancedKeySettings((v) => !v)}
                aria-expanded={showAdvancedKeySettings}
                className="flex w-full items-center justify-between text-left text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-orange-500" />
                  <span>Advanced (Use your own API key)</span>
                </span>
                {showAdvancedKeySettings ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>

              {showAdvancedKeySettings && (
                <div className="mt-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                      Custom Provider Backup (Local Only)
                    </span>
                    {hasKey && (
                      <button
                        type="button"
                        onClick={() => setSettings(clearMentorApiKey())}
                        className="text-[10px] font-medium text-rose-700 underline dark:text-rose-300"
                      >
                        Clear Key &amp; Use Cloud
                      </button>
                    )}
                  </div>

                  <select
                    aria-label="Mentor AI provider"
                    value={settings.provider}
                    onChange={(e) => handleProviderChange(e.target.value as MentorProviderKind)}
                    className="glass-focus w-full rounded-xl border border-white/40 bg-white/65 px-2.5 py-1.5 text-xs text-slate-900 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="hosted">{PROVIDER_PRESETS.hosted.label}</option>
                    <option value="gemini">{PROVIDER_PRESETS.gemini.label}</option>
                    <option value="groq">{PROVIDER_PRESETS.groq.label}</option>
                    <option value="openrouter">{PROVIDER_PRESETS.openrouter.label}</option>
                    <option value="openai">{PROVIDER_PRESETS.openai.label}</option>
                    <option value="offline">{PROVIDER_PRESETS.offline.label}</option>
                  </select>

                  {settings.provider !== 'hosted' && settings.provider !== 'offline' && (
                    <div className="space-y-1.5">
                      <input
                        type="password"
                        value={settings.apiKey}
                        onChange={(e) => updateSettings({ apiKey: e.target.value })}
                        placeholder="Paste your API key (saved only in browser localStorage)"
                        aria-label="API key"
                        className="glass-focus w-full rounded-xl border border-white/40 bg-white/65 px-2.5 py-1.5 font-mono text-[11px] text-slate-900 dark:bg-slate-800 dark:text-white"
                      />

                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={settings.model}
                          onChange={(e) => updateSettings({ model: e.target.value })}
                          placeholder="Model ID"
                          aria-label="Model ID"
                          className="glass-focus rounded-xl border border-white/40 bg-white/65 px-2.5 py-1 font-mono text-[11px] text-slate-900 dark:bg-slate-800 dark:text-white"
                        />
                        <input
                          type="text"
                          value={settings.baseUrl}
                          onChange={(e) => updateSettings({ baseUrl: e.target.value })}
                          placeholder="API Base URL"
                          aria-label="API Base URL"
                          className="glass-focus rounded-xl border border-white/40 bg-white/65 px-2.5 py-1 font-mono text-[11px] text-slate-900 dark:bg-slate-800 dark:text-white"
                        />
                      </div>

                      <div className="rounded-xl border border-white/30 bg-white/30 p-2 text-[11px] leading-snug text-[var(--text-secondary)] dark:bg-black/25">
                        <p className="font-semibold text-[var(--text-primary)]">
                          Backup key note:
                        </p>
                        <p className="mt-0.5">{activePreset.freeKeyNote}</p>
                        {activePreset.freeKeyGuideUrl && (
                          <a
                            href={activePreset.freeKeyGuideUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 font-medium text-orange-700 underline dark:text-orange-300"
                          >
                            <span>Open key console</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {agentMode === 'builder' ? (
          <SparkyBuilderView />
        ) : (
          <>
            {/* Messages */}
            <div ref={scrollRef} className="glass-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isCustomKeyErr =
              msg.reply?.errorCode === 'MISSING_KEY' || msg.reply?.errorCode === 'INVALID_KEY';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    isUser
                      ? 'glass-accent-btn rounded-br-md'
                      : isCustomKeyErr
                      ? 'border border-rose-500/45 bg-rose-500/15 text-[var(--text-primary)]'
                      : 'border border-white/35 bg-white/45 text-[var(--text-primary)] dark:bg-slate-900/65'
                  }`}
                >
                  {isCustomKeyErr && (
                    <div className="mb-1 flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Custom API Key Notice</span>
                    </div>
                  )}

                  {msg.text ? (
                    renderFormattedText(msg.text)
                  ) : (
                    <span className="font-mono text-[11px] opacity-75">Thinking...</span>
                  )}

                  {msg.reply?.lawNote && (
                    <div className="mt-2 rounded-xl border border-teal-500/35 bg-teal-500/15 px-2.5 py-1.5 text-[11px] text-teal-950 dark:text-teal-200">
                      <span className="font-semibold">Rule: </span>
                      {msg.reply.lawNote}
                    </div>
                  )}

                  {msg.reply?.upgrades && msg.reply.upgrades.length > 0 && (
                    <div className="mt-2 space-y-1 rounded-xl border border-orange-400/30 bg-orange-500/10 px-2.5 py-2">
                      <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-orange-900 dark:text-orange-200">
                        <Lightbulb className="h-3 w-3" />
                        <span>Real-World Project Ideas</span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-[var(--text-secondary)]">
                        {msg.reply.upgrades.map((u, idx) => (
                          <li key={idx}>• {u}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(msg.reply?.highlight || msg.reply?.quickFix || isCustomKeyErr) && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {isCustomKeyErr && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowSettings(true);
                            setShowAdvancedKeySettings(true);
                          }}
                          className="glass-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                        >
                          <KeyRound className="h-3 w-3 text-orange-500" />
                          <span>Open Advanced Settings</span>
                        </button>
                      )}

                      {msg.reply?.highlight && (
                        <button
                          type="button"
                          onClick={() => setMentorHighlight(msg.reply?.highlight ?? null)}
                          className="glass-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                        >
                          <Crosshair className="h-3 w-3 text-orange-500" />
                          <span>Highlight on canvas</span>
                        </button>
                      )}

                      {msg.reply?.quickFix && (
                        <button
                          type="button"
                          onClick={() => {
                            const ok = msg.reply?.quickFix?.apply();
                            setMentorHighlight(null);
                            if (ok) {
                              setMessages((prev) => [
                                ...prev,
                                {
                                  id: `fixed_${Date.now()}`,
                                  role: 'mentor',
                                  text: `Done! I applied **${msg.reply?.quickFix?.label.replace(
                                    'Apply Fix: ',
                                    ''
                                  )}**. Check your live readings now!`,
                                },
                              ]);
                            }
                          }}
                          className="glass-accent-btn inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold"
                        >
                          <Wrench className="h-3 w-3" />
                          <span>{msg.reply.quickFix.label}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Prompts */}
        <div className="my-2 flex flex-wrap gap-1.5">
          {[
            'Diagnose my circuit',
            'At what point will my LED burn out?',
            'Give me real-world project ideas',
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => askSparky(prompt)}
              className="glass-btn rounded-full px-2.5 py-1 text-[10px] font-medium"
            >
              <Sparkles className="mr-1 inline h-2.5 w-2.5 text-orange-500" />
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askSparky(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              voice.isMicOpen
                ? 'Listening... speak your circuit question'
                : 'Ask Sparky anything about your circuit...'
            }
            aria-label="Ask Sparky mentor"
            className="glass-focus min-w-0 flex-1 rounded-full border border-white/40 bg-white/30 px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          {voice.micSupported && (
            <GlassCircleButton
              type="button"
              active={voice.isMicOpen}
              label={voice.isMicOpen ? 'Stop voice input' : 'Talk to Sparky (Mic)'}
              onClick={handleToggleMic}
            >
              {voice.isMicOpen ? (
                <MicOff className="h-3.5 w-3.5 text-white" />
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
            </GlassCircleButton>
          )}
          <GlassCircleButton
            type="submit"
            active
            label="Send question to Sparky"
            disabled={!input.trim() || isThinking}
          >
            <Send className="h-3.5 w-3.5" />
          </GlassCircleButton>
        </form>
        {!voice.micSupported && (
          <p className="mt-1 text-center text-[10px] text-[var(--text-muted)]">
            Microphone input is unavailable in this browser (no Web Speech Recognition API); type to chat anytime.
          </p>
        )}
          </>
        )}
      </GlassPanel>
    </div>
  );
};

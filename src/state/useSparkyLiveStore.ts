import { create } from 'zustand';
import { Diagnostic, WireEndpoint } from '@/parts/types';
import { MentorQuickFix } from '@/mentor/fixActions';
import { MentorCanvasHighlight } from '@/state/useSimulationStore';
import { ChatTurn } from '@/mentor/aiProvider';
import type { SparkyFaceId } from '@/components/sparky/sparkyFaces';

export type SparkyMood =
  | 'idle'
  | 'sitting'
  | 'low_battery'
  | 'walking'
  | 'playing'
  | 'sad'
  | 'happy'
  | 'bored'
  | 'doubtful'
  | 'jumping'
  | 'waving'
  | 'thinking'
  | 'talking'
  | 'curious'
  | 'worried'
  | 'celebrating'
  | 'fanning'
  | 'sleeping';

export type SparkySize = 'sm' | 'md' | 'lg';
export type SparkyGameType = 'resistor-quiz' | 'guess-current' | 'find-bug';
export type LiveCallState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'unsupported';

export const SPARKY_SIZE_PX: Record<SparkySize, number> = {
  sm: 84,
  md: 110,
  lg: 138,
};

export interface SparkyLiveSettings {
  visible: boolean;
  size: SparkySize;
  pushToTalkOnly: boolean;
  bargeInEnabled: boolean;
  menuOpen: boolean;
}

export interface SparkyGameStats {
  totalCorrect: number;
  currentStreak: number;
  bestStreak: number;
  quizChampionUnlocked: boolean;
}

const SPARKY_LIVE_STORAGE_KEY = 'circuitforge.sparky.live.v1';
const SPARKY_GAMES_STORAGE_KEY = 'circuitforge.sparky.games.v1';

const DEFAULT_SETTINGS: SparkyLiveSettings = {
  visible: true,
  size: 'md',
  pushToTalkOnly: false,
  bargeInEnabled: true,
  menuOpen: false,
};

const DEFAULT_GAME_STATS: SparkyGameStats = {
  totalCorrect: 0,
  currentStreak: 0,
  bestStreak: 0,
  quizChampionUnlocked: false,
};

function loadLiveSettings(): SparkyLiveSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return { ...DEFAULT_SETTINGS };
    const raw = window.localStorage.getItem(SPARKY_LIVE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SparkyLiveSettings>;
    return {
      visible: parsed.visible !== false,
      size: parsed.size === 'sm' || parsed.size === 'lg' ? parsed.size : 'md',
      pushToTalkOnly: Boolean(parsed.pushToTalkOnly),
      bargeInEnabled: parsed.bargeInEnabled !== false,
      menuOpen: false,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveLiveSettings(next: SparkyLiveSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      SPARKY_LIVE_STORAGE_KEY,
      JSON.stringify({
        visible: next.visible,
        size: next.size,
        pushToTalkOnly: next.pushToTalkOnly,
        bargeInEnabled: next.bargeInEnabled,
      })
    );
  } catch {
    // Ignore storage errors
  }
}

function loadGameStats(): SparkyGameStats {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return { ...DEFAULT_GAME_STATS };
    const raw = window.localStorage.getItem(SPARKY_GAMES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_STATS };
    const parsed = JSON.parse(raw) as Partial<SparkyGameStats>;
    return {
      totalCorrect: Number(parsed.totalCorrect) || 0,
      currentStreak: Number(parsed.currentStreak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      quizChampionUnlocked: Boolean(parsed.quizChampionUnlocked),
    };
  } catch {
    return { ...DEFAULT_GAME_STATS };
  }
}

function saveGameStats(stats: SparkyGameStats): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SPARKY_GAMES_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Pure hit-test geometry: ensures Sparky ONLY captures pointer clicks inside its
 * tight circular body hitbox, leaving all surrounding canvas/pins/buttons unobstructed.
 */
export function isPointInsideSparkyHitbox(
  pointerX: number,
  pointerY: number,
  centerX: number,
  centerY: number,
  size: SparkySize
): boolean {
  const radius = SPARKY_SIZE_PX[size] * 0.44;
  return Math.hypot(pointerX - centerX, pointerY - centerY) <= radius;
}

export interface SparkyTargetAnchor {
  partInstanceId?: string;
  pinRef?: WireEndpoint;
  wireId?: string;
  reason?: string;
}

interface SparkyLiveStoreState extends SparkyLiveSettings {
  mood: SparkyMood;
  faceOverride: SparkyFaceId | null;
  quotaLow: boolean;
  posX: number;
  posY: number;
  userPinnedPos: boolean;
  anchor: SparkyTargetAnchor | null;
  pointerHighlight: MentorCanvasHighlight | null;
  bubbleText: string | null;
  pendingFix: MentorQuickFix | null;
  pendingFixDiagnostic: Diagnostic | null;

  activeGame: SparkyGameType | null;
  gameStats: SparkyGameStats;

  callState: LiveCallState;
  callTranscript: string;
  callReplyText: string;
  callError: string | null;
  callHistory: ChatTurn[];

  setVisible: (visible: boolean) => void;
  setSize: (size: SparkySize) => void;
  setPushToTalkOnly: (ptt: boolean) => void;
  setBargeInEnabled: (bargeIn: boolean) => void;
  setMenuOpen: (open: boolean) => void;
  toggleMenu: () => void;

  setMood: (mood: SparkyMood) => void;
  setFaceOverride: (face: SparkyFaceId | null) => void;
  setQuotaLow: (low: boolean) => void;
  setPosition: (x: number, y: number, userPinned?: boolean) => void;
  resetAutoRoam: () => void;
  setAnchor: (anchor: SparkyTargetAnchor | null, highlight?: MentorCanvasHighlight | null) => void;
  setBubbleText: (text: string | null) => void;
  proposeFix: (diag: Diagnostic | null, fix: MentorQuickFix | null, highlight?: MentorCanvasHighlight | null) => void;
  confirmPendingFix: () => boolean;
  dismissPendingFix: () => void;

  startGame: (game: SparkyGameType | null) => void;
  recordGameAnswer: (correct: boolean) => { streak: number; justUnlockedChampion: boolean };

  setCallState: (callState: LiveCallState) => void;
  setCallTranscript: (callTranscript: string) => void;
  setCallReplyText: (callReplyText: string) => void;
  setCallError: (callError: string | null) => void;
  appendCallTurn: (userText: string, assistantText: string) => void;
  resetCallSession: () => void;
}

const initialSettings = loadLiveSettings();
const initialGames = loadGameStats();

function defaultRestingPos(): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 960, y: 520 };
  return {
    x: Math.max(120, window.innerWidth - 115),
    y: Math.max(150, window.innerHeight - 165),
  };
}

const rest0 = defaultRestingPos();

export const useSparkyLiveStore = create<SparkyLiveStoreState>((set, get) => ({
  ...initialSettings,
  mood: 'sitting',
  faceOverride: null,
  quotaLow: false,
  posX: rest0.x,
  posY: rest0.y,
  userPinnedPos: false,
  anchor: null,
  pointerHighlight: null,
  bubbleText: null,
  pendingFix: null,
  pendingFixDiagnostic: null,

  activeGame: null,
  gameStats: initialGames,

  callState: 'idle',
  callTranscript: '',
  callReplyText: '',
  callError: null,
  callHistory: [],

  setVisible: (visible) => {
    const next = { ...get(), visible };
    saveLiveSettings(next);
    set({ visible });
  },
  setSize: (size) => {
    const next = { ...get(), size };
    saveLiveSettings(next);
    set({ size });
  },
  setPushToTalkOnly: (pushToTalkOnly) => {
    const next = { ...get(), pushToTalkOnly };
    saveLiveSettings(next);
    set({ pushToTalkOnly });
  },
  setBargeInEnabled: (bargeInEnabled) => {
    const next = { ...get(), bargeInEnabled };
    saveLiveSettings(next);
    set({ bargeInEnabled });
  },
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  toggleMenu: () => set((s) => ({ menuOpen: !s.menuOpen })),

  setMood: (mood) => set({ mood }),
  setFaceOverride: (faceOverride) => set({ faceOverride }),
  setQuotaLow: (quotaLow) =>
    set((s) => ({
      quotaLow,
      mood: quotaLow ? 'low_battery' : s.mood === 'low_battery' ? 'sitting' : s.mood,
    })),
  setPosition: (posX, posY, userPinned = false) =>
    set((s) => ({
      posX,
      posY,
      userPinnedPos: userPinned ? true : s.userPinnedPos,
    })),
  resetAutoRoam: () => {
    const p = defaultRestingPos();
    set({ userPinnedPos: false, posX: p.x, posY: p.y, anchor: null, pointerHighlight: null });
  },
  setAnchor: (anchor, pointerHighlight = null) => set({ anchor, pointerHighlight }),
  setBubbleText: (bubbleText) => set({ bubbleText }),

  proposeFix: (pendingFixDiagnostic, pendingFix, pointerHighlight = null) =>
    set({
      pendingFixDiagnostic,
      pendingFix,
      pointerHighlight,
      mood: pendingFix ? 'worried' : get().mood,
    }),

  confirmPendingFix: () => {
    const fix = get().pendingFix;
    if (!fix) return false;
    const ok = fix.apply();
    set({
      pendingFix: null,
      pendingFixDiagnostic: null,
      pointerHighlight: null,
      mood: ok ? 'celebrating' : get().mood,
      bubbleText: ok ? `Fixed: ${fix.label.replace('Apply Fix: ', '')}! (Ctrl+Z to undo)` : null,
    });
    return ok;
  },

  dismissPendingFix: () =>
    set({
      pendingFix: null,
      pendingFixDiagnostic: null,
      pointerHighlight: null,
    }),

  startGame: (activeGame) =>
    set({
      activeGame,
      mood: activeGame ? 'curious' : 'happy',
      bubbleText: activeGame ? "Let's play! No rush — skip anytime." : null,
    }),

  recordGameAnswer: (correct) => {
    const cur = get().gameStats;
    const currentStreak = correct ? cur.currentStreak + 1 : 0;
    const bestStreak = Math.max(cur.bestStreak, currentStreak);
    const totalCorrect = cur.totalCorrect + (correct ? 1 : 0);
    const justUnlockedChampion = !cur.quizChampionUnlocked && currentStreak >= 3;
    const next: SparkyGameStats = {
      totalCorrect,
      currentStreak,
      bestStreak,
      quizChampionUnlocked: cur.quizChampionUnlocked || justUnlockedChampion,
    };
    saveGameStats(next);
    set({
      gameStats: next,
      mood: justUnlockedChampion ? 'celebrating' : correct ? 'happy' : 'curious',
      bubbleText: justUnlockedChampion
        ? '3-in-a-row! You earned Sparky Quiz Champ!'
        : correct
        ? 'Spot on! Nicely solved!'
        : 'Close! Take another swing or skip anytime.',
    });
    return { streak: currentStreak, justUnlockedChampion };
  },

  setCallState: (callState) => set({ callState }),
  setCallTranscript: (callTranscript) => set({ callTranscript }),
  setCallReplyText: (callReplyText) => set({ callReplyText }),
  setCallError: (callError) => set({ callError }),
  appendCallTurn: (userText, assistantText) =>
    set((s) => ({
      callHistory: [
        ...s.callHistory.slice(-10),
        { role: 'user', text: userText },
        { role: 'assistant', text: assistantText },
      ],
    })),
  resetCallSession: () =>
    set({
      callState: 'idle',
      callTranscript: '',
      callReplyText: '',
      callError: null,
    }),
}));

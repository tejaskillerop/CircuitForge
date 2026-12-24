import { create } from 'zustand';
import {
  BadgeId,
  BadgeProgressState,
  evaluateBadgeProgress,
  getStudentLevel,
  StudentLevel,
} from '@/badges/badgeEngine';
import { getCircuitMentorSnapshot, subscribeMentorSnapshot } from '@/mentor/mentorHook';

const BADGE_STORAGE_KEY = 'circuitforge.badges.v1';

const DEFAULT_BADGE_STATE: BadgeProgressState = {
  studentName: 'ECE Explorer',
  earned: {},
  sawShortHazard: false,
};

function loadBadgeState(): BadgeProgressState {
  try {
    const raw = localStorage.getItem(BADGE_STORAGE_KEY);
    if (!raw) return DEFAULT_BADGE_STATE;
    const parsed = JSON.parse(raw) as Partial<BadgeProgressState>;
    return {
      studentName:
        typeof parsed.studentName === 'string' && parsed.studentName.trim()
          ? parsed.studentName
          : DEFAULT_BADGE_STATE.studentName,
      earned: parsed.earned && typeof parsed.earned === 'object' ? parsed.earned : {},
      sawShortHazard: Boolean(parsed.sawShortHazard),
    };
  } catch {
    return DEFAULT_BADGE_STATE;
  }
}

function saveBadgeState(state: BadgeProgressState): void {
  try {
    localStorage.setItem(BADGE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

interface BadgeStoreState extends BadgeProgressState {
  isProfileOpen: boolean;
  recentBadgeToast: BadgeId | null;
  level: StudentLevel;
  earnedCount: number;

  setProfileOpen: (open: boolean) => void;
  setStudentName: (name: string) => void;
  dismissToast: () => void;
  resetBadges: () => void;
  evaluateNow: () => void;
}

const initial = typeof window !== 'undefined' ? loadBadgeState() : DEFAULT_BADGE_STATE;
const initialCount = Object.keys(initial.earned).length;

export const useBadgeStore = create<BadgeStoreState>((set, get) => ({
  ...initial,
  isProfileOpen: false,
  recentBadgeToast: null,
  level: getStudentLevel(initialCount),
  earnedCount: initialCount,

  setProfileOpen: (isProfileOpen) => set({ isProfileOpen }),

  setStudentName: (studentName) => {
    const next: BadgeProgressState = {
      studentName: studentName || 'ECE Explorer',
      earned: get().earned,
      sawShortHazard: get().sawShortHazard,
    };
    saveBadgeState(next);
    set({ studentName: next.studentName });
  },

  dismissToast: () => set({ recentBadgeToast: null }),

  resetBadges: () => {
    const fresh: BadgeProgressState = {
      studentName: get().studentName,
      earned: {},
      sawShortHazard: false,
    };
    saveBadgeState(fresh);
    set({
      ...fresh,
      earnedCount: 0,
      level: 'Beginner',
      recentBadgeToast: null,
    });
  },

  evaluateNow: () => {
    const cur = get();
    const prev: BadgeProgressState = {
      studentName: cur.studentName,
      earned: cur.earned,
      sawShortHazard: cur.sawShortHazard,
    };
    const { nextState, newlyEarned } = evaluateBadgeProgress(
      getCircuitMentorSnapshot(),
      prev
    );
    if (
      newlyEarned.length > 0 ||
      nextState.sawShortHazard !== cur.sawShortHazard
    ) {
      saveBadgeState(nextState);
      const count = Object.keys(nextState.earned).length;
      set({
        ...nextState,
        earnedCount: count,
        level: getStudentLevel(count),
        recentBadgeToast: newlyEarned[0] ?? cur.recentBadgeToast,
      });
    }
  },
}));

if (typeof window !== 'undefined') {
  subscribeMentorSnapshot(() => {
    useBadgeStore.getState().evaluateNow();
  });
}

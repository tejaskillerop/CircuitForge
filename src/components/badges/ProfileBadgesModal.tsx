import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Award, Check, Cpu, Gauge, Rocket, RotateCcw, ShieldCheck, X, Zap } from 'lucide-react';
import { BADGE_DEFINITIONS, BadgeDefinition } from '@/badges/badgeEngine';
import { useBadgeStore } from '@/state/useBadgeStore';
import { GlassCircleButton, GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

function BadgeIcon({ iconKey, unlocked }: { iconKey: BadgeDefinition['iconKey']; unlocked: boolean }) {
  const cls = `h-4 w-4 ${unlocked ? 'text-white' : 'text-[var(--text-muted)]'}`;
  switch (iconKey) {
    case 'zap':
      return <Zap className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'cpu':
      return <Cpu className={cls} />;
    case 'gauge':
      return <Gauge className={cls} />;
    case 'rocket':
      return <Rocket className={cls} />;
  }
}

/**
 * Frosted glass Profile & Badges card modeled closely after the reference profile card
 * with translucent glass layers, thin specular border, level pill tags, and round glass icons.
 */
export const ProfileBadgesModal: React.FC = () => {
  const isOpen = useBadgeStore((s) => s.isProfileOpen);
  const setOpen = useBadgeStore((s) => s.setProfileOpen);
  const studentName = useBadgeStore((s) => s.studentName);
  const setStudentName = useBadgeStore((s) => s.setStudentName);
  const earned = useBadgeStore((s) => s.earned);
  const earnedCount = useBadgeStore((s) => s.earnedCount);
  const level = useBadgeStore((s) => s.level);
  const resetBadges = useBadgeStore((s) => s.resetBadges);

  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, setOpen]);

  if (!isOpen) return null;

  const progressPct = Math.round((earnedCount / BADGE_DEFINITIONS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
        <GlassPanel
          ariaLabel="Student Profile and Badges"
          className="overflow-hidden p-6"
        >
          {/* Top actions */}
          <div className="mb-4 flex items-center justify-between">
            <span className="rounded-full border border-white/40 bg-white/25 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Maker Profile
            </span>
            <div className="flex items-center gap-2">
              <GlassCircleButton
                label="Reset badge progress"
                onClick={resetBadges}
                title="Reset badge progress"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </GlassCircleButton>
              <GlassCircleButton label="Close profile card" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </GlassCircleButton>
            </div>
          </div>

          {/* Profile Header matching the frosted glass profile card reference */}
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-white/75 text-white shadow-lg"
              style={{
                background: 'var(--accent-gradient)',
                boxShadow: 'var(--accent-glow)',
              }}
            >
              <Award className="h-8 w-8" />
            </div>

            <div className="min-w-0 flex-1">
              {editing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setEditing(false);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={studentName}
                    autoFocus
                    aria-label="Student name"
                    onChange={(e) => setStudentName(e.target.value)}
                    onBlur={() => setEditing(false)}
                    className="glass-focus w-full rounded-full border border-white/40 bg-white/30 px-3 py-1 text-sm font-semibold text-[var(--text-primary)]"
                  />
                  <GlassCircleButton type="submit" label="Save student name" className="h-7 w-7">
                    <Check className="h-3.5 w-3.5" />
                  </GlassCircleButton>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="text-left text-xl font-light tracking-tight text-[var(--text-primary)] hover:underline"
                  title="Click to edit your name"
                >
                  {studentName}
                </button>
              )}

              {/* Student Level Pill Tags */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {(['Beginner', 'Builder', 'Maker'] as const).map((tier) => {
                  const active = tier === level;
                  return (
                    <span
                      key={tier}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        active
                          ? 'glass-accent-btn'
                          : 'border border-white/35 bg-white/20 text-[var(--text-secondary)]'
                      }`}
                    >
                      {tier}
                    </span>
                  );
                })}
                <span className="ml-auto font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
                  {earnedCount}/{BADGE_DEFINITIONS.length}
                </span>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progressPct}%`,
                  background: 'var(--accent-gradient)',
                }}
              />
            </div>
          </div>

          {/* Badges List */}
          <div className="glass-scroll mt-5 max-h-[290px] space-y-2.5 overflow-y-auto pr-1">
            {BADGE_DEFINITIONS.map((badge) => {
              const unlockedAt = earned[badge.id];
              const unlocked = Boolean(unlockedAt);
              return (
                <div
                  key={badge.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                    unlocked
                      ? 'border-orange-400/50 bg-white/35 dark:bg-white/10'
                      : 'border-white/20 bg-white/10 opacity-70'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                      unlocked
                        ? 'border-white/70 shadow-md'
                        : 'border-white/30 bg-white/15'
                    }`}
                    style={unlocked ? { background: 'var(--accent-gradient)' } : undefined}
                  >
                    <BadgeIcon iconKey={badge.iconKey} unlocked={unlocked} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {badge.title}
                      </span>
                      {unlocked && (
                        <span className="rounded-full bg-teal-500/20 px-2 py-0.5 text-[10px] font-semibold text-teal-900 dark:text-teal-200">
                          Earned
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                      {badge.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex justify-end">
            <GlassPillButton onClick={() => setOpen(false)}>Close</GlassPillButton>
          </div>
        </GlassPanel>
      </div>
    </div>
  );
};

export const BadgeUnlockToast: React.FC = () => {
  const recentId = useBadgeStore((s) => s.recentBadgeToast);
  const dismiss = useBadgeStore((s) => s.dismissToast);
  const setProfileOpen = useBadgeStore((s) => s.setProfileOpen);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!recentId) return;
    const timer = setTimeout(dismiss, 4500);
    return () => clearTimeout(timer);
  }, [recentId, dismiss]);

  if (!recentId) return null;
  const badge = BADGE_DEFINITIONS.find((b) => b.id === recentId);
  if (!badge) return null;

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: -14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="fixed left-1/2 top-20 z-50 -translate-x-1/2"
    >
      <button
        type="button"
        onClick={() => {
          dismiss();
          setProfileOpen(true);
        }}
        className="glass-pill flex items-center gap-2.5 px-4 py-2 text-xs shadow-xl"
      >
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full text-white"
          style={{ background: 'var(--accent-gradient)' }}
        >
          <Award className="h-3.5 w-3.5" />
        </span>
        <span className="font-semibold text-[var(--text-primary)]">
          Badge Unlocked: {badge.title}!
        </span>
      </button>
    </motion.div>
  );
};

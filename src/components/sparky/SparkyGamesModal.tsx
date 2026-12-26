import React, { useMemo, useState } from 'react';
import { Award, Cpu, Flame, HelpCircle, RefreshCw, SkipForward, Trophy, X } from 'lucide-react';
import { formatResistanceLabel } from '@/parts/definitions/resistor';
import {
  BugHuntQuestion,
  CurrentGuessQuestion,
  generateBugHuntQuestion,
  generateCurrentGuessQuestion,
  generateResistorQuizQuestion,
  ResistorQuizQuestion,
} from '@/mentor/sparkyGames';
import { sparkyVoice } from '@/mentor/voiceEngine';
import { SparkyGameType, useSparkyLiveStore } from '@/state/useSparkyLiveStore';
import { GlassPanel, GlassPillButton } from '@/components/glass/GlassPrimitives';

/**
 * Interactive, skippable mini-games panel hosted by Sparky.
 * Never interrupts canvas editing or wiring.
 */
export const SparkyGamesModal: React.FC = () => {
  const activeGame = useSparkyLiveStore((s) => s.activeGame);
  const gameStats = useSparkyLiveStore((s) => s.gameStats);
  const startGame = useSparkyLiveStore((s) => s.startGame);
  const recordGameAnswer = useSparkyLiveStore((s) => s.recordGameAnswer);

  const [roundNonce, setRoundNonce] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const resistorQ: ResistorQuizQuestion = useMemo(
    () => generateResistorQuizQuestion(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roundNonce]
  );
  const currentQ: CurrentGuessQuestion = useMemo(
    () => generateCurrentGuessQuestion(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roundNonce]
  );
  const bugQ: BugHuntQuestion = useMemo(
    () => generateBugHuntQuestion(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roundNonce]
  );

  if (!activeGame) return null;

  const switchMode = (next: SparkyGameType) => {
    setSelectedIndex(null);
    setRoundNonce((n) => n + 1);
    startGame(next);
  };

  const nextRound = () => {
    setSelectedIndex(null);
    setRoundNonce((n) => n + 1);
  };

  const handleChoose = (idx: number, correctIndex: number, explanation: string) => {
    if (selectedIndex !== null) return;
    setSelectedIndex(idx);
    const isCorrect = idx === correctIndex;
    const result = recordGameAnswer(isCorrect);
    if (result.justUnlockedChampion) {
      sparkyVoice.speak('Three in a row! You unlocked the Sparky Quiz Champ badge!', {
        category: 'proactive-cheer',
      });
    } else if (isCorrect) {
      sparkyVoice.speak('Nice work! ' + explanation, {
        category: 'proactive-cheer',
      });
    }
  };

  const tabs: Array<{ id: SparkyGameType; label: string; icon: React.ReactNode }> = [
    { id: 'resistor-quiz', label: 'Resistor Colors', icon: <Flame className="h-3.5 w-3.5" /> },
    { id: 'guess-current', label: 'Guess Current', icon: <Cpu className="h-3.5 w-3.5" /> },
    { id: 'find-bug', label: 'Find the Bug', icon: <HelpCircle className="h-3.5 w-3.5" /> },
  ];

  const activeCorrectIndex =
    activeGame === 'resistor-quiz'
      ? resistorQ.correctIndex
      : activeGame === 'guess-current'
      ? currentQ.correctIndex
      : bugQ.correctIndex;

  const activeExplanation =
    activeGame === 'resistor-quiz'
      ? resistorQ.explanation
      : activeGame === 'guess-current'
      ? currentQ.explanation
      : bugQ.explanation;

  return (
    <div
      className="pointer-events-none fixed left-1/2 top-20 z-40 w-[min(94vw,440px)] -translate-x-1/2"
      data-testid="sparky-games-modal"
    >
      <GlassPanel ariaLabel="Sparky Mini-Games" className="pointer-events-auto rounded-[24px] p-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-orange-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Sparky Mini-Games</h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-900/10 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 dark:bg-white/10 dark:text-amber-200">
              Streak: {gameStats.currentStreak} (Best {gameStats.bestStreak})
            </span>
            <button
              type="button"
              onClick={() => startGame(null)}
              aria-label="Close mini-game"
              className="rounded-full p-1 text-slate-600 transition hover:bg-slate-900/10 hover:text-slate-900 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Quiz Champ badge banner */}
        {gameStats.quizChampionUnlocked && (
          <div className="mt-2 flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/20 px-3 py-1.5 text-[11px] font-medium text-amber-950 dark:text-amber-100">
            <Award className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
            <span>Badge Earned: Sparky Quiz Champ (3+ streak!)</span>
          </div>
        )}

        {/* Mode Tabs */}
        <div className="mt-3 flex gap-1.5">
          {tabs.map((tab) => (
            <GlassPillButton
              key={tab.id}
              active={activeGame === tab.id}
              onClick={() => switchMode(tab.id)}
              className="flex-1 justify-center px-2 py-1 text-[11px]"
            >
              {tab.icon}
              <span>{tab.label}</span>
            </GlassPillButton>
          ))}
        </div>

        {/* Question Body inside high-contrast slate stage */}
        <div className="mt-3 rounded-2xl border border-white/15 bg-slate-900/85 p-3.5 text-white">
          {activeGame === 'resistor-quiz' && (
            <div>
              <p className="text-xs text-slate-200">What resistance does this 4-band resistor have?</p>
              <div className="my-3 flex items-center justify-center">
                <svg width="210" height="58" viewBox="0 0 210 58" aria-label="Quiz resistor bands">
                  <line x1="8" y1="29" x2="45" y2="29" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
                  <line x1="165" y1="29" x2="202" y2="29" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
                  <rect x="44" y="13" width="122" height="32" rx="12" fill="#e5c89b" stroke="#0f172a" strokeWidth="2.5" />
                  {resistorQ.bands.map((band, idx) => {
                    const x = idx === 3 ? 142 : 62 + idx * 22;
                    return (
                      <rect
                        key={band.role + idx}
                        x={x}
                        y="14.5"
                        width="10"
                        height="29"
                        fill={band.hex}
                        stroke="rgba(0,0,0,0.3)"
                        strokeWidth="0.6"
                      />
                    );
                  })}
                </svg>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {resistorQ.options.map((ohms, i) => {
                  const chosen = selectedIndex === i;
                  const right = selectedIndex !== null && i === resistorQ.correctIndex;
                  return (
                    <button
                      key={ohms}
                      type="button"
                      onClick={() => handleChoose(i, resistorQ.correctIndex, resistorQ.explanation)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        right
                          ? 'border-emerald-400 bg-emerald-500/30 text-emerald-100'
                          : chosen
                          ? 'border-rose-400 bg-rose-500/30 text-rose-100'
                          : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {formatResistanceLabel(ohms)} ±5%
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeGame === 'guess-current' && (
            <div>
              <p className="text-xs font-medium text-white">
                Supply: <span className="text-orange-300">{currentQ.supplyV}V</span> ·{' '}
                {currentQ.ledColor === 'None'
                  ? 'No LED'
                  : `${currentQ.ledColor} LED (Vf ≈ ${currentQ.ledVf}V)`}{' '}
                · Resistor:{' '}
                <span className="text-orange-300">{formatResistanceLabel(currentQ.resistorOhms)}</span>
              </p>
              <p className="mt-1 text-[11px] text-slate-300">
                Use Ohm&apos;s Law (I = V / R). About how much current flows?
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {currentQ.options.map((ma, i) => {
                  const chosen = selectedIndex === i;
                  const right = selectedIndex !== null && i === currentQ.correctIndex;
                  return (
                    <button
                      key={`${ma}-${i}`}
                      type="button"
                      onClick={() => handleChoose(i, currentQ.correctIndex, currentQ.explanation)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        right
                          ? 'border-emerald-400 bg-emerald-500/30 text-emerald-100'
                          : chosen
                          ? 'border-rose-400 bg-rose-500/30 text-rose-100'
                          : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {ma} mA
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeGame === 'find-bug' && (
            <div>
              <p className="text-xs font-semibold text-orange-300">{bugQ.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-100">{bugQ.scenario}</p>
              <div className="mt-3 space-y-1.5">
                {bugQ.options.map((opt, i) => {
                  const chosen = selectedIndex === i;
                  const right = selectedIndex !== null && i === bugQ.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleChoose(i, bugQ.correctIndex, bugQ.explanation)}
                      className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition ${
                        right
                          ? 'border-emerald-400 bg-emerald-500/30 text-emerald-100'
                          : chosen
                          ? 'border-rose-400 bg-rose-500/30 text-rose-100'
                          : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedIndex !== null && (
            <div className="mt-3 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-[11px] text-slate-100">
              <span className="font-semibold text-orange-300">
                {selectedIndex === activeCorrectIndex ? 'Correct! ' : 'Not quite: '}
              </span>
              {activeExplanation}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <GlassPillButton onClick={nextRound} className="px-3 py-1 text-[11px]">
            {selectedIndex === null ? (
              <>
                <SkipForward className="h-3.5 w-3.5" />
                <span>Skip Question</span>
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Next Challenge</span>
              </>
            )}
          </GlassPillButton>

          <button
            type="button"
            onClick={() => startGame(null)}
            className="text-xs font-medium text-slate-700 underline decoration-dotted hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
          >
            Back to Building
          </button>
        </div>
      </GlassPanel>
    </div>
  );
};

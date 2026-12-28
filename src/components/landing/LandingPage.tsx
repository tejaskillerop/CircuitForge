import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  Github,
  Play,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BACKDROP_THEMES } from '@/app/themes';
import { MAJOR_EXAMPLES, MINOR_EXAMPLES, StarterExample } from '@/examples';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import { Sparky2DLite } from '@/components/sparky/Sparky2DLite';

const GITHUB_REPO_URL = 'https://github.com/tejaskillerop/CircuitForge';

const FEATURED_EXAMPLE_IDS = [
  'blinking-led',
  'button-led',
  'potentiometer-dimmer',
  'fever-temp-alarm',
  'parking-sonar',
];

export const LandingPage: React.FC = () => {
  const backdropId = useCircuitStore((s) => s.backdrop);
  const loadProject = useCircuitStore((s) => s.loadProject);
  const resetViewport = useCircuitStore((s) => s.resetViewport);
  const setSerialOpen = useSimulationStore((s) => s.setSerialOpen);
  const compileAndUpload = useSimulationStore((s) => s.compileAndUpload);

  const liteMode = useUiStore((s) => s.liteMode);
  const autoLiteActive = useUiStore((s) => s.autoLiteActive);
  const enterWorkspace = useUiStore((s) => s.enterWorkspace);
  const setGalleryOpen = useUiStore((s) => s.setGalleryOpen);

  const [skipNextTime, setSkipNextTime] = useState(true);

  const theme = BACKDROP_THEMES[backdropId];
  const isLiteEffective = liteMode === 'on' || (liteMode === 'auto' && autoLiteActive);

  const allExamples = [...MINOR_EXAMPLES, ...MAJOR_EXAMPLES];
  const featuredExamples = FEATURED_EXAMPLE_IDS
    .map((id) => allExamples.find((ex) => ex.id === id))
    .filter((ex): ex is StarterExample => Boolean(ex));

  const handleStartBuilding = () => {
    enterWorkspace(skipNextTime);
  };

  const handleLaunchExample = (ex: StarterExample) => {
    loadProject(ex.project, false);
    resetViewport();
    setSerialOpen(Boolean(ex.openSerialOnLoad));
    enterWorkspace(skipNextTime);
    setTimeout(() => {
      compileAndUpload(true);
    }, 0);
  };

  return (
    <div
      data-testid="landing-page"
      data-theme={theme.isDark ? 'dark' : 'light'}
      data-backdrop={theme.id}
      data-lite={isLiteEffective ? 'true' : 'false'}
      className={`${theme.isDark ? 'dark ' : ''}glass-scroll relative flex min-h-screen w-screen flex-col overflow-y-auto px-4 py-6 sm:px-8 sm:py-8`}
      style={{ background: theme.backgroundStyle, ...(theme.cssVars as React.CSSProperties) }}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        {/* Top Navigation Bar */}
        <header className="glass-pill flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full text-white shadow-md"
              style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--accent-glow)' }}
            >
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                CircuitForge
              </span>
              <span className="ml-2 rounded-full border border-white/25 bg-white/15 px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                Open Source ECE Lab
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="landing-github-link"
              className="glass-pill glass-focus flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-white/20"
            >
              <Github className="h-3.5 w-3.5" />
              GitHub Repo
            </a>
            <button
              type="button"
              onClick={handleStartBuilding}
              className="glass-accent-btn glass-focus flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
            >
              Open Workbench
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* Hero Section: Summary + Animated SVG Circuit Demo + Sparky Mascot */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="glass-panel flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-orange-900 dark:text-orange-200">
                <Zap className="h-3.5 w-3.5" />
                Browser-Native DC Solver + Arduino Simulator
              </span>

              <h1 className="mt-4 text-3xl font-light tracking-tight text-[var(--text-primary)] sm:text-4xl">
                Design, wire &amp; test real electronics right in your browser.
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                CircuitForge is an open-source hardware lab built for ECE students — combining real
                Ohm&apos;s &amp; Kirchhoff&apos;s circuit physics, live Arduino execution via{' '}
                <code className="font-mono text-xs">avr8js</code>, 169+ datasheet-verified parts,
                breadboards, and Sparky, an interactive electronics mentor.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-testid="landing-start-btn"
                  onClick={handleStartBuilding}
                  className="glass-accent-btn glass-focus flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold shadow-lg transition hover:scale-[1.02]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Start Building
                </button>

                <button
                  type="button"
                  onClick={() => {
                    enterWorkspace(skipNextTime);
                    setGalleryOpen(true);
                  }}
                  className="glass-pill glass-focus px-5 py-3 text-xs font-medium text-[var(--text-primary)] hover:bg-white/20"
                >
                  Browse Full Gallery
                </button>
              </div>

              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={skipNextTime}
                  onChange={(e) => setSkipNextTime(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-orange-500"
                />
                Skip welcome page on future visits (go straight to workspace)
              </label>
            </div>

            {/* Sparky Mascot Greeting */}
            <div className="mt-6 flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 p-3.5">
              <div className="shrink-0" data-testid="landing-sparky-mascot">
                <Sparky2DLite
                  mood="waving"
                  sizePx={80}
                  reducedMotion={isLiteEffective}
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-orange-800 dark:text-orange-300">Sparky — Electronics Mentor</div>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  &ldquo;Hi! Tell me a project idea, probe pins with the multimeter, or try a
                  one-click starter below. I&apos;ll catch short circuits before your real parts do!&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Short Lightweight Animated Circuit Demo */}
          <div
            data-testid="landing-animated-demo"
            className="glass-panel flex flex-col justify-between p-5 sm:p-6 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Live Physics Demo
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-900 dark:text-emerald-300">
                21.2 mA • Safe
              </span>
            </div>

            <div className="my-4 rounded-2xl border border-white/15 bg-slate-950/70 p-4">
              <svg viewBox="0 0 360 190" className="w-full" role="img" aria-label="Animated 9V battery, 330 ohm resistor, and glowing red LED demo">
                <defs>
                  <radialGradient id="landingLedGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ff4d4d" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#ff4d4d" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Circuit loop wire path */}
                <path
                  d="M 70 70 L 145 70 M 225 70 L 285 70 L 285 140 L 70 140 L 70 118"
                  fill="none"
                  stroke="#ff7a3d"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Animated current pulses along loop (disabled in reduced-motion / Lite mode) */}
                <path
                  d="M 70 70 L 285 70 L 285 140 L 70 140 Z"
                  fill="none"
                  stroke="#fde047"
                  strokeWidth="2.5"
                  strokeDasharray="6 18"
                  strokeLinecap="round"
                  opacity={isLiteEffective ? 0.45 : 0.9}
                >
                  {!isLiteEffective && (
                    <animate
                      attributeName="stroke-dashoffset"
                      from="24"
                      to="0"
                      dur="0.85s"
                      repeatCount="indefinite"
                    />
                  )}
                </path>

                {/* 9V Battery */}
                <rect x="34" y="64" width="46" height="60" rx="8" fill="#273244" stroke="#0f172a" strokeWidth="2.5" />
                <rect x="44" y="58" width="10" height="7" rx="2" fill="#f97316" />
                <text x="57" y="96" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="monospace">
                  9V
                </text>

                {/* 330 Ohm Resistor with real Orange-Orange-Brown-Gold bands */}
                <rect x="145" y="58" width="80" height="24" rx="10" fill="#d6b48a" stroke="#1e293b" strokeWidth="2" />
                <rect x="160" y="59" width="7" height="22" fill="#f97316" />
                <rect x="174" y="59" width="7" height="22" fill="#f97316" />
                <rect x="188" y="59" width="7" height="22" fill="#78350f" />
                <rect x="206" y="59" width="6" height="22" fill="#eab308" />
                <text x="185" y="102" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily="monospace">
                  330 Ω • 148 mW
                </text>

                {/* Glowing Red LED */}
                <circle cx="285" cy="96" r="34" fill="url(#landingLedGlow)">
                  {!isLiteEffective && (
                    <animate attributeName="opacity" values="0.65;1;0.65" dur="1.4s" repeatCount="indefinite" />
                  )}
                </circle>
                <path d="M 271 104 A 14 14 0 1 1 299 104 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="2" />
                <text x="285" y="160" textAnchor="middle" fill="#fca5a5" fontSize="10" fontFamily="monospace">
                  Vf = 2.0V • 21.2 mA
                </text>
              </svg>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)]">
              Ohm&apos;s Law: I = (9.0V - 2.0V) / 330Ω = <strong className="text-orange-800 dark:text-orange-300">21.2 mA</strong>
            </div>
          </div>
        </section>

        {/* Core Features Grid */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <Zap className="h-4 w-4 text-orange-300" />,
              title: 'Real Circuit Physics',
              desc: 'MNA solver modeling Ohm’s & Kirchhoff’s laws, LED forward drops, and battery internal sag.',
            },
            {
              icon: <Cpu className="h-4 w-4 text-sky-300" />,
              title: 'Arduino + 169 Parts',
              desc: 'In-browser avr8js execution, live resistor color bands, real headers, and breadboards.',
            },
            {
              icon: <Activity className="h-4 w-4 text-emerald-300" />,
              title: 'Sensors & Probing',
              desc: 'Interactive environment sliders, virtual multimeter, 2-channel scope, and smart pin checks.',
            },
            {
              icon: <Sparkles className="h-4 w-4 text-amber-300" />,
              title: 'Sparky Mentor & Lite Mode',
              desc: 'Guided project building, voice Q&A, plus automatic Lite mode for older student laptops.',
            },
          ].map((feat) => (
            <div key={feat.title} className="glass-panel p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                {feat.icon}
                {feat.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {feat.desc}
              </p>
            </div>
          ))}
        </section>

        {/* One-Click Example Projects */}
        <section className="glass-panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Try a One-Click Starter Project
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Opens directly in the workbench ready to simulate immediately
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {featuredExamples.map((ex) => (
              <button
                key={ex.id}
                type="button"
                data-testid={`landing-example-${ex.id}`}
                onClick={() => handleLaunchExample(ex)}
                className="glass-focus flex flex-col justify-between rounded-2xl border border-white/25 bg-white/10 p-3.5 text-left transition hover:border-orange-400/60 hover:bg-white/20"
              >
                <div>
                  <span className="rounded-full border border-white/20 bg-white/15 px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                    {ex.categoryTag}
                  </span>
                  <div className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                    {ex.title}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                    {ex.subtitle}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-orange-800 dark:text-orange-300">
                  <Play className="h-3 w-3" /> Open &amp; Run
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Privacy Note */}
        <footer
          data-testid="landing-privacy-note"
          className="glass-pill flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs text-[var(--text-secondary)]"
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>Privacy First:</strong> Zero user accounts or tracking. All circuits, sketches,
              and local keys stay strictly in your browser; circuit snapshots are sent to Sparky AI
              only when you send a message.
            </span>
          </span>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[11px] font-semibold text-orange-800 dark:text-orange-300 hover:underline"
          >
            MIT Open Source on GitHub
          </a>
        </footer>
      </div>
    </div>
  );
};

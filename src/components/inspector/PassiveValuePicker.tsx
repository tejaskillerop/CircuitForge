import React, { useEffect, useState } from 'react';
import {
  E12_VALUES,
  E24_VALUES,
  formatResistanceLabel,
  getResistorBandDetails,
  parseResistanceNotation,
} from '@/parts/definitions/resistor';
import { formatCapacitorEiaCode } from '@/parts/definitions/capacitor';
import { formatCapacitanceNfLabel } from '@/parts/definitions/ceramicCapacitor';

interface ResistorPickerProps {
  resistance: number;
  tolerancePct: number;
  bandCount: 4 | 5;
  onChange: (patch: Record<string, unknown>) => void;
}

const DECADES = [
  { label: '1Ω', mult: 1 },
  { label: '10Ω', mult: 10 },
  { label: '100Ω', mult: 100 },
  { label: '1kΩ', mult: 1_000 },
  { label: '10kΩ', mult: 10_000 },
  { label: '100kΩ', mult: 100_000 },
  { label: '1MΩ', mult: 1_000_000 },
];

export const ResistorValuePicker: React.FC<ResistorPickerProps> = ({
  resistance,
  tolerancePct,
  bandCount,
  onChange,
}) => {
  const [series, setSeries] = useState<'E12' | 'E24'>('E12');
  const [decadeMult, setDecadeMult] = useState<number>(() => {
    if (resistance >= 1_000_000) return 1_000_000;
    if (resistance >= 100_000) return 100_000;
    if (resistance >= 10_000) return 10_000;
    if (resistance >= 1_000) return 1_000;
    if (resistance >= 100) return 100;
    if (resistance >= 10) return 10;
    return 1;
  });
  const [notationText, setNotationText] = useState<string>(() =>
    formatResistanceLabel(resistance).replace('Ω', '')
  );
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    setNotationText(formatResistanceLabel(resistance).replace('Ω', ''));
    setParseError(null);
  }, [resistance]);

  const bands = getResistorBandDetails(resistance, tolerancePct, bandCount);
  const seriesValues = series === 'E12' ? E12_VALUES : E24_VALUES;

  const commitNotation = () => {
    const parsed = parseResistanceNotation(notationText);
    if (parsed === null || parsed < 0.1 || parsed > 100_000_000) {
      setParseError('Enter a value like 330, 4.7k, or 2M2');
      return;
    }
    setParseError(null);
    onChange({ resistance: parsed });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-white/25 bg-white/10 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Resistor Value & IEC 60062 Code
        </span>
        <div className="flex rounded-full border border-white/25 bg-black/20 p-0.5 text-[10px]">
          {([4, 5] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() =>
                onChange({
                  bandCount: b,
                  tolerancePct: b === 5 && tolerancePct > 2 ? 1 : tolerancePct,
                })
              }
              className={`rounded-full px-2 py-0.5 font-mono transition ${
                bandCount === b
                  ? 'glass-accent-btn font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {b}-Band
            </button>
          ))}
        </div>
      </div>

      {/* Text Value Notation Field + Readout */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          aria-label="Resistance notation (e.g. 330, 4.7k, 2M2)"
          value={notationText}
          onChange={(e) => {
            setNotationText(e.target.value);
            const live = parseResistanceNotation(e.target.value);
            if (live !== null && live >= 0.1 && live <= 100_000_000) {
              setParseError(null);
              onChange({ resistance: live });
            }
          }}
          onBlur={commitNotation}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitNotation();
            }
          }}
          placeholder="330, 4.7k, 2M2"
          className="glass-focus min-w-0 flex-1 rounded-xl border border-white/35 bg-white/20 px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
        />
        <div className="shrink-0 rounded-xl border border-slate-800/60 bg-slate-900 px-2.5 py-1.5 text-right font-mono text-[11px] font-semibold text-orange-300 shadow-sm">
          {formatResistanceLabel(resistance)} ±{tolerancePct}%
        </div>
      </div>
      {parseError && (
        <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300">{parseError}</p>
      )}

      {/* Color Code Diagram Beside Preferred Values */}
      <div className="rounded-xl border border-slate-800/70 bg-slate-900 p-2.5 text-slate-100 shadow-sm">
        <div className="flex items-center gap-2.5">
          {/* Interactive SVG Color Code Diagram */}
          <svg viewBox="0 0 116 42" className="h-11 w-24 shrink-0" aria-label="Resistor color code diagram">
            <line x1="2" y1="21" x2="22" y2="21" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
            <line x1="94" y1="21" x2="114" y2="21" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
            <path
              d="M 20 8 L 32 8 L 36 11 L 80 11 L 84 8 L 96 8 L 96 34 L 84 34 L 80 31 L 36 31 L 32 34 L 20 34 Z"
              fill={bandCount === 5 ? '#5b8fb9' : '#d5be9c'}
              stroke="#0b0e14"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {bands.map((b, idx) => {
              const xPositions =
                bands.length === 5
                  ? [27, 39, 48, 57, 83]
                  : [28, 42, 55, 83];
              const isEndCap = idx === 0 || idx === bands.length - 1;
              return (
                <rect
                  key={`${b.role}-${idx}`}
                  x={xPositions[idx]}
                  y={isEndCap ? 9 : 11.5}
                  width={bands.length === 5 ? 5.2 : 6}
                  height={isEndCap ? 24 : 19}
                  fill={b.hex}
                  stroke="#0b0e14"
                  strokeWidth="1"
                />
              );
            })}
          </svg>

          {/* Band Legend */}
          <div className="min-w-0 flex-1 space-y-0.5 text-[10px]">
            {bands.map((b, idx) => (
              <div key={`${b.role}-${idx}`} className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-slate-100">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm border border-white/30"
                    style={{ backgroundColor: b.hex }}
                  />
                  <span className="font-semibold text-white">{b.colorName}</span>
                </span>
                <span className="shrink-0 font-mono text-[9.5px] font-semibold text-amber-300">
                  {b.meaning}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* E12 / E24 Series Picker */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1">
            {(['E12', 'E24'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSeries(s)}
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] transition ${
                  series === s
                    ? 'glass-accent-btn font-semibold'
                    : 'border border-white/25 bg-white/10 text-[var(--text-secondary)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-0.5">
            {DECADES.map((d) => (
              <button
                key={d.mult}
                type="button"
                onClick={() => setDecadeMult(d.mult)}
                className={`rounded px-1.5 py-0.5 font-mono text-[9px] transition ${
                  decadeMult === d.mult
                    ? 'bg-orange-500 text-white font-semibold'
                    : 'bg-white/10 text-[var(--text-secondary)] hover:bg-white/20'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1" aria-label={`Preferred ${series} resistor values`}>
          {seriesValues.map((mantissa) => {
            const val = Number((mantissa * decadeMult).toPrecision(4));
            const active = Math.abs(resistance - val) / Math.max(val, 1) < 0.005;
            return (
              <button
                key={mantissa}
                type="button"
                onClick={() => onChange({ resistance: val })}
                className={`rounded-lg px-1.5 py-1 font-mono text-[10px] transition ${
                  active
                    ? 'glass-accent-btn font-semibold'
                    : 'border border-white/20 bg-white/10 text-[var(--text-secondary)] hover:bg-white/20 hover:text-[var(--text-primary)]'
                }`}
              >
                {formatResistanceLabel(val)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface CapacitorPickerProps {
  mode: 'ceramic' | 'electrolytic';
  capacitanceNf?: number;
  capacitanceUf?: number;
  onChange: (patch: Record<string, unknown>) => void;
}

const CERAMIC_PRESETS = [
  { label: '22pF', nf: 0.022 },
  { label: '100pF', nf: 0.1 },
  { label: '1nF', nf: 1 },
  { label: '4.7nF', nf: 4.7 },
  { label: '10nF', nf: 10 },
  { label: '22nF', nf: 22 },
  { label: '47nF', nf: 47 },
  { label: '100nF', nf: 100 },
];

const ELECTRO_PRESETS = [
  { label: '1µF', uf: 1 },
  { label: '4.7µF', uf: 4.7 },
  { label: '10µF', uf: 10 },
  { label: '22µF', uf: 22 },
  { label: '47µF', uf: 47 },
  { label: '100µF', uf: 100 },
  { label: '220µF', uf: 220 },
  { label: '470µF', uf: 470 },
];

export const CapacitorCodePicker: React.FC<CapacitorPickerProps> = ({
  mode,
  capacitanceNf = 100,
  capacitanceUf = 100,
  onChange,
}) => {
  const pf = mode === 'ceramic' ? capacitanceNf * 1000 : capacitanceUf * 1_000_000;
  const eia = formatCapacitorEiaCode(pf);
  const label =
    mode === 'ceramic'
      ? formatCapacitanceNfLabel(capacitanceNf)
      : capacitanceUf >= 1000
      ? `${(capacitanceUf / 1000).toFixed(2).replace(/\.?0+$/, '')}mF`
      : `${capacitanceUf}µF`;

  return (
    <div className="space-y-2.5 rounded-2xl border border-white/25 bg-white/10 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          EIA Capacitor Code Marking
        </span>
        <span className="rounded-lg bg-slate-950/60 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
          {eia} • {label}
        </span>
      </div>
      <div className="text-[10px] leading-relaxed text-[var(--text-secondary)]">
        3-digit EIA rule: digits <span className="font-mono font-semibold text-[var(--text-primary)]">{eia.slice(0, 2)}</span>{' '}
        × 10<sup className="font-mono">{eia.slice(2) || '0'}</sup> pF ={' '}
        <span className="font-mono font-semibold text-[var(--text-primary)]">{label}</span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {mode === 'ceramic'
          ? CERAMIC_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange({ capacitanceNf: p.nf })}
                className={`rounded-lg px-1.5 py-1 font-mono text-[10px] transition ${
                  Math.abs(capacitanceNf - p.nf) < 0.001
                    ? 'glass-accent-btn font-semibold'
                    : 'border border-white/20 bg-white/10 text-[var(--text-secondary)] hover:bg-white/20'
                }`}
              >
                {p.label}
              </button>
            ))
          : ELECTRO_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange({ capacitanceUf: p.uf })}
                className={`rounded-lg px-1.5 py-1 font-mono text-[10px] transition ${
                  Math.abs(capacitanceUf - p.uf) < 0.01
                    ? 'glass-accent-btn font-semibold'
                    : 'border border-white/20 bg-white/10 text-[var(--text-secondary)] hover:bg-white/20'
                }`}
              >
                {p.label}
              </button>
            ))}
      </div>
    </div>
  );
};

import { Diagnostic, MnaElement, PartRuntimeState, PinDefinition } from '../types';
import { GrittyBoardBody, GrittyDipIcBody, SimplePinSpec } from './stage8Helpers';

export { GrittyBoardBody, GrittyDipIcBody };

/**
 * Gritty illustrated PCB breakout card for sensors, power breakouts, comms & drivers.
 */
export function IllustratedModuleBody({
  width,
  height,
  title,
  subtitle,
  pcbColor = '#1e3a5f',
  accent = '#fb923c',
  badgeText,
  chipLabel,
  chipShape = 'qfn',
  isRunning = false,
  ledColor = '#22c55e',
  hasAntenna = false,
  hasScrewTerminal = false,
  hasUsbC = false,
}: {
  width: number;
  height: number;
  title: string;
  subtitle: string;
  pcbColor?: string;
  accent?: string;
  badgeText?: string;
  chipLabel?: string;
  chipShape?: 'qfn' | 'lens' | 'can' | 'coil' | 'metal-probe' | 'mesh' | 'inductor';
  isRunning?: boolean;
  ledColor?: string;
  hasAntenna?: boolean;
  hasScrewTerminal?: boolean;
  hasUsbC?: boolean;
}) {
  const cx = width / 2;
  const cy = height / 2;
  return (
    <g>
      <rect
        x={4}
        y={4}
        width={width - 8}
        height={height - 8}
        rx={8}
        fill={pcbColor}
        stroke="#0b0e14"
        strokeWidth={2.4}
      />
      <rect
        x={8}
        y={8}
        width={width - 16}
        height={height - 16}
        rx={5}
        fill="none"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth={0.85}
        strokeDasharray="3 2"
      />
      {/* Corner brass mounting eyelets */}
      {[
        [13, 13],
        [width - 13, 13],
        [13, height - 13],
        [width - 13, height - 13],
      ].map(([hx, hy], idx) => (
        <g key={idx}>
          <circle cx={hx} cy={hy} r={4} fill="#334155" stroke="#0b0e14" strokeWidth={1.3} />
          <circle cx={hx} cy={hy} r={2} fill="#d97706" />
        </g>
      ))}
      {hasUsbC && (
        <rect x={cx - 12} y={1} width={24} height={11} rx={3} fill="#94a3b8" stroke="#0b0e14" strokeWidth={1.6} />
      )}
      {hasAntenna && (
        <g>
          <rect x={cx - 16} y={7} width={32} height={12} rx={2} fill="#1f2937" stroke="#0b0e14" strokeWidth={1.4} />
          <path d={`M ${cx - 10} 13 h 4 v -3 h 4 v 6 h 4 v -6 h 4 v 3 h 4`} fill="none" stroke="#f59e0b" strokeWidth={1.3} />
        </g>
      )}
      {hasScrewTerminal && (
        <g>
          <rect x={cx - 22} y={6} width={44} height={14} rx={2} fill="#15803d" stroke="#0b0e14" strokeWidth={1.5} />
          <circle cx={cx - 11} cy={13} r={3.5} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1} />
          <circle cx={cx + 11} cy={13} r={3.5} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1} />
        </g>
      )}

      {/* Center feature */}
      {chipShape === 'qfn' && chipLabel && (
        <g>
          <rect x={cx - 17} y={cy - 14} width={34} height={26} rx={3} fill="#111827" stroke="#020617" strokeWidth={1.6} />
          <text x={cx} y={cy + 2} textAnchor="middle" fill="#e2e8f0" fontSize={6.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            {chipLabel}
          </text>
        </g>
      )}
      {chipShape === 'lens' && (
        <g>
          <circle cx={cx} cy={cy - 3} r={14} fill="#0f172a" stroke="#020617" strokeWidth={2} />
          <circle cx={cx} cy={cy - 3} r={8.5} fill="#1e293b" stroke="#38bdf8" strokeWidth={1.2} />
          <circle cx={cx - 2.5} cy={cy - 5.5} r={2.2} fill="rgba(255,255,255,0.45)" />
        </g>
      )}
      {chipShape === 'can' && (
        <g>
          <circle cx={cx} cy={cy - 4} r={15} fill="#94a3b8" stroke="#0b0e14" strokeWidth={2} />
          <circle cx={cx} cy={cy - 4} r={10} fill="#475569" stroke="#1e293b" strokeWidth={1.2} />
          <line x1={cx - 7} y1={cy - 4} x2={cx + 7} y2={cy - 4} stroke="#cbd5e1" strokeWidth={1} />
        </g>
      )}
      {chipShape === 'mesh' && (
        <g>
          <circle cx={cx} cy={cy - 4} r={16} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={2} />
          <circle cx={cx} cy={cy - 4} r={12} fill="#334155" stroke="#0b0e14" strokeWidth={1} />
          <path d={`M ${cx - 8} ${cy - 8} h 16 M ${cx - 9} ${cy - 4} h 18 M ${cx - 8} ${cy} h 16`} stroke="#94a3b8" strokeWidth={1.2} />
        </g>
      )}
      {chipShape === 'inductor' && (
        <g>
          <rect x={cx - 18} y={cy - 14} width={22} height={22} rx={3} fill="#334155" stroke="#0b0e14" strokeWidth={1.8} />
          <text x={cx - 7} y={cy} textAnchor="middle" fill="#f8fafc" fontSize={6} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            {chipLabel ?? '330'}
          </text>
          <circle cx={cx + 14} cy={cy - 3} r={8} fill="#92400e" stroke="#0b0e14" strokeWidth={1.6} />
          <line x1={cx + 9} y1={cy - 3} x2={cx + 19} y2={cy - 3} stroke="#e2e8f0" strokeWidth={1.8} />
        </g>
      )}
      {chipShape === 'metal-probe' && (
        <g>
          <rect x={cx - 6} y={6} width={12} height={height / 2} rx={5} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1.8} />
          <rect x={cx - 14} y={cy + 2} width={28} height={16} rx={3} fill="#111827" stroke="#0b0e14" strokeWidth={1.5} />
        </g>
      )}
      {chipShape === 'coil' && (
        <g>
          <rect x={cx - 18} y={cy - 14} width={36} height={24} rx={3} fill="#0284c7" stroke="#0b0e14" strokeWidth={1.8} />
          <line x1={cx - 12} y1={cy - 2} x2={cx + 12} y2={cy - 2} stroke="#e0f2fe" strokeWidth={1.2} />
        </g>
      )}

      {/* Title & Subtitle */}
      <text x={cx} y={24} textAnchor="middle" fill="#f8fafc" fontSize={8.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
        {title}
      </text>
      <text x={cx} y={height - 17} textAnchor="middle" fill={accent} fontSize={6.2} fontWeight={700} fontFamily="JetBrains Mono, monospace">
        {badgeText ?? subtitle}
      </text>
      {/* Status LED */}
      <circle
        cx={width - 22}
        cy={21}
        r={2.8}
        fill={isRunning ? ledColor : '#475569'}
        stroke="#0b0e14"
        strokeWidth={1}
      />
    </g>
  );
}

/**
 * Gritty illustrated display breakout screen (OLED / TFT / LCD / e-Paper).
 */
export function IllustratedDisplayBody({
  width,
  height,
  title,
  screenBg = '#090d16',
  screenFg = '#38bdf8',
  pcbColor = '#1e3a8a',
  lines,
  isRunning = false,
  touchIcon = false,
}: {
  width: number;
  height: number;
  title: string;
  screenBg?: string;
  screenFg?: string;
  pcbColor?: string;
  lines: string[];
  isRunning?: boolean;
  touchIcon?: boolean;
}) {
  return (
    <g>
      <rect x={4} y={4} width={width - 8} height={height - 8} rx={7} fill={pcbColor} stroke="#0b0e14" strokeWidth={2.4} />
      {[
        [12, 12],
        [width - 12, 12],
        [12, height - 12],
        [width - 12, height - 12],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={3.5} fill="#d97706" stroke="#0b0e14" strokeWidth={1.2} />
      ))}
      <rect
        x={14}
        y={18}
        width={width - 28}
        height={height - 40}
        rx={4}
        fill={isRunning ? screenBg : '#1e293b'}
        stroke="#090d16"
        strokeWidth={2}
      />
      {isRunning ? (
        lines.map((ln, idx) => (
          <text
            key={idx}
            x={width / 2}
            y={36 + idx * 14}
            textAnchor="middle"
            fill={screenFg}
            fontSize={idx === 0 ? 8.5 : 7.2}
            fontWeight={700}
            fontFamily="JetBrains Mono, monospace"
          >
            {ln}
          </text>
        ))
      ) : (
        <text
          x={width / 2}
          y={height / 2 - 2}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize={8}
          fontWeight={700}
          fontFamily="JetBrains Mono, monospace"
        >
          {title}
        </text>
      )}
      {touchIcon && (
        <text x={width - 20} y={29} textAnchor="end" fill="#fb923c" fontSize={6} fontWeight={800}>
          TOUCH
        </text>
      )}
      <text x={width / 2} y={13} textAnchor="middle" fill="#e2e8f0" fontSize={6.8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
        {title}
      </text>
    </g>
  );
}

/**
 * Gritty flat-vector TO-92 / TO-220 / axial discrete package drawing.
 */
export function IllustratedDiscreteBody({
  shape,
  label,
  subLabel,
  bodyColor = '#1e293b',
  width,
  height,
}: {
  shape: 'to92' | 'to220' | 'axial' | 'disc' | 'can';
  label: string;
  subLabel?: string;
  bodyColor?: string;
  width: number;
  height: number;
}) {
  const cx = width / 2;
  if (shape === 'to92') {
    return (
      <g>
        <path d={`M ${cx - 18} 38 L ${cx - 18} 20 A 18 14 0 0 1 ${cx + 18} 20 L ${cx + 18} 38 Z`} fill={bodyColor} stroke="#0b0e14" strokeWidth={2.4} />
        <text x={cx} y={25} textAnchor="middle" fill="#f8fafc" fontSize={7.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          {label}
        </text>
        {subLabel && (
          <text x={cx} y={34} textAnchor="middle" fill="#fb923c" fontSize={5.8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            {subLabel}
          </text>
        )}
      </g>
    );
  }
  if (shape === 'to220') {
    return (
      <g>
        <rect x={cx - 18} y={4} width={36} height={18} rx={2} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={2} />
        <circle cx={cx} cy={12} r={4.5} fill="#0f172a" stroke="#475569" strokeWidth={1.2} />
        <rect x={cx - 20} y={20} width={40} height={34} rx={3} fill={bodyColor} stroke="#0b0e14" strokeWidth={2.4} />
        <text x={cx} y={35} textAnchor="middle" fill="#f8fafc" fontSize={7.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          {label}
        </text>
        {subLabel && (
          <text x={cx} y={46} textAnchor="middle" fill="#fb923c" fontSize={6} fontWeight={700} fontFamily="JetBrains Mono, monospace">
            {subLabel}
          </text>
        )}
      </g>
    );
  }
  if (shape === 'disc') {
    return (
      <g>
        <circle cx={cx} cy={height / 2 - 6} r={18} fill={bodyColor} stroke="#0b0e14" strokeWidth={2.4} />
        <text x={cx} y={height / 2 - 5} textAnchor="middle" fill="#f8fafc" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          {label}
        </text>
        {subLabel && (
          <text x={cx} y={height / 2 + 5} textAnchor="middle" fill="#fb923c" fontSize={6} fontWeight={700}>
            {subLabel}
          </text>
        )}
      </g>
    );
  }
  // axial horizontal 2-lead body
  return (
    <g>
      <line x1={0} y1={height / 2} x2={width} y2={height / 2} stroke="#94a3b8" strokeWidth={3} />
      <rect x={18} y={height / 2 - 12} width={width - 36} height={24} rx={6} fill={bodyColor} stroke="#0b0e14" strokeWidth={2.4} />
      <text x={cx} y={height / 2 + 2} textAnchor="middle" fill="#f8fafc" fontSize={7.2} fontWeight={800} fontFamily="JetBrains Mono, monospace">
        {label}
      </text>
      {subLabel && (
        <text x={cx} y={height / 2 + 10} textAnchor="middle" fill="#fb923c" fontSize={5.5} fontWeight={700}>
          {subLabel}
        </text>
      )}
    </g>
  );
}

/**
 * Helper to generate realistic powered breakout load + proportional analog voltage output
 * for sensors with an environment slider.
 */
export function buildPoweredSensorElements(opts: {
  instanceId: string;
  pinNetMap: Record<string, string>;
  vccPin?: string;
  gndPin?: string;
  analogPin?: string;
  ratio: number;
  vRef?: number;
  loadOhms?: number;
}): MnaElement[] {
  const {
    instanceId,
    pinNetMap,
    vccPin = 'vcc',
    gndPin = 'gnd',
    analogPin,
    ratio,
    vRef = 3.3,
    loadOhms = 320,
  } = opts;
  const gndNet = pinNetMap[gndPin];
  const vccNet = pinNetMap[vccPin];
  const out: MnaElement[] = [];
  if (vccNet && gndNet) {
    out.push({
      kind: 'resistor',
      id: `sens_load_${instanceId}`,
      nodeA: vccNet,
      nodeB: gndNet,
      resistance: loadOhms,
      pinAId: vccPin,
      pinBId: gndPin,
    });
  }
  if (analogPin && pinNetMap[analogPin] && gndNet) {
    const clamped = Math.max(0.05, Math.min(1, ratio));
    out.push({
      kind: 'voltage_source',
      id: `sens_aout_${instanceId}`,
      posNode: pinNetMap[analogPin],
      negNode: gndNet,
      voltage: Number((clamped * vRef).toFixed(3)),
      seriesResistance: 120,
      posPinId: analogPin,
    });
  }
  return out;
}

export function checkSupplyBounds(opts: {
  name: string;
  instanceId: string;
  pinNetMap: Record<string, string>;
  runtime: PartRuntimeState;
  vccPin?: string;
  gndPin?: string;
  minV: number;
  maxV: number;
}): Diagnostic[] {
  const { name, instanceId, runtime, vccPin = 'vcc', gndPin = 'gnd', minV, maxV } = opts;
  const supply = (runtime.pinVoltages[vccPin] ?? 0) - (runtime.pinVoltages[gndPin] ?? 0);
  if (supply > maxV + 0.2) {
    return [
      {
        id: `ov_${instanceId}_${vccPin}`,
        severity: 'error',
        title: `${name}: Supply Over-Voltage (${supply.toFixed(1)}V)`,
        message: `${name} is rated up to ${maxV}V on ${vccPin.toUpperCase()}, but receives ${supply.toFixed(1)}V.`,
        fixHint: `Power ${name} from ${minV}V–${maxV}V instead.`,
        partInstanceIds: [instanceId],
        pinRefs: [{ partInstanceId: instanceId, pinId: vccPin }],
        wireIds: [],
      },
    ];
  }
  return [];
}

/**
 * Counter-clockwise DIP pin layout:
 * Left side pins 1..N/2 go top -> bottom (x=0).
 * Right side pins N/2+1..N go bottom -> top (x=width) while preserving array order 1..N.
 */
export function buildDipPins(
  leftSpecs: SimplePinSpec[],
  rightBottomToTopSpecs: SimplePinSpec[],
  width: number,
  startY = 20,
  pitch = 16,
  defaultMaxV = 5.5
): PinDefinition[] {
  const half = Math.max(leftSpecs.length, rightBottomToTopSpecs.length);
  const toPin = (s: SimplePinSpec, x: number, y: number, side: 'left' | 'right'): PinDefinition => ({
    id: s.id,
    name: s.name,
    shortLabel: s.shortLabel ?? s.id.toUpperCase(),
    x,
    y,
    side,
    electricalType: s.type ?? 'digital',
    optional: s.optional ?? true,
    maxVoltage: s.maxV ?? defaultMaxV,
    maxCurrentMa: s.maxMa ?? 25,
  });

  const leftPins = leftSpecs.map((s, idx) => toPin(s, 0, startY + idx * pitch, 'left'));
  const rightPins = rightBottomToTopSpecs.map((s, idx) =>
    toPin(s, width, startY + (half - 1 - idx) * pitch, 'right')
  );
  return [...leftPins, ...rightPins];
}

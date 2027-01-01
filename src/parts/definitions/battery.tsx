import { Diagnostic, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

/**
 * Datasheet Reference: IEC 6LR61 / ANSI 1604A 9V Alkaline Battery
 * - Pins: Pin 1 Positive stud ('pos', +), Pin 2 Negative snap ('neg', -)
 * - Models realistic internal series resistance (default 1.5Ω) for load sag under heavy current / shorts.
 */
export interface BatteryProps extends Record<string, unknown> {
  voltage: number;
  internalResistance: number;
}

export const batteryPart: PartDefinition<BatteryProps> = {
  id: 'battery',
  name: 'Battery',
  category: 'power',
  description: 'DC voltage source (1.5V–24V) with realistic internal resistance.',
  pinoutNote:
    'Datasheet Ref: 6LR61 / ANSI 1604A 9V PP3 battery. Positive (+) terminal is the smaller hexagonal male snap; Negative (-) is the flared socket.',
  tags: ['power', 'dc', 'supply', '9v', 'voltage', 'battery'],
  model3d: { kind: 'battery' },
  width: 112,
  height: 76,
  defaultProps: {
    voltage: 9,
    internalResistance: 1.5,
  },
  propertySchema: [
    { key: 'voltage', label: 'Nominal Voltage', type: 'number', unit: 'V', min: 1.5, max: 24, step: 0.5 },
    { key: 'internalResistance', label: 'Internal Resistance', type: 'number', unit: 'Ω', min: 0.1, max: 20, step: 0.1 },
  ],
  pins: [
    { id: 'pos', name: 'Positive (+)', shortLabel: '+', x: 112, y: 22, side: 'right', electricalType: 'power', maxCurrentMa: 1500 },
    { id: 'neg', name: 'Negative (-)', shortLabel: '-', x: 112, y: 54, side: 'right', electricalType: 'ground' },
  ],
  bomSpec: (props) => ({
    partName: `${props.voltage}V DC Battery`,
    partNumber: props.voltage === 9 ? '6LR61-9V' : `BAT-${props.voltage}V`,
    valueLabel: `${props.voltage}V`,
    category: 'Power',
    approxCostUsd: 2.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    {
      kind: 'voltage_source',
      id: `vs_${instance.instanceId}`,
      posNode: pinNetMap.pos,
      negNode: pinNetMap.neg,
      voltage: Number(instance.props.voltage ?? 9),
      seriesResistance: Math.max(0.01, Number(instance.props.internalResistance ?? 1.5)),
      posPinId: 'pos',
      negPinId: 'neg',
    },
  ],
  getLiveReading: (runtime) => {
    const iOut = Math.abs(runtime.pinCurrents.pos ?? 0);
    const vDiff = (runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0);
    return {
      label: `${formatVoltage(vDiff)} • ${formatCurrent(iOut)}`,
      status: iOut > 1.2 ? 'danger' : iOut > 0.8 ? 'warning' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, pinNetMap, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const iOut = Math.abs(runtime.pinCurrents.pos ?? 0);
      const vTerminal = (runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0);
      const vNom = Number(instance.props.voltage ?? 9);

      if (connectedPins.pos && connectedPins.neg && pinNetMap.pos === pinNetMap.neg) {
        diagnostics.push({
          id: `bat_short_${instance.instanceId}`,
          severity: 'error',
          title: 'Direct Battery Short Circuit!',
          message: `The battery terminals are shorted together — internal resistance is limiting it to ${formatCurrent(iOut)} and terminal voltage sagged to ${formatVoltage(vTerminal)}.`,
          fixHint: 'Remove the direct wire between + and -, and place a resistor or load in series.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [
            { partInstanceId: instance.instanceId, pinId: 'pos' },
            { partInstanceId: instance.instanceId, pinId: 'neg' },
          ],
          wireIds: [],
        });
      } else if (iOut > 1.2) {
        diagnostics.push({
          id: `bat_overload_${instance.instanceId}`,
          severity: 'warning',
          title: 'Battery Overloaded & Sagging!',
          message: `Delivering ${formatCurrent(iOut)} caused the battery terminal voltage to sag from ${formatVoltage(vNom)} down to ${formatVoltage(vTerminal)}.`,
          fixHint: 'Increase circuit resistance or remove any unintended near-short path.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'pos' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vNom = Number(instance.props.voltage ?? 9);
    const vLive = isRunning ? (runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0) : vNom;
    const iOut = Math.abs(runtime.pinCurrents.pos ?? 0);
    const overloaded = isRunning && iOut > 1.2;

    return (
      <g>
        <defs>
          <pattern id={`batGrain-${instance.instanceId}`} width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="1.2" cy="1.2" r="0.6" fill="rgba(255,255,255,0.06)" />
            <circle cx="3.8" cy="3.8" r="0.5" fill="rgba(0,0,0,0.22)" />
          </pattern>
        </defs>

        {/* Terminal Snaps */}
        <rect x="94" y="16" width="18" height="12" rx="2" fill="#eab308" stroke="#0b0e14" strokeWidth="2" />
        <rect x="94" y="48" width="18" height="12" rx="2" fill="#64748b" stroke="#0b0e14" strokeWidth="2" />

        {/* Matte Industrial Gunmetal Cell Casing */}
        <rect x="6" y="8" width="90" height="60" rx="6" fill="#232a34" stroke="#0b0e14" strokeWidth="2.6" />
        {/* Burnt-Orange Industrial Cap Band */}
        <path d="M 6 14 Q 6 8 12 8 L 32 8 L 32 68 L 12 68 Q 6 68 6 62 Z" fill={overloaded ? '#ef4444' : '#ea580c'} stroke="#0b0e14" strokeWidth="2.4" />
        <rect x="6" y="8" width="90" height="60" rx="6" fill={`url(#batGrain-${instance.instanceId})`} />

        {/* Corner Fastening Screws on Cap */}
        {[
          [14, 15],
          [14, 61],
        ].map(([sx, sy], idx) => (
          <g key={idx}>
            <circle cx={sx} cy={sy} r="3" fill="#475569" stroke="#0b0e14" strokeWidth="1.2" />
            <line x1={sx - 1.8} y1={sy} x2={sx + 1.8} y2={sy} stroke="#0b0e14" strokeWidth="1.1" />
          </g>
        ))}

        {/* Tiny Matte Telemetry Screen */}
        <rect x="40" y="18" width="44" height="40" rx="4" fill="#11151c" stroke="#0b0e14" strokeWidth="1.8" />
        <text x="62" y="34" textAnchor="middle" fill="#eab308" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          {vLive.toFixed(1)}V
        </text>
        <text x="62" y="45" textAnchor="middle" fill="#cbd5e1" fontSize="6" fontFamily="JetBrains Mono, monospace">
          {isRunning ? formatCurrent(iOut) : '6LR61 DC'}
        </text>
        <text x="62" y="53" textAnchor="middle" fill={overloaded ? '#ef4444' : '#ff7a3d'} fontSize="5.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          {overloaded ? 'SAG FAULT' : 'CELL PWR'}
        </text>

        <text x="89" y="25" textAnchor="middle" fill="#ff7a3d" fontSize="10" fontWeight="700">+</text>
        <text x="89" y="57" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="700">-</text>
      </g>
    );
  },
};

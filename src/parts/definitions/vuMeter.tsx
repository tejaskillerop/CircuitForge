import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'Backlight + (5V–12V)', shortLabel: 'BL+', type: 'power', maxV: 12, optional: false },
    { id: 'gnd', name: 'Backlight - (GND)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'in_pos', name: 'Audio / Signal +', shortLabel: 'SIG+', type: 'analog' },
    { id: 'in_gnd', name: 'Signal -', shortLabel: 'SIG-', type: 'ground' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 24, pitch: 22 }
);

export const vuMeterPart: PartDefinition<{ gainPct: number }> = {
  id: 'vu-meter',
  name: 'Analog VU Level Meter',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/lm3915.pdf',
  description: 'Backlit moving-coil VU meter with analog voltage needle deflection (-20 to +3 dB).',
  pinoutNote: 'Datasheet Ref: Analog VU Panel Meter (VCC, GND backlight + SIG+, SIG- input). Deflects from 0–3.3V.',
  tags: ['vu meter', 'audio', 'analog', 'needle', 'level', 'display'],
  width: 118,
  height: 96,
  defaultProps: { gainPct: 65 },
  propertySchema: [{ key: 'gainPct', label: 'Sensitivity (%)', type: 'number', min: 10, max: 100 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Backlit Analog Audio VU Meter Panel', partNumber: 'VU-P34', valueLabel: '0–3.3V • Backlit', category: 'Displays', approxCostUsd: 6.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `vubl_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 240, pinAId: 'vcc', pinBId: 'gnd' },
    { kind: 'resistor', id: `vuin_${instance.instanceId}`, nodeA: pinNetMap.in_pos, nodeB: pinNetMap.in_gnd, resistance: 4700, pinAId: 'in_pos', pinBId: 'in_gnd' },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const sig = Math.abs((runtime.pinVoltages.in_pos ?? 0) - (runtime.pinVoltages.in_gnd ?? 0));
    const ratio = isRunning ? Math.min(1, (sig / 3.3) * (Number(instance.props.gainPct ?? 65) / 65)) : 0;
    const angle = -42 + ratio * 84;
    return (
      <g>
        <rect x={8} y={6} width={102} height={80} rx={8} fill="#18181b" stroke="#090d16" strokeWidth={2.4} />
        <rect x={16} y={14} width={86} height={54} rx={5} fill="#fef3c7" stroke="#090d16" strokeWidth={1.6} />
        <path d="M 26 54 A 36 36 0 0 1 92 54" fill="none" stroke="#1e293b" strokeWidth={1.5} />
        <path d="M 76 34 A 36 36 0 0 1 92 54" fill="none" stroke="#ef4444" strokeWidth={2.2} />
        <line
          x1={59}
          y1={64}
          x2={59 + Math.sin((angle * Math.PI) / 180) * 34}
          y2={64 - Math.cos((angle * Math.PI) / 180) * 34}
          stroke="#dc2626"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <text x={59} y={79} textAnchor="middle" fill="#e2e8f0" fontSize={7} fontWeight={800} fontFamily="JetBrains Mono, monospace">VU dB</text>
      </g>
    );
  },
};

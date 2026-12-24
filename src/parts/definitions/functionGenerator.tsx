import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface FuncGenProps extends Record<string, unknown> {
  amplitudeV: number;
  frequencyHz: number;
  offsetV: number;
}

export const functionGeneratorPart: PartDefinition<FuncGenProps> = {
  id: 'function-generator',
  name: 'Function Generator (Lab)',
  category: 'power',
  description: 'Bench signal source outputting DC offset / test amplitude (simplified steady-state DC preview).',
  pinoutNote: '2-terminal BNC bench output (Signal +, GND -). Simplified model: steady-state DC solver drives Offset + Amplitude/2.',
  tags: ['function generator', 'signal', 'lab', 'sine', 'square', 'waveform'],
  width: 124,
  height: 82,
  defaultProps: { amplitudeV: 5.0, frequencyHz: 1000, offsetV: 0 },
  propertySchema: [
    { key: 'amplitudeV', label: 'Peak-to-Peak / Amplitude (V)', type: 'number', unit: 'V', min: 0.1, max: 15, step: 0.5 },
    { key: 'frequencyHz', label: 'Frequency (Hz)', type: 'number', unit: 'Hz', min: 1, max: 1000000, step: 100 },
    { key: 'offsetV', label: 'DC Offset (V)', type: 'number', unit: 'V', min: 0, max: 10, step: 0.5 },
  ],
  pins: [
    { id: 'out', name: 'Signal Output (+)', shortLabel: 'SIG', x: 124, y: 28, side: 'right', electricalType: 'power', optional: false },
    { id: 'gnd', name: 'BNC Shield (GND)', shortLabel: 'GND', x: 124, y: 56, side: 'right', electricalType: 'ground', optional: false },
  ],
  bomSpec: () => ({
    partName: 'Bench Function Generator (Virtual Lab Tool)',
    partNumber: 'LAB-FG-100',
    valueLabel: 'Virtual Test Instrument',
    category: 'Lab Tools',
    approxCostUsd: 0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const v = Number(instance.props.offsetV ?? 0) + Number(instance.props.amplitudeV ?? 5) * 0.5;
    return [{ kind: 'voltage_source', id: `fg_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: v, seriesResistance: 50, posPinId: 'out', negPinId: 'gnd' }];
  },
  getLiveReading: (runtime, props) => ({
    label: `${props.frequencyHz ?? 1000}Hz • ${formatVoltage((runtime.pinVoltages.out ?? 0) - (runtime.pinVoltages.gnd ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={8} y={8} width={104} height={66} rx={7} fill="#1e2430" stroke="#0f172a" strokeWidth={2.4} />
      <rect x={16} y={16} width={88} height={30} rx={4} fill="#090d16" stroke="#334155" strokeWidth={1.2} />
      <path d="M 24 31 Q 34 18 44 31 T 64 31 T 84 31" fill="none" stroke="#4ade80" strokeWidth={2} />
      <text x={60} y={62} textAnchor="middle" fill="#fb923c" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">FG {String(instance.props.frequencyHz ?? 1000)}Hz</text>
    </g>
  ),
};

import { PartDefinition } from '../types';

export interface ResonatorProps extends Record<string, unknown> {
  freqMhz: number;
}

export const ceramicResonatorPart: PartDefinition<ResonatorProps> = {
  id: 'ceramic-resonator',
  name: 'Ceramic Resonator (3-Pin)',
  category: 'passive',
  description: '3-pin 16 MHz ceramic resonator with built-in load capacitors (center pin is GND).',
  pinoutNote: '3-pin Murata CSTCE/ZTT style resonator: 1 = In, 2 = GND (center), 3 = Out. Simplified passive model.',
  tags: ['resonator', 'ceramic', '16mhz', 'clock', '3-pin', 'passive'],
  width: 80,
  height: 68,
  defaultProps: { freqMhz: 16 },
  propertySchema: [{ key: 'freqMhz', label: 'Frequency (MHz)', type: 'number', unit: 'MHz', min: 1, max: 40, step: 1 }],
  pins: [
    { id: 'in', name: 'Pin 1: Resonator In', shortLabel: 'IN', x: 20, y: 68, side: 'bottom', electricalType: 'passive' },
    { id: 'gnd', name: 'Pin 2: GND (Center)', shortLabel: 'GND', x: 40, y: 68, side: 'bottom', electricalType: 'ground' },
    { id: 'out', name: 'Pin 3: Resonator Out', shortLabel: 'OUT', x: 60, y: 68, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: '3-Pin Ceramic Resonator w/ Built-in Caps',
    partNumber: 'ZTT-16.00MX',
    valueLabel: `${props.freqMhz} MHz`,
    category: 'Passives',
    approxCostUsd: 0.3,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'capacitor', id: `res1_${instance.instanceId}`, nodeA: pinNetMap.in, nodeB: pinNetMap.gnd, capacitance: 22e-12, pinAId: 'in', pinBId: 'gnd' },
    { kind: 'capacitor', id: `res2_${instance.instanceId}`, nodeA: pinNetMap.out, nodeB: pinNetMap.gnd, capacitance: 22e-12, pinAId: 'out', pinBId: 'gnd' },
  ],
  getLiveReading: (_r, props) => ({ label: `${props.freqMhz ?? 16} MHz (Sim)`, status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      {[20, 40, 60].map((x) => (
        <line key={x} x1={x} y1={48} x2={x} y2={68} stroke="#fb923c" strokeWidth={2.6} />
      ))}
      <rect x={12} y={10} width={56} height={38} rx={10} fill="#38bdf8" stroke="#0f172a" strokeWidth={2.2} />
      <text x={40} y={32} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{String(instance.props.freqMhz ?? 16)}M</text>
    </g>
  ),
};

import { PartDefinition } from '../types';

export interface CrystalProps extends Record<string, unknown> {
  freqMhz: number;
}

export const crystalPart: PartDefinition<CrystalProps> = {
  id: 'crystal',
  name: 'Quartz Crystal (16MHz)',
  category: 'passive',
  description: 'HC-49/US quartz crystal oscillator element (requires ~18–22pF load capacitors to GND).',
  pinoutNote: '2-pin non-polarized quartz crystal (HC-49S). Simplified passive model.',
  tags: ['crystal', 'oscillator', '16mhz', 'clock', 'hc49', 'passive'],
  width: 90,
  height: 48,
  defaultProps: { freqMhz: 16 },
  propertySchema: [{ key: 'freqMhz', label: 'Frequency (MHz)', type: 'number', unit: 'MHz', min: 0.032, max: 48, step: 1 }],
  pins: [
    { id: 'xtal1', name: 'XTAL1', shortLabel: 'X1', x: 0, y: 24, side: 'left', electricalType: 'passive' },
    { id: 'xtal2', name: 'XTAL2', shortLabel: 'X2', x: 90, y: 24, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: 'HC-49S Quartz Crystal Oscillator',
    partNumber: 'ABLS-16.000MHZ',
    valueLabel: `${props.freqMhz} MHz`,
    category: 'Passives',
    approxCostUsd: 0.25,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'capacitor', id: `xtal_${instance.instanceId}`, nodeA: pinNetMap.xtal1, nodeB: pinNetMap.xtal2, capacitance: 20e-12, pinAId: 'xtal1', pinBId: 'xtal2' },
  ],
  getLiveReading: (_r, props) => ({ label: `${props.freqMhz ?? 16} MHz (Sim)`, status: 'normal' }),
  renderSvg: ({ instance }) => (
    <g>
      <line x1={0} y1={24} x2={20} y2={24} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={70} y1={24} x2={90} y2={24} stroke="#fb923c" strokeWidth={2.8} />
      <rect x={20} y={10} width={50} height={28} rx={10} fill="#94a3b8" stroke="#0f172a" strokeWidth={2.2} />
      <text x={45} y={27} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{String(instance.props.freqMhz ?? 16)}MHz</text>
    </g>
  ),
};

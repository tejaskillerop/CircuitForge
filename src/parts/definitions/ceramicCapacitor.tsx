import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface CeramicCapProps extends Record<string, unknown> {
  capacitanceNf: number;
}

export const ceramicCapacitorPart: PartDefinition<CeramicCapProps> = {
  id: 'ceramic-capacitor',
  name: 'Ceramic Capacitor (104)',
  category: 'passive',
  description: 'Non-polarized multilayer/disc ceramic decoupling capacitor (100 nF default).',
  pinoutNote: '2-pin non-polarized ceramic capacitor (code 104 = 100nF / 0.1µF).',
  tags: ['ceramic', 'capacitor', '104', '100nf', 'decoupling', 'passive'],
  width: 86,
  height: 54,
  defaultProps: { capacitanceNf: 100 },
  propertySchema: [{ key: 'capacitanceNf', label: 'Capacitance', type: 'number', unit: 'nF', min: 0.01, max: 10000, step: 10 }],
  pins: [
    { id: 'a', name: 'Lead A', shortLabel: 'A', x: 0, y: 27, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Lead B', shortLabel: 'B', x: 86, y: 27, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: 'Ceramic Capacitor (50V)',
    partNumber: 'CC0805-104',
    valueLabel: `${props.capacitanceNf} nF`,
    category: 'Passives',
    approxCostUsd: 0.05,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'capacitor', id: `ccap_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, capacitance: Number(instance.props.capacitanceNf ?? 100) * 1e-9, pinAId: 'a', pinBId: 'b' },
  ],
  getLiveReading: (runtime, props) => ({
    label: `${props.capacitanceNf ?? 100}nF • ${formatVoltage(Math.abs((runtime.pinVoltages.a ?? 0) - (runtime.pinVoltages.b ?? 0)))}`,
    status: 'normal',
  }),
  renderSvg: () => (
    <g>
      <line x1={0} y1={27} x2={29} y2={27} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={57} y1={27} x2={86} y2={27} stroke="#fb923c" strokeWidth={2.8} />
      <ellipse cx={43} cy={27} rx={15} ry={15} fill="#d97706" stroke="#0f172a" strokeWidth={2.2} />
      <text x={43} y={30} textAnchor="middle" fill="#0f172a" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">104</text>
    </g>
  ),
};

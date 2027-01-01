import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface HolderProps extends Record<string, unknown> {
  cellCount: number;
}

export const batteryHolderPart: PartDefinition<HolderProps> = {
  id: 'battery-holder',
  name: 'AA Battery Holder (4×AA)',
  category: 'power',
  description: 'Series AA battery holder (default 4×AA = 6.0V nominal, selectable 2–6 cells).',
  pinoutNote: '2-wire series battery holder: Red (+) positive, Black (-) negative.',
  tags: ['battery holder', 'aa', '6v', '3v', 'power'],
  model3d: { kind: 'battery-holder' },
  width: 112,
  height: 70,
  defaultProps: { cellCount: 4 },
  propertySchema: [{ key: 'cellCount', label: 'AA Cells in Series', type: 'number', min: 1, max: 8, step: 1 }],
  pins: [
    { id: 'pos', name: 'Red Lead (+)', shortLabel: '+', x: 112, y: 22, side: 'right', electricalType: 'power', optional: false },
    { id: 'neg', name: 'Black Lead (-)', shortLabel: '-', x: 112, y: 48, side: 'right', electricalType: 'ground', optional: false },
  ],
  bomSpec: (props) => ({
    partName: `${props.cellCount ?? 4}× AA Battery Holder`,
    partNumber: `BH-${props.cellCount ?? 4}AA`,
    valueLabel: `${((props.cellCount ?? 4) * 1.5).toFixed(1)}V Nominal`,
    category: 'Transistors & Power',
    approxCostUsd: 1.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'voltage_source', id: `bh_${instance.instanceId}`, posNode: pinNetMap.pos, negNode: pinNetMap.neg, voltage: Number(instance.props.cellCount ?? 4) * 1.5, seriesResistance: 0.4, posPinId: 'pos', negPinId: 'neg' },
  ],
  getLiveReading: (runtime, props) => ({
    label: `${((props.cellCount ?? 4) * 1.5).toFixed(1)}V • ${formatCurrent(Math.abs(runtime.pinCurrents.pos ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <rect x={10} y={8} width={90} height={54} rx={6} fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <rect x={18} y={16} width={74} height={14} rx={3} fill="#fb923c" stroke="#0f172a" strokeWidth={1.2} />
      <rect x={18} y={36} width={74} height={14} rx={3} fill="#334155" stroke="#0f172a" strokeWidth={1.2} />
      <text x={55} y={26} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{String(instance.props.cellCount ?? 4)}×AA ({((instance.props.cellCount ?? 4) * 1.5).toFixed(1)}V)</text>
    </g>
  ),
};

import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface TrimmerProps extends Record<string, unknown> {
  totalResistance: number;
  position: number;
}

export const trimmerPotPart: PartDefinition<TrimmerProps> = {
  id: 'trimmer-pot',
  name: 'Trimmer Potentiometer',
  category: 'passive',
  description: 'Bourns 3296/3362 multi-turn PCB trimmer potentiometer (3 pins: CCW, Wiper, CW).',
  pinoutNote: '3-pin trimmer: 1 = CCW, 2 = Wiper, 3 = CW.',
  tags: ['trimmer', 'trimpot', 'potentiometer', 'variable', 'passive'],
  width: 78,
  height: 76,
  defaultProps: { totalResistance: 10000, position: 0.5 },
  propertySchema: [
    { key: 'totalResistance', label: 'Resistance', type: 'number', unit: 'Ω', min: 100, max: 1000000, step: 100 },
    { key: 'position', label: 'Screw Position (0–1)', type: 'number', min: 0, max: 1, step: 0.05 },
  ],
  pins: [
    { id: 'ccw', name: 'Pin 1 (CCW)', shortLabel: '1', x: 18, y: 76, side: 'bottom', electricalType: 'passive' },
    { id: 'wiper', name: 'Pin 2 (Wiper)', shortLabel: 'W', x: 39, y: 76, side: 'bottom', electricalType: 'analog' },
    { id: 'cw', name: 'Pin 3 (CW)', shortLabel: '3', x: 60, y: 76, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: 'PCB Trimmer Potentiometer (3362P)',
    partNumber: '3362P-1-103',
    valueLabel: `${props.totalResistance} Ω`,
    category: 'Passives',
    approxCostUsd: 0.35,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const rTot = Math.max(10, Number(instance.props.totalResistance ?? 10000));
    const pos = Math.min(0.99, Math.max(0.01, Number(instance.props.position ?? 0.5)));
    return [
      { kind: 'resistor', id: `trim_a_${instance.instanceId}`, nodeA: pinNetMap.ccw, nodeB: pinNetMap.wiper, resistance: rTot * pos, pinAId: 'ccw', pinBId: 'wiper' },
      { kind: 'resistor', id: `trim_b_${instance.instanceId}`, nodeA: pinNetMap.wiper, nodeB: pinNetMap.cw, resistance: rTot * (1 - pos), pinAId: 'wiper', pinBId: 'cw' },
    ];
  },
  getLiveReading: (runtime, props) => ({
    label: `${Math.round((props.position ?? 0.5) * 100)}% • ${formatCurrent(Math.abs(runtime.pinCurrents.wiper ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: ({ instance }) => {
    const angle = (Number(instance.props.position ?? 0.5) - 0.5) * 240;
    return (
      <g>
        <rect x={12} y={10} width={54} height={48} rx={6} fill="#1d4ed8" stroke="#0f172a" strokeWidth={2.2} />
        <circle cx={39} cy={34} r={14} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
        <line x1={39} y1={24} x2={39} y2={44} stroke="#0f172a" strokeWidth={3} strokeLinecap="round" transform={`rotate(${angle} 39 34)`} />
        {[18, 39, 60].map((x) => (
          <line key={x} x1={x} y1={58} x2={x} y2={76} stroke="#fb923c" strokeWidth={2.8} strokeLinecap="round" />
        ))}
      </g>
    );
  },
};

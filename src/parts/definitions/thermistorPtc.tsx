import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface PtcProps extends Record<string, unknown> {
  temperatureC: number;
  baseResistance: number;
}

export const thermistorPtcPart: PartDefinition<PtcProps> = {
  id: 'thermistor-ptc',
  name: 'Thermistor (PTC)',
  category: 'passive',
  description: 'Positive Temperature Coefficient thermistor / polyfuse (resistance increases sharply with temp).',
  pinoutNote: '2-pin non-polarized PTC thermistor.',
  tags: ['thermistor', 'ptc', 'polyfuse', 'temperature', 'passive'],
  width: 90,
  height: 56,
  defaultProps: { temperatureC: 25, baseResistance: 100 },
  propertySchema: [
    { key: 'temperatureC', label: 'Temperature (°C)', type: 'number', unit: '°C', min: -20, max: 140, step: 1 },
    { key: 'baseResistance', label: 'Base R @ 25°C', type: 'number', unit: 'Ω', min: 1, max: 10000, step: 10 },
  ],
  pins: [
    { id: 'a', name: 'Lead A', shortLabel: 'A', x: 0, y: 28, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Lead B', shortLabel: 'B', x: 90, y: 28, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: 'PTC Thermistor / Resettable Fuse',
    partNumber: 'PTC-MZ6',
    valueLabel: `${props.baseResistance} Ω @ 25°C`,
    category: 'Passives',
    approxCostUsd: 0.25,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const t = Number(instance.props.temperatureC ?? 25);
    const rBase = Math.max(1, Number(instance.props.baseResistance ?? 100));
    const r = t > 85 ? rBase * Math.pow(1.08, t - 85) * 3 : rBase * (1 + Math.max(0, t - 25) * 0.02);
    return [{ kind: 'resistor', id: `ptc_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: r, pinAId: 'a', pinBId: 'b' }];
  },
  getLiveReading: (runtime, props) => ({
    label: `${props.temperatureC ?? 25}°C • ${formatCurrent(Math.abs(runtime.pinCurrents.a ?? 0))}`,
    status: (props.temperatureC ?? 25) > 95 ? 'warning' : 'normal',
  }),
  renderSvg: ({ instance }) => (
    <g>
      <line x1={0} y1={28} x2={25} y2={28} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={65} y1={28} x2={90} y2={28} stroke="#fb923c" strokeWidth={2.8} />
      <rect x={24} y={13} width={42} height={30} rx={8} fill="#b45309" stroke="#0f172a" strokeWidth={2.2} />
      <text x={45} y={27} textAnchor="middle" fill="#f8fafc" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">PTC</text>
      <text x={45} y={36} textAnchor="middle" fill="#fef08a" fontSize={6.5} fontFamily="JetBrains Mono, monospace">{String(instance.props.temperatureC ?? 25)}°C</text>
    </g>
  ),
};

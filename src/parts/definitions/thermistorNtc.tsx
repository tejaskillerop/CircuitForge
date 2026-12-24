import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export interface ThermistorProps extends Record<string, unknown> {
  temperatureC: number;
  r25: number;
}

export const thermistorNtcPart: PartDefinition<ThermistorProps> = {
  id: 'thermistor-ntc',
  name: 'Thermistor (NTC 10k)',
  category: 'passive',
  description: 'Negative Temperature Coefficient thermistor (10kΩ @ 25°C, resistance drops as temp rises).',
  pinoutNote: '2-pin non-polarized NTC thermistor (Beta ≈ 3950K).',
  tags: ['thermistor', 'ntc', '10k', 'temperature', 'passive'],
  width: 90,
  height: 56,
  defaultProps: { temperatureC: 25, r25: 10000 },
  propertySchema: [
    { key: 'temperatureC', label: 'Temperature (°C)', type: 'number', unit: '°C', min: -20, max: 120, step: 1 },
    { key: 'r25', label: 'R @ 25°C', type: 'number', unit: 'Ω', min: 1000, max: 100000, step: 1000 },
  ],
  pins: [
    { id: 'a', name: 'Lead A', shortLabel: 'A', x: 0, y: 28, side: 'left', electricalType: 'passive' },
    { id: 'b', name: 'Lead B', shortLabel: 'B', x: 90, y: 28, side: 'right', electricalType: 'passive' },
  ],
  bomSpec: (props) => ({
    partName: 'NTC Thermistor MF52AT',
    partNumber: 'NTC-MF52-10K',
    valueLabel: `${props.r25} Ω @ 25°C`,
    category: 'Passives',
    approxCostUsd: 0.15,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const tK = Number(instance.props.temperatureC ?? 25) + 273.15;
    const r25 = Math.max(100, Number(instance.props.r25 ?? 10000));
    const r = r25 * Math.exp(3950 * (1 / tK - 1 / 298.15));
    return [{ kind: 'resistor', id: `ntc_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: r, pinAId: 'a', pinBId: 'b' }];
  },
  getLiveReading: (runtime, props) => {
    const tK = (props.temperatureC ?? 25) + 273.15;
    const r = Math.round((props.r25 ?? 10000) * Math.exp(3950 * (1 / tK - 1 / 298.15)));
    return { label: `${props.temperatureC ?? 25}°C • ${r}Ω • ${formatCurrent(Math.abs(runtime.pinCurrents.a ?? 0))}`, status: 'normal' };
  },
  renderSvg: ({ instance }) => (
    <g>
      <line x1={0} y1={28} x2={26} y2={28} stroke="#fb923c" strokeWidth={2.8} />
      <line x1={64} y1={28} x2={90} y2={28} stroke="#fb923c" strokeWidth={2.8} />
      <ellipse cx={45} cy={28} rx={20} ry={14} fill="#1e293b" stroke="#0f172a" strokeWidth={2.2} />
      <text x={45} y={26} textAnchor="middle" fill="#fb923c" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">NTC</text>
      <text x={45} y={35} textAnchor="middle" fill="#f8fafc" fontSize={6.5} fontFamily="JetBrains Mono, monospace">{String(instance.props.temperatureC ?? 25)}°C</text>
    </g>
  ),
};

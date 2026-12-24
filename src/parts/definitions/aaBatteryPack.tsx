import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const aaBatteryPackPart: PartDefinition = {
  id: 'aa-battery-pack',
  name: '2×AA Battery Pack (3.0V)',
  category: 'power',
  description: 'Compact 2×AA alkaline pack outputting 3.0V (0.4Ω internal R, safe for 3.3V logic).',
  pinoutNote: '2-wire 2×AA battery pack: Red (+) 3.0V, Black (-) GND.',
  tags: ['aa', 'battery', '3v', 'pack', 'power'],
  width: 106,
  height: 62,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'pos', name: 'Positive (+3.0V)', shortLabel: '+', x: 106, y: 20, side: 'right', electricalType: 'power', optional: false },
    { id: 'neg', name: 'Negative (-)', shortLabel: '-', x: 106, y: 42, side: 'right', electricalType: 'ground', optional: false },
  ],
  bomSpec: () => ({
    partName: '2×AA 3V Battery Pack w/ Leads',
    partNumber: 'BAT-2AA-3V',
    valueLabel: '3.0V Alkaline',
    category: 'Lab Tools',
    approxCostUsd: 1.0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'voltage_source', id: `aa2_${instance.instanceId}`, posNode: pinNetMap.pos, negNode: pinNetMap.neg, voltage: 3.0, seriesResistance: 0.4, posPinId: 'pos', negPinId: 'neg' },
  ],
  getLiveReading: (runtime) => ({ label: `3.0V • ${formatCurrent(Math.abs(runtime.pinCurrents.pos ?? 0))}`, status: 'normal' }),
  renderSvg: () => (
    <g>
      <rect x={8} y={8} width={88} height={46} rx={6} fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <rect x={14} y={14} width={76} height={14} rx={3} fill="#fb923c" />
      <rect x={14} y={32} width={76} height={14} rx={3} fill="#facc15" />
      <text x={52} y={24} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">2×AA 3.0V</text>
    </g>
  ),
};

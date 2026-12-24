import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const irfz44nPart: PartDefinition = {
  id: 'irfz44n',
  name: 'IRFZ44N N-MOSFET',
  category: 'ic',
  description: '55V / 49A N-channel power MOSFET (TO-220 G-D-S; needs Vgs >= 4.5V to turn on cleanly).',
  pinoutNote: 'IRFZ44N TO-220 front view (left-to-right): 1 = Gate (G), 2 = Drain (D / Tab), 3 = Source (S).',
  tags: ['irfz44n', 'mosfet', 'n-channel', 'to-220', 'power'],
  width: 90,
  height: 86,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'g', name: 'Pin 1: Gate (G)', shortLabel: 'G', x: 25, y: 86, side: 'bottom', electricalType: 'passive' },
    { id: 'd', name: 'Pin 2: Drain (D)', shortLabel: 'D', x: 45, y: 86, side: 'bottom', electricalType: 'passive', maxCurrentMa: 49000 },
    { id: 's', name: 'Pin 3: Source (S)', shortLabel: 'S', x: 65, y: 86, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: 'IRFZ44N N-Channel Power MOSFET (TO-220)',
    partNumber: 'IRFZ44NPBF',
    valueLabel: '55V / 49A / 17.5mΩ',
    category: 'Transistors & Power',
    approxCostUsd: 0.85,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime }) => {
    const vgs = (runtime.pinVoltages.g ?? 0) - (runtime.pinVoltages.s ?? 0);
    return [
      { kind: 'resistor', id: `z44_gs_${instance.instanceId}`, nodeA: pinNetMap.g, nodeB: pinNetMap.s, resistance: 1e7, pinAId: 'g', pinBId: 's' },
      { kind: 'resistor', id: `z44_ds_${instance.instanceId}`, nodeA: pinNetMap.d, nodeB: pinNetMap.s, resistance: vgs >= 4.0 ? 0.025 : vgs >= 3.0 ? 8.0 : 1e8, pinAId: 'd', pinBId: 's' },
    ];
  },
  getLiveReading: (runtime) => {
    const vgs = (runtime.pinVoltages.g ?? 0) - (runtime.pinVoltages.s ?? 0);
    return { label: `Vgs ${vgs.toFixed(1)}V • Id ${formatCurrent(Math.abs(runtime.pinCurrents.d ?? 0))}`, status: vgs > 2.0 && vgs < 4.0 ? 'warning' : 'normal' };
  },
  renderSvg: () => (
    <g>
      {[25, 45, 65].map((x) => (
        <line key={x} x1={x} y1={60} x2={x} y2={86} stroke="#fb923c" strokeWidth={2.8} />
      ))}
      <rect x={20} y={6} width={50} height={22} rx={3} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.8} />
      <circle cx={45} cy={16} r={4.5} fill="#334155" />
      <rect x={18} y={26} width={54} height={36} rx={4} fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <text x={45} y={44} textAnchor="middle" fill="#f8fafc" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">IRFZ44N</text>
      <text x={45} y={55} textAnchor="middle" fill="#38bdf8" fontSize={6} fontFamily="JetBrains Mono, monospace">G · D · S</text>
    </g>
  ),
};

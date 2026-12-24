import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export const scopeProbePart: PartDefinition = {
  id: 'scope-probe',
  name: 'Oscilloscope Probe Point',
  category: 'input',
  description: '10× / 10 MΩ oscilloscope test probe point displaying live node voltage.',
  pinoutNote: '2-pin 10× scope probe: Probe Tip (10 MΩ) and Ground Clip.',
  tags: ['oscilloscope', 'probe', 'test point', 'lab', 'measure'],
  width: 96,
  height: 58,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'tip', name: 'Scope Probe Tip', shortLabel: 'TIP', x: 0, y: 20, side: 'left', electricalType: 'analog', optional: false },
    { id: 'gnd_clip', name: 'Ground Alligator Clip', shortLabel: 'GND', x: 0, y: 40, side: 'left', electricalType: 'ground' },
  ],
  bomSpec: () => ({
    partName: '100 MHz 10× Oscilloscope Probe (Virtual)',
    partNumber: 'LAB-SCOPE-10X',
    valueLabel: '10 MΩ Test Point',
    category: 'Lab Tools',
    approxCostUsd: 0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `scp_${instance.instanceId}`, nodeA: pinNetMap.tip, nodeB: pinNetMap.gnd_clip, resistance: 10_000_000, pinAId: 'tip', pinBId: 'gnd_clip' },
  ],
  getLiveReading: (runtime) => ({
    label: `CH1 ${formatVoltage((runtime.pinVoltages.tip ?? 0) - (runtime.pinVoltages.gnd_clip ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: ({ runtime }) => {
    const dv = (runtime.pinVoltages.tip ?? 0) - (runtime.pinVoltages.gnd_clip ?? 0);
    return (
      <g>
        <rect x={14} y={8} width={74} height={42} rx={6} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
        <text x={51} y={26} textAnchor="middle" fill="#38bdf8" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">SCOPE TP</text>
        <text x={51} y={39} textAnchor="middle" fill="#facc15" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">{dv.toFixed(2)}V</text>
      </g>
    );
  },
};

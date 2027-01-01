import { PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';

export const hobbyGearMotorPart: PartDefinition = {
  id: 'hobby-gear-motor',
  name: 'TT Hobby Gear Motor (Yellow)',
  category: 'output',
  description: '1:48 geared DC robot wheel motor (3V–6V, ~150mA load, high stall torque).',
  pinoutNote: '2-pin brushed DC TT gearbox motor (Pos, Neg). Never drive straight from an MCU GPIO!',
  tags: ['motor', 'tt motor', 'gear motor', 'robot', 'wheel', 'output'],
  model3d: { kind: 'hobby-gear-motor' },
  width: 112,
  height: 66,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'pos', name: 'Terminal +', shortLabel: '+', x: 0, y: 22, side: 'left', electricalType: 'passive', isInductiveLoad: true },
    { id: 'neg', name: 'Terminal -', shortLabel: '-', x: 0, y: 44, side: 'left', electricalType: 'passive', isInductiveLoad: true },
  ],
  bomSpec: () => ({
    partName: 'Yellow TT Dual-Shaft Gear Motor (1:48)',
    partNumber: 'TT-GEAR-48',
    valueLabel: '3–6V / 150mA',
    category: 'Motors & Actuators',
    approxCostUsd: 2.0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tt_${instance.instanceId}`, nodeA: pinNetMap.pos, nodeB: pinNetMap.neg, resistance: 24, pinAId: 'pos', pinBId: 'neg' },
  ],
  getLiveReading: (runtime) => ({
    label: `${formatVoltage(Math.abs((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0)))} • ${formatCurrent(Math.abs(runtime.pinCurrents.pos ?? 0))}`,
    status: 'normal',
  }),
  renderSvg: ({ runtime, isRunning }) => {
    const v = Math.abs((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0));
    return (
      <g>
        <rect x={14} y={14} width={78} height={38} rx={6} fill="#eab308" stroke="#0f172a" strokeWidth={2.2} />
        <circle cx={92} cy={33} r={12} fill="#f8fafc" stroke="#0f172a" strokeWidth={1.8} />
        <text x={50} y={36} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{isRunning && v > 1 ? 'SPIN' : 'TT 1:48'}</text>
      </g>
    );
  },
};

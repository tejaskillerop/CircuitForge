import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const vibrationMotorPart: PartDefinition = {
  id: 'vibration-motor',
  name: 'Coin Vibration Motor (3V)',
  category: 'output',
  description: '10×2.7mm flat coin ERM haptic vibration motor (3.0V nominal, ~75mA).',
  pinoutNote: '2-wire coin ERM motor: Red (+), Blue/Black (-).',
  tags: ['vibration', 'haptic', 'erm', 'coin motor', '3v', 'output'],
  model3d: { kind: 'vibration-motor' },
  width: 76,
  height: 70,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'pos', name: 'Red (+3V)', shortLabel: '+', x: 76, y: 24, side: 'right', electricalType: 'passive', isInductiveLoad: true },
    { id: 'neg', name: 'Blue/Black (-)', shortLabel: '-', x: 76, y: 46, side: 'right', electricalType: 'passive', isInductiveLoad: true },
  ],
  bomSpec: () => ({
    partName: '1027 Flat Coin Vibration Motor (3V)',
    partNumber: 'ERM-1027-3V',
    valueLabel: '3.0V / 75mA',
    category: 'Motors & Actuators',
    approxCostUsd: 0.9,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `vib_${instance.instanceId}`, nodeA: pinNetMap.pos, nodeB: pinNetMap.neg, resistance: 40, pinAId: 'pos', pinBId: 'neg' },
  ],
  getLiveReading: (runtime) => {
    const dv = Math.abs((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0));
    return { label: `${dv.toFixed(1)}V • ${formatCurrent(Math.abs(runtime.pinCurrents.pos ?? 0))}`, status: dv > 3.8 ? 'danger' : 'normal' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const on = isRunning && Math.abs((runtime.pinVoltages.pos ?? 0) - (runtime.pinVoltages.neg ?? 0)) >= 1.5;
    return (
      <g>
        <circle cx={36} cy={35} r={22} fill="#cbd5e1" stroke="#0f172a" strokeWidth={2.4} />
        <circle cx={36} cy={35} r={8} fill={on ? '#fb923c' : '#475569'} />
        <text x={36} y={50} textAnchor="middle" fill="#0f172a" fontSize={6} fontWeight={800}>VIB 3V</text>
      </g>
    );
  },
};

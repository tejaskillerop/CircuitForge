import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const solenoidPart: PartDefinition = {
  id: 'solenoid',
  name: '12V Push-Pull Solenoid',
  category: 'output',
  description: 'Electromagnetic 12V linear actuator coil (~24Ω, requires MOSFET/transistor + flyback diode!).',
  pinoutNote: '2-lead DC solenoid coil (non-polarized). Always add a 1N4007 flyback diode across leads!',
  tags: ['solenoid', 'actuator', 'lock', 'electromagnet', '12v', 'inductive'],
  width: 112,
  height: 62,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'a', name: 'Coil Lead A', shortLabel: 'A', x: 0, y: 31, side: 'left', electricalType: 'passive', isInductiveLoad: true },
    { id: 'b', name: 'Coil Lead B', shortLabel: 'B', x: 112, y: 31, side: 'right', electricalType: 'passive', isInductiveLoad: true },
  ],
  bomSpec: () => ({
    partName: '12V Push-Pull Linear Solenoid (JF-0530B)',
    partNumber: 'JF-0530B-12V',
    valueLabel: '12V / 300mA / 5N',
    category: 'Motors & Actuators',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `sol_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.b, resistance: 24, pinAId: 'a', pinBId: 'b' },
  ],
  getLiveReading: (runtime) => {
    const dv = Math.abs((runtime.pinVoltages.a ?? 0) - (runtime.pinVoltages.b ?? 0));
    return { label: dv >= 6 ? `ACTIVE • ${formatCurrent(Math.abs(runtime.pinCurrents.a ?? 0))}` : 'IDLE', status: 'normal' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const active = isRunning && Math.abs((runtime.pinVoltages.a ?? 0) - (runtime.pinVoltages.b ?? 0)) >= 6;
    return (
      <g>
        <line x1={0} y1={31} x2={20} y2={31} stroke="#fb923c" strokeWidth={2.8} />
        <line x1={92} y1={31} x2={112} y2={31} stroke="#fb923c" strokeWidth={2.8} />
        <rect x={20} y={14} width={60} height={34} rx={5} fill="#334155" stroke="#0f172a" strokeWidth={2.2} />
        <rect x={active ? 80 : 72} y={24} width={20} height={14} rx={2} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
        <text x={50} y={34} textAnchor="middle" fill="#f8fafc" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">SOLENOID</text>
      </g>
    );
  },
};

import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const passiveBuzzerPart: PartDefinition = {
  id: 'passive-buzzer',
  name: 'Passive Piezo Buzzer',
  category: 'output',
  description: 'Passive piezo transducer (requires PWM / tone() square wave to play variable melodies).',
  pinoutNote: '2-pin passive piezo buzzer (16Ω–42Ω coil/piezo). Needs tone()/PWM signal, not plain DC.',
  tags: ['buzzer', 'passive', 'piezo', 'tone', 'pwm', 'sound'],
  width: 72,
  height: 70,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'pos', name: 'Signal (+)', shortLabel: '+', x: 24, y: 70, side: 'bottom', electricalType: 'pwm' },
    { id: 'neg', name: 'Ground (-)', shortLabel: '-', x: 48, y: 70, side: 'bottom', electricalType: 'ground' },
  ],
  bomSpec: () => ({
    partName: 'Passive Piezo Buzzer (12mm)',
    partNumber: 'PS1240-PASSIVE',
    valueLabel: 'PWM Tone Driven',
    category: 'LEDs & Displays',
    approxCostUsd: 0.35,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `pbuz_${instance.instanceId}`, nodeA: pinNetMap.pos, nodeB: pinNetMap.neg, resistance: 42, pinAId: 'pos', pinBId: 'neg' },
  ],
  getLiveReading: (runtime) => ({ label: `Passive • ${formatCurrent(Math.abs(runtime.pinCurrents.pos ?? 0))}`, status: 'normal' }),
  renderSvg: () => (
    <g>
      <line x1={24} y1={52} x2={24} y2={70} stroke="#fb923c" strokeWidth={2.6} />
      <line x1={48} y1={52} x2={48} y2={70} stroke="#94a3b8" strokeWidth={2.6} />
      <circle cx={36} cy={32} r={22} fill="#18181b" stroke="#0f172a" strokeWidth={2.2} />
      <circle cx={36} cy={32} r={6} fill="#334155" stroke="#fb923c" strokeWidth={1.2} />
    </g>
  ),
};

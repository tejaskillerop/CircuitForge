import { PartDefinition } from '../types';
import { formatCurrent } from '@/engine/mnaSolver';

export const speakerPart: PartDefinition = {
  id: 'speaker',
  name: '8Ω Mini Speaker (0.5W)',
  category: 'output',
  description: '8Ω 0.5W dynamic loudspeaker — use an amplifier or series capacitor, not a bare MCU pin!',
  pinoutNote: '2-terminal 8Ω dynamic speaker (+ and -).',
  tags: ['speaker', '8 ohm', 'audio', 'sound', 'output'],
  width: 84,
  height: 76,
  defaultProps: {},
  propertySchema: [],
  pins: [
    { id: 'pos', name: 'Speaker +', shortLabel: '+', x: 26, y: 76, side: 'bottom', electricalType: 'passive' },
    { id: 'neg', name: 'Speaker -', shortLabel: '-', x: 58, y: 76, side: 'bottom', electricalType: 'passive' },
  ],
  bomSpec: () => ({
    partName: '8Ω 0.5W Miniature Dynamic Speaker',
    partNumber: 'SPK-8R-0.5W',
    valueLabel: '8Ω / 0.5W',
    category: 'LEDs & Displays',
    approxCostUsd: 0.85,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `spk_${instance.instanceId}`, nodeA: pinNetMap.pos, nodeB: pinNetMap.neg, resistance: 8.0, pinAId: 'pos', pinBId: 'neg' },
  ],
  getLiveReading: (runtime) => ({ label: `8Ω • ${formatCurrent(Math.abs(runtime.pinCurrents.pos ?? 0))}`, status: 'normal' }),
  renderSvg: () => (
    <g>
      <circle cx={42} cy={36} r={26} fill="#334155" stroke="#0f172a" strokeWidth={2.4} />
      <circle cx={42} cy={36} r={19} fill="#18181b" stroke="#475569" strokeWidth={1.2} />
      <circle cx={42} cy={36} r={7} fill="#090d16" />
    </g>
  ),
};

import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'off_n1', name: 'Pin 1: OFFSET NULL 1', shortLabel: 'ON1', type: 'analog', optional: true },
    { id: 'in_neg', name: 'Pin 2: -IN Inverting Input', shortLabel: 'IN-', type: 'analog' },
    { id: 'in_pos', name: 'Pin 3: +IN Non-Inverting Input', shortLabel: 'IN+', type: 'analog' },
    { id: 'v_neg', name: 'Pin 4: V- Negative Rail / GND', shortLabel: 'V-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'off_n2', name: 'Pin 5: OFFSET NULL 2', shortLabel: 'ON2', type: 'analog', optional: true },
    { id: 'out', name: 'Pin 6: OUTPUT Op-Amp Output', shortLabel: 'OUT', type: 'output' },
    { id: 'v_pos', name: 'Pin 7: V+ Positive Rail (±5V..±18V)', shortLabel: 'V+', type: 'power', maxV: 36, optional: false },
    { id: 'nc', name: 'Pin 8: NC No Connection', shortLabel: 'NC', type: 'passive', optional: true },
  ] as SimplePinSpec[],
  84,
  18,
  16
);

export const icLm741Part: PartDefinition = {
  id: 'ic-lm741',
  name: 'LM741 Classic Single Op-Amp (DIP-8)',
  category: 'ic',
  subcategory: 'Timers & Op-Amps',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/lm741.pdf',
  description: 'Texas Instruments LM741CN general-purpose compensated operational amplifier (DIP-8, simplified).',
  pinoutNote: 'Datasheet Ref: TI LM741CN DIP-8 (ON1, IN-, IN+, V- left; ON2, OUT, V+, NC right).',
  tags: ['lm741', '741', 'op-amp', 'analog', 'comparator', 'dip8', 'ti'],
  width: 84,
  height: 84,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI LM741CN General-Purpose Op-Amp', partNumber: 'LM741CN/NOPB', valueLabel: '±18V Single Op-Amp DIP-8', category: 'ICs & Logic', approxCostUsd: 0.55 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `lm741_q_${instance.instanceId}`, nodeA: pinNetMap.v_pos, nodeB: pinNetMap.v_neg, resistance: 5500, pinAId: 'v_pos', pinBId: 'v_neg' },
  ],
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `Rail ${((runtime.pinVoltages.v_pos ?? 0) - (runtime.pinVoltages.v_neg ?? 0)).toFixed(1)}V` }),
  renderSvg: () => <GrittyDipIcBody width={84} height={84} title="LM741" subtitle="OP-AMP" />,
};

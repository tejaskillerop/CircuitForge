import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'out1', name: 'Pin 1: 1OUT', shortLabel: 'O1', type: 'output' },
    { id: 'in1_neg', name: 'Pin 2: 1IN-', shortLabel: '1-', type: 'analog' },
    { id: 'in1_pos', name: 'Pin 3: 1IN+', shortLabel: '1+', type: 'analog' },
    { id: 'vcc_pos', name: 'Pin 4: VCC+ Positive Supply', shortLabel: 'V+', type: 'power', maxV: 36, optional: false },
    { id: 'in2_pos', name: 'Pin 5: 2IN+', shortLabel: '2+', type: 'analog' },
    { id: 'in2_neg', name: 'Pin 6: 2IN-', shortLabel: '2-', type: 'analog' },
    { id: 'out2', name: 'Pin 7: 2OUT', shortLabel: 'O2', type: 'output' },
  ] as SimplePinSpec[],
  [
    { id: 'out3', name: 'Pin 8: 3OUT', shortLabel: 'O3', type: 'output' },
    { id: 'in3_neg', name: 'Pin 9: 3IN-', shortLabel: '3-', type: 'analog' },
    { id: 'in3_pos', name: 'Pin 10: 3IN+', shortLabel: '3+', type: 'analog' },
    { id: 'vcc_neg', name: 'Pin 11: VCC- Negative Supply / GND', shortLabel: 'V-', type: 'ground', optional: false },
    { id: 'in4_pos', name: 'Pin 12: 4IN+', shortLabel: '4+', type: 'analog' },
    { id: 'in4_neg', name: 'Pin 13: 4IN-', shortLabel: '4-', type: 'analog' },
    { id: 'out4', name: 'Pin 14: 4OUT', shortLabel: 'O4', type: 'output' },
  ] as SimplePinSpec[],
  86,
  18,
  16
);

export const icTl074Part: PartDefinition = {
  id: 'ic-tl074',
  name: 'TL074 Quad Low-Noise JFET Op-Amp',
  category: 'ic',
  subcategory: 'Timers & Op-Amps',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/tl074.pdf',
  description: 'TI TL074CN quad high-slew-rate JFET operational amplifier for audio mixers & active filters (DIP-14).',
  pinoutNote: 'Datasheet Ref: TI TL074CN DIP-14 pins 1..14 (VCC+ at pin 4, VCC- at pin 11).',
  tags: ['tl074', 'op-amp', 'jfet', 'quad', 'audio', 'synth', 'ti'],
  width: 86,
  height: 132,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI TL074CN Quad JFET Op-Amp', partNumber: 'TL074CN', valueLabel: 'Low-Noise Audio DIP-14', category: 'ICs & Logic', approxCostUsd: 0.75 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tl074_q_${instance.instanceId}`, nodeA: pinNetMap.vcc_pos, nodeB: pinNetMap.vcc_neg, resistance: 1600, pinAId: 'vcc_pos', pinBId: 'vcc_neg' },
  ],
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `Rail ${((runtime.pinVoltages.vcc_pos ?? 0) - (runtime.pinVoltages.vcc_neg ?? 0)).toFixed(1)}V` }),
  renderSvg: () => <GrittyDipIcBody width={86} height={132} title="TL074" subtitle="QUAD JFET" accent="#22d3ee" />,
};

import { MnaElement, PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'i1', name: '1B Base Input 1', shortLabel: 'I1', type: 'digital' },
    { id: 'i2', name: '2B Base Input 2', shortLabel: 'I2', type: 'digital' },
    { id: 'i3', name: '3B Base Input 3', shortLabel: 'I3', type: 'digital' },
    { id: 'i4', name: '4B Base Input 4', shortLabel: 'I4', type: 'digital' },
    { id: 'i5', name: '5B Base Input 5', shortLabel: 'I5', type: 'digital' },
    { id: 'i6', name: '6B Base Input 6', shortLabel: 'I6', type: 'digital' },
    { id: 'i7', name: '7B Base Input 7', shortLabel: 'I7', type: 'digital' },
    { id: 'i8', name: '8B Base Input 8', shortLabel: 'I8', type: 'digital' },
    { id: 'gnd', name: 'GND Common Emitter (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'com', name: 'COM Flyback Diode Rail (50V Max)', shortLabel: 'COM', type: 'power', maxV: 50 },
    { id: 'o8', name: '8C Darlington Sink Out 8', shortLabel: 'O8', type: 'output', maxV: 50, maxMa: 500 },
    { id: 'o7', name: '7C Darlington Sink Out 7', shortLabel: 'O7', type: 'output', maxV: 50, maxMa: 500 },
    { id: 'o6', name: '6C Darlington Sink Out 6', shortLabel: 'O6', type: 'output', maxV: 50, maxMa: 500 },
    { id: 'o5', name: '5C Darlington Sink Out 5', shortLabel: 'O5', type: 'output', maxV: 50, maxMa: 500 },
    { id: 'o4', name: '4C Darlington Sink Out 4', shortLabel: 'O4', type: 'output', maxV: 50, maxMa: 500 },
    { id: 'o3', name: '3C Darlington Sink Out 3', shortLabel: 'O3', type: 'output', maxV: 50, maxMa: 500 },
    { id: 'o2', name: '2C Darlington Sink Out 2', shortLabel: 'O2', type: 'output', maxV: 50, maxMa: 500 },
    { id: 'o1', name: '1C Darlington Sink Out 1', shortLabel: 'O1', type: 'output', maxV: 50, maxMa: 500 },
  ] as SimplePinSpec[],
  86,
  18,
  16
);

export const uln2803Part: PartDefinition = {
  id: 'uln2803',
  name: 'ULN2803A 8-Ch Darlington Driver',
  category: 'ic',
  subcategory: 'Drivers & Expanders',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/uln2803a.pdf',
  description: '8-channel 50V 500mA NPN Darlington sink transistor array with integrated clamp diodes (DIP-18).',
  pinoutNote: 'Datasheet Ref: TI ULN2803A DIP-18 (I1..I8, GND left; COM, O8..O1 right bottom-up).',
  tags: ['uln2803', 'darlington', 'relay-driver', 'sink', 'array', '50v', 'ti'],
  width: 86,
  height: 164,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'ULN2803APG 8-Ch Darlington Array', partNumber: 'ULN2803APG', valueLabel: '50V • 500mA ×8 DIP-18', category: 'Drivers', approxCostUsd: 0.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    for (let ch = 1; ch <= 8; ch++) {
      const inNet = pinNetMap[`i${ch}`];
      const outNet = pinNetMap[`o${ch}`];
      const gndNet = pinNetMap.gnd;
      if (inNet && gndNet) {
        out.push({ kind: 'resistor' as const, id: `u2803_b_${instance.instanceId}_${ch}`, nodeA: inNet, nodeB: gndNet, resistance: 2700, pinAId: `i${ch}`, pinBId: 'gnd' });
      }
      if (inNet && outNet && gndNet) {
        out.push({
          kind: 'npn_transistor',
          id: `u2803_q_${instance.instanceId}_${ch}`,
          baseNode: inNet,
          collectorNode: outNet,
          emitterNode: gndNet,
          beta: 1000,
          vbeOn: 1.3,
        });
      }
    }
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime) => {
    const active = [1, 2, 3, 4, 5, 6, 7, 8].filter((c) => (runtime.pinVoltages[`i${c}`] ?? 0) > 2).length;
    return { label: `${active}/8 Channels ON` };
  },
  renderSvg: () => <GrittyDipIcBody width={86} height={164} title="ULN2803" subtitle="8× 500mA" />,
};

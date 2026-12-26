import { MnaElement, PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'gain1', name: 'Pin 1: GAIN Set A', shortLabel: 'G1', type: 'passive' },
    { id: 'in_neg', name: 'Pin 2: -INPUT Inverting', shortLabel: 'IN-', type: 'analog' },
    { id: 'in_pos', name: 'Pin 3: +INPUT Non-Inverting', shortLabel: 'IN+', type: 'analog' },
    { id: 'gnd', name: 'Pin 4: GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'out', name: 'Pin 5: VOUT Audio Amp Output (VCC/2 Bias)', shortLabel: 'OUT', type: 'output' },
    { id: 'vcc', name: 'Pin 6: VS / VCC Supply (4V–12V)', shortLabel: 'VS', type: 'power', maxV: 12, optional: false },
    { id: 'bypass', name: 'Pin 7: BYPASS Decouple Cap', shortLabel: 'BYP', type: 'analog' },
    { id: 'gain8', name: 'Pin 8: GAIN Set B', shortLabel: 'G8', type: 'passive' },
  ] as SimplePinSpec[],
  84,
  18,
  16
);

export const icLm386Part: PartDefinition = {
  id: 'ic-lm386',
  name: 'LM386 Low-Voltage Audio Power Amp (DIP-8)',
  category: 'ic',
  subcategory: 'Timers & Op-Amps',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/lm386.pdf',
  description: 'TI LM386N-1 325mW speaker power amp (4V–12V, gain 20x–200x). DC quiescent VCC/2 bias modeled cleanly.',
  pinoutNote: 'Datasheet Ref: TI LM386 DIP-8 (GAIN, IN-, IN+, GND left; VOUT, VS, BYPASS, GAIN right).',
  tags: ['lm386', 'audio', 'amplifier', 'op-amp', 'speaker', 'dip8'],
  width: 84,
  height: 84,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'LM386N-1 Low-Voltage Audio Power Amp', partNumber: 'LM386N-1/NOPB', valueLabel: '4–12V 20x–200x DIP-8', category: 'ICs & Logic', approxCostUsd: 0.85 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [
      { kind: 'resistor', id: `lm386_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1250, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    if (pinNetMap.out && pinNetMap.gnd) {
      out.push({ kind: 'voltage_source', id: `lm386_o_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: 2.5, seriesResistance: 4, posPinId: 'out', negPinId: 'gnd' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'LM386', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4, maxV: 12 })],
  getLiveReading: (runtime) => ({ label: `Out ${(runtime.pinVoltages.out ?? 0).toFixed(2)}V • VS ${(runtime.pinVoltages.vcc ?? 0).toFixed(1)}V` }),
  renderSvg: () => <GrittyDipIcBody width={84} height={84} title="LM386" subtitle="AUDIO AMP" accent="#38bdf8" />,
};

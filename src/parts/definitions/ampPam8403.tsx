import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'vcc', name: 'VCC +5V Supply (2.5V–5.5V Max!)', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
      { id: 'gnd', name: 'GND Audio/Power Ground', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'lin', name: 'L IN Left Audio Input', shortLabel: 'LIN', type: 'analog' },
      { id: 'rin', name: 'R IN Right Audio Input', shortLabel: 'RIN', type: 'analog' },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 92, startOffset: 24, pitch: 24 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'l_pos', name: 'L+ Left Speaker + (BTL)', shortLabel: 'L+', type: 'output' },
      { id: 'l_neg', name: 'L- Left Speaker - (Do NOT tie GND!)', shortLabel: 'L-', type: 'output' },
      { id: 'r_pos', name: 'R+ Right Speaker + (BTL)', shortLabel: 'R+', type: 'output' },
      { id: 'r_neg', name: 'R- Right Speaker - (Do NOT tie GND!)', shortLabel: 'R-', type: 'output' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 24, pitch: 24 }
  ),
];

export const ampPam8403Part: PartDefinition = {
  id: 'amp-pam8403',
  name: 'PAM8403 3W+3W Stereo Class-D Amp',
  category: 'output',
  subcategory: 'Audio & Displays',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.diodes.com/assets/Datasheets/PAM8403.pdf',
  description: 'Ultra-tiny filterless 3W+3W Class-D stereo amplifier (2.5V–5.5V strictly!). BTL outputs must not touch GND.',
  pinoutNote: 'Datasheet Ref: PAM8403 Module (VCC, GND, LIN, RIN bottom; L+/L-/R+/R- BTL speakers top).',
  tags: ['pam8403', 'amplifier', 'audio', 'class-d', 'stereo', '3w', 'speaker'],
  width: 126,
  height: 92,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'PAM8403 3W+3W Class-D Audio Amp', partNumber: 'MOD-PAM8403', valueLabel: '2.5–5.5V • 3W×2', category: 'Audio', approxCostUsd: 0.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [
      { kind: 'resistor', id: `pam8403_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 450, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'PAM8403', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.5, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 5.5 ? 'OVER-VOLT (>5.5V)' : `5V Stereo BTL` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={126} height={92} title="PAM8403" subtitle="3W+3W Class-D" pcbColor="#b91c1c" chipLabel="PAM8403" isRunning={isRunning} />
  ),
};

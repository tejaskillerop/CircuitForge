import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND Black (Pin 1)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'v12', name: '+12V Supply Yellow (Pin 2)', shortLabel: '12V', type: 'power', maxV: 14, optional: false },
    { id: 'tach', name: 'TACH RPM Sense Open-Collector Green (Pin 3)', shortLabel: 'TAC', type: 'output' },
    { id: 'pwm', name: 'PWM 25kHz Speed Control Blue (Pin 4)', shortLabel: 'PWM', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 24, pitch: 22 }
);

export const fan12vPwmPart: PartDefinition = {
  id: 'fan-12v-pwm',
  name: '12V 4-Pin PWM Brushless Cooling Fan',
  category: 'output',
  subcategory: 'Motors & Actuators',
  modelQuality: 'full',
  datasheetUrl: 'https://noctua.at/en/what-pin-configuration-do-noctua-fans-use',
  description: 'Standard Intel/Noctua 4-wire 12V cooling fan with tachometer pulse & 25kHz PWM speed input.',
  pinoutNote: 'Datasheet Ref: Intel 4-Wire Spec (Pin 1 GND, Pin 2 +12V, Pin 3 TACH, Pin 4 PWM).',
  tags: ['fan', '12v', 'pwm', 'cooling', 'tach', 'noctua', 'pc-fan'],
  model3d: { kind: 'fan-12v-pwm' },
  width: 114,
  height: 92,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '12V 4-Pin PWM Brushless Fan (80mm)', partNumber: 'FAN-12V-4P', valueLabel: '12V DC • 150mA PWM', category: 'Actuators', approxCostUsd: 6.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!pinNetMap.v12 || !pinNetMap.gnd) return [];
    return [{ kind: 'resistor', id: `fan12_${instance.instanceId}`, nodeA: pinNetMap.v12, nodeB: pinNetMap.gnd, resistance: 80, pinAId: 'v12', pinBId: 'gnd' }];
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: '12V PWM Fan', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'v12', minV: 7, maxV: 14 })],
  getLiveReading: (runtime) => {
    const v = (runtime.pinVoltages.v12 ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const pwm = runtime.pinVoltages.pwm ?? 3.3;
    const rpm = v >= 6 ? Math.round(600 + (pwm / 5) * 1800) : 0;
    return { label: rpm > 0 ? `${rpm} RPM` : 'Fan Off' };
  },
  renderSvg: ({ runtime, isRunning }) => {
    const v = (runtime.pinVoltages.v12 ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return <IllustratedModuleBody width={114} height={92} title="12V FAN" subtitle={v >= 6 ? 'SPINNING' : '4-Wire PWM'} pcbColor="#1e293b" chipLabel="FAN" chipShape="can" isRunning={isRunning && v >= 6} />;
  },
};

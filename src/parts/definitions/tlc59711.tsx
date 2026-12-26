import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'v_plus', name: 'V+ LED Anode Rail (4V–17V)', shortLabel: 'V+', type: 'power', maxV: 17 },
    { id: 'vcc', name: 'VCC Logic Supply (3.0V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'ci', name: 'CI Serial Clock Input', shortLabel: 'CI', type: 'digital' },
    { id: 'di', name: 'DI Serial Data Input', shortLabel: 'DI', type: 'digital' },
    { id: 'gnd', name: 'GND Common Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 22, pitch: 20 }
);

export const tlc59711Part: PartDefinition = {
  id: 'tlc59711',
  name: 'TLC59711 12-Ch 16-Bit PWM Driver',
  category: 'ic',
  subcategory: 'Drivers & Expanders',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/tlc59711.pdf',
  description: 'TI 12-channel 16-bit constant-current PWM LED driver breakout up to 17V V+ (simplified).',
  pinoutNote: 'Datasheet Ref: Adafruit TLC59711 Breakout (V+, VCC, CI, DI, GND).',
  tags: ['tlc59711', 'pwm', 'led-driver', '16-bit', '12-ch', 'ti'],
  width: 126,
  height: 90,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI TLC59711 12-Ch 16-Bit PWM Driver', partNumber: 'ADA-1455', valueLabel: '16-Bit • 17V Max', category: 'Drivers', approxCostUsd: 7.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tlc59711_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1800, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [
    ({ instance, pinNetMap, runtime }) => [
      ...checkSupplyBounds({ name: 'TLC59711 VCC', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 }),
      ...checkSupplyBounds({ name: 'TLC59711 V+', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'v_plus', minV: 4.0, maxV: 17 }),
    ],
  ],
  getLiveReading: (runtime) => ({ label: `V+ ${(runtime.pinVoltages.v_plus ?? 0).toFixed(1)}V • CI ${(runtime.pinVoltages.ci ?? 0).toFixed(1)}V` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={126} height={90} title="TLC59711" subtitle="12-Ch 16-Bit" pcbColor="#0f172a" chipLabel="TLC59711" accent="#38bdf8" isRunning={isRunning} />
  ),
};

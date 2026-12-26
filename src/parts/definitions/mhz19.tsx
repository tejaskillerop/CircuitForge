import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vin', name: 'VIN (+5V Heater Supply)', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'tx', name: 'TX (UART Out 3.3V)', shortLabel: 'TX', type: 'output', maxV: 3.6 },
    { id: 'rx', name: 'RX (UART In 3.3V)', shortLabel: 'RX', type: 'digital', maxV: 3.6 },
    { id: 'pwm', name: 'PWM Duty Output', shortLabel: 'PWM', type: 'pwm', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 24, pitch: 20 }
);

export const mhz19Part: PartDefinition<{ co2Ppm: number }> = {
  id: 'mhz19',
  name: 'MH-Z19 NDIR CO2 Sensor',
  category: 'input',
  subcategory: 'Gas & Water',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.winsen-sensor.com/d/files/infrared-gas-sensor/mh-z19b-co2-ver1_0.pdf',
  description: 'True non-dispersive infrared (NDIR) CO2 concentration module (`400–5000 ppm`, UART + PWM).',
  pinoutNote: 'Datasheet Ref: Winsen MH-Z19B (VIN 5V, GND, TX, RX, PWM). CO2 ppm slider included.',
  tags: ['mhz19', 'mh-z19b', 'co2', 'ndir', 'infrared', 'uart'],
  width: 132,
  height: 90,
  defaultProps: { co2Ppm: 820 },
  propertySchema: [{ key: 'co2Ppm', label: 'CO2 (ppm)', type: 'number', min: 400, max: 5000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Winsen MH-Z19B NDIR CO2 Module', partNumber: 'MH-Z19B', valueLabel: '5V • 400–5000 ppm', category: 'Sensors', approxCostUsd: 21.0 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: 'vin', analogPin: 'pwm', ratio: Number(instance.props.co2Ppm ?? 820) / 5000, loadOhms: 85 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MH-Z19 CO2', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vin', minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vin ?? 0) > 4.2 ? `CO2 ${props.co2Ppm}ppm` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={132} height={90} title="MH-Z19B" subtitle={`${instance.props.co2Ppm} ppm`} pcbColor="#92400e" chipShape="can" isRunning={isRunning} />,
};

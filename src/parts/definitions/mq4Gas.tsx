import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (+5V Heater)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'do', name: 'DO Comparator Out', shortLabel: 'DO', type: 'digital' },
    { id: 'ao', name: 'AO Analog Out', shortLabel: 'AO', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 92, startOffset: 24, pitch: 22 }
);

export const mq4GasPart: PartDefinition<{ ch4Ppm: number }> = {
  id: 'mq4-gas',
  name: 'MQ-4 Methane / CNG Sensor',
  category: 'input',
  subcategory: 'Gas & Water',
  modelQuality: 'full',
  datasheetUrl: 'https://www.sparkfun.com/datasheets/Sensors/Biometric/MQ-4.pdf',
  description: 'Methane / natural gas SnO2 sensor module with 5V internal heater & analog/comparator outputs.',
  pinoutNote: 'Datasheet Ref: Hanwei MQ-4 (VCC, GND, DO, AO). Real 5V heater draw + proportional AO voltage.',
  tags: ['mq-4', 'mq4', 'methane', 'cng', 'gas', 'leak'],
  width: 118,
  height: 92,
  defaultProps: { ch4Ppm: 250 },
  propertySchema: [{ key: 'ch4Ppm', label: 'Methane CH4 (ppm)', type: 'number', min: 0, max: 5000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MQ-4 Methane / CNG Gas Sensor Module', partNumber: 'MQ-4', valueLabel: '5V Heater • AO/DO', category: 'Sensors', approxCostUsd: 3.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'ao', ratio: Number(instance.props.ch4Ppm ?? 250) / 5000, vRef: 4.5, loadOhms: 33 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MQ-4 Methane', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.ch4Ppm}ppm (${(runtime.pinVoltages.ao ?? 0).toFixed(2)}V)` }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={118} height={92} title="MQ-4 CH4" subtitle={`${instance.props.ch4Ppm} ppm`} pcbColor="#991b1b" chipShape="mesh" isRunning={isRunning} />,
};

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

export const mq3GasPart: PartDefinition<{ alcoholPpm: number }> = {
  id: 'mq3-gas',
  name: 'MQ-3 Alcohol Sensor',
  category: 'input',
  subcategory: 'Gas & Water',
  modelQuality: 'full',
  datasheetUrl: 'https://www.sparkfun.com/datasheets/Sensors/Biometric/MQ-3.pdf',
  description: 'SnO2 breath-alcohol gas module with 33Ω 5V heater & analog/digital comparator outputs.',
  pinoutNote: 'Datasheet Ref: Hanwei MQ-3 (VCC, GND, DO, AO). Real 5V heater load + proportional AO voltage in MNA!',
  tags: ['mq-3', 'mq3', 'alcohol', 'ethanol', 'breathalyzer', 'gas'],
  width: 118,
  height: 92,
  defaultProps: { alcoholPpm: 80 },
  propertySchema: [{ key: 'alcoholPpm', label: 'Alcohol Vapor (ppm)', type: 'number', min: 0, max: 500 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MQ-3 Alcohol Gas Sensor Module', partNumber: 'MQ-3', valueLabel: '5V Heater • AO/DO', category: 'Sensors', approxCostUsd: 3.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'ao', ratio: Number(instance.props.alcoholPpm ?? 80) / 500, vRef: 4.5, loadOhms: 33 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MQ-3 Gas', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.alcoholPpm}ppm (${(runtime.pinVoltages.ao ?? 0).toFixed(2)}V)` }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={118} height={92} title="MQ-3 ALC" subtitle={`${instance.props.alcoholPpm} ppm`} pcbColor="#1d4ed8" chipShape="mesh" isRunning={isRunning} />,
};

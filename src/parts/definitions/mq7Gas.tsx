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

export const mq7GasPart: PartDefinition<{ coPpm: number }> = {
  id: 'mq7-gas',
  name: 'MQ-7 Carbon Monoxide (CO)',
  category: 'input',
  subcategory: 'Gas & Water',
  modelQuality: 'full',
  datasheetUrl: 'https://www.sparkfun.com/datasheets/Sensors/Biometric/MQ-7.pdf',
  description: 'Carbon monoxide (CO) SnO2 safety alarm module (`20–2000 ppm`, AO/DO outputs).',
  pinoutNote: 'Datasheet Ref: Hanwei MQ-7 (VCC, GND, DO, AO). Real 5V heater load & AO voltage response.',
  tags: ['mq-7', 'mq7', 'co', 'carbon monoxide', 'gas', 'safety'],
  width: 118,
  height: 92,
  defaultProps: { coPpm: 40 },
  propertySchema: [{ key: 'coPpm', label: 'CO Level (ppm)', type: 'number', min: 0, max: 2000 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MQ-7 Carbon Monoxide Gas Sensor Module', partNumber: 'MQ-7', valueLabel: '5V Heater • AO/DO', category: 'Sensors', approxCostUsd: 3.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'ao', ratio: Number(instance.props.coPpm ?? 40) / 2000, vRef: 4.5, loadOhms: 35 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MQ-7 CO', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `CO ${props.coPpm}ppm (${(runtime.pinVoltages.ao ?? 0).toFixed(2)}V)` }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={118} height={92} title="MQ-7 CO" subtitle={`${instance.props.coPpm} ppm`} pcbColor="#991b1b" chipShape="mesh" isRunning={isRunning} />,
};

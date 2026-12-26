import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC Supply (3.0V–5.5V, Red)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground (Black)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sig', name: 'SIG Analog Pulse Signal (Purple)', shortLabel: 'SIG', type: 'analog' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 28, pitch: 24 }
);

export const pulseSensorPart: PartDefinition<{ heartRateBpm: number }> = {
  id: 'pulse-sensor',
  name: 'Pulse Sensor Amped (Optical Heartbeat)',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://pulsesensor.com/pages/code-and-guide',
  description: 'Plug-and-play optical PPG analog heart-rate sensor with 565nm green LED & ambient light filter.',
  pinoutNote: 'Datasheet Ref: World Famous Electronics Pulse Sensor Amped (VCC, GND, SIG).',
  tags: ['pulse', 'heartbeat', 'ppg', 'bpm', 'bio', 'analog'],
  width: 104,
  height: 88,
  defaultProps: { heartRateBpm: 76 },
  propertySchema: [{ key: 'heartRateBpm', label: 'Heart Rate (BPM)', type: 'number', min: 40, max: 190, step: 1 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Pulse Sensor Amped Heart Rate Module', partNumber: 'SEN-11574', valueLabel: '3–5.5V • PPG', category: 'Sensors', approxCostUsd: 24.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const bpm = Number(instance.props.heartRateBpm ?? 76);
    return buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'sig', ratio: (bpm - 40) / 150, vRef: 3.3, loadOhms: 1100 });
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'Pulse Sensor', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.heartRateBpm ?? 76} BPM • ${(runtime.pinVoltages.sig ?? 0).toFixed(2)}V` }),
  renderSvg: ({ isRunning, instance }) => (
    <IllustratedModuleBody width={104} height={88} title="PULSE" subtitle={`${instance.props.heartRateBpm ?? 76} BPM`} pcbColor="#111827" chipLabel="565nm" chipShape="lens" ledColor="#22c55e" isRunning={isRunning} />
  ),
};

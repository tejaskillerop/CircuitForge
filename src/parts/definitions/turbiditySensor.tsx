import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC 5V DC Supply', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'ao', name: 'AO Analog Output (0–4.5V Inverse NTU)', shortLabel: 'AO', type: 'analog' },
    { id: 'do', name: 'DO Digital Threshold Output', shortLabel: 'DO', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 90, startOffset: 24, pitch: 22 }
);

export const turbiditySensorPart: PartDefinition<{ turbidityNtu: number }> = {
  id: 'turbidity-sensor',
  name: 'Optical Water Turbidity Sensor',
  category: 'input',
  subcategory: 'Water & Environment',
  modelQuality: 'full',
  datasheetUrl: 'https://wiki.dfrobot.com/Turbidity_sensor_SKU__SEN0189',
  description: 'Infrared optical suspended-solids turbidity probe (0–3000 NTU) with inverse 0–4.5V output.',
  pinoutNote: 'Datasheet Ref: DFRobot SEN0189 (VCC 5V, GND, AO, DO). Clean water outputs ~4.2V; cloudy lowers AO.',
  tags: ['turbidity', 'water', 'ntu', 'optical', 'sen0189', 'sensor'],
  width: 116,
  height: 90,
  defaultProps: { turbidityNtu: 400 },
  propertySchema: [{ key: 'turbidityNtu', label: 'Turbidity (NTU)', type: 'number', min: 0, max: 3000, step: 25 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Gravity Optical Turbidity Sensor', partNumber: 'SEN0189', valueLabel: '5V • 0–3000 NTU', category: 'Sensors', approxCostUsd: 9.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const ntu = Number(instance.props.turbidityNtu ?? 400);
    // Clean water = ~4.2V, 3000 NTU muddy = ~0.5V
    const ratio = Math.max(0.11, 1 - (ntu / 3000) * 0.85);
    return buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'ao', ratio, vRef: 4.5, loadOhms: 160 });
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'Turbidity Sensor', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.turbidityNtu ?? 400} NTU • ${(runtime.pinVoltages.ao ?? 0).toFixed(2)}V` }),
  renderSvg: ({ isRunning, instance }) => (
    <IllustratedModuleBody width={116} height={90} title="TURBIDITY" subtitle={`${instance.props.turbidityNtu ?? 400} NTU`} pcbColor="#0f172a" chipLabel="IR OPT" chipShape="lens" isRunning={isRunning} />
  ),
};

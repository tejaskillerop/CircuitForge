import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (2.7V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'out', name: 'OUT Analog UV (~0.1V/UVI)', shortLabel: 'OUT', type: 'analog', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 78, startOffset: 26, pitch: 24 }
);

export const guvaS12sdPart: PartDefinition<{ uvIndex: number }> = {
  id: 'guva-s12sd',
  name: 'GUVA-S12SD UV Sensor',
  category: 'input',
  subcategory: 'Optical & Audio Sensors',
  modelQuality: 'full',
  datasheetUrl: 'https://cdn-shop.adafruit.com/datasheets/1918guva.pdf',
  description: '240–370nm solar UV analog photodiode amplifier (`VOUT ≈ 0.1V × UV Index`).',
  pinoutNote: 'Datasheet Ref: Genicom GUVA-S12SD (VCC, GND, OUT). True analog UV voltage solved in MNA!',
  tags: ['guva-s12sd', 'uv', 'ultraviolet', 'solar', 'analog'],
  width: 100,
  height: 78,
  defaultProps: { uvIndex: 6 },
  propertySchema: [{ key: 'uvIndex', label: 'UV Index (0–15)', type: 'number', min: 0, max: 15, step: 0.5 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'GUVA-S12SD Analog UV Sensor Module', partNumber: 'ADA-1918', valueLabel: '2.7–5.5V • 0.1V/UVI', category: 'Sensors', approxCostUsd: 6.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, analogPin: 'out', ratio: Math.min(1, Number(instance.props.uvIndex ?? 6) / 15), vRef: 1.5, loadOhms: 1500 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'GUVA-S12SD UV', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `UVI ${props.uvIndex} (${(runtime.pinVoltages.out ?? 0).toFixed(2)}V)` }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={100} height={78} title="GUVA-S12" subtitle={`UVI ${instance.props.uvIndex}`} pcbColor="#6b21a8" chipShape="can" isRunning={isRunning} />,
};

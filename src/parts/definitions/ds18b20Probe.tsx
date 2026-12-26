import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC Red (3.0V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'dq', name: 'DQ Yellow (1-Wire Data + 4.7kΩ Pull-Up)', shortLabel: 'DQ', type: 'digital' },
    { id: 'gnd', name: 'GND Black (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 28, pitch: 26 }
);

export const ds18b20ProbePart: PartDefinition<{ tempC: number }> = {
  id: 'ds18b20-probe',
  name: 'DS18B20 Waterproof Temp Probe (-55..125°C)',
  category: 'input',
  subcategory: 'Temperature & Humidity',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/DS18B20.pdf',
  description: 'Stainless steel waterproof 1-Wire digital thermometer probe (needs 4.7kΩ pull-up DQ→VCC).',
  pinoutNote: 'Datasheet Ref: DS18B20 Probe Cable (Red VCC, Yellow DQ, Black GND). Add 4.7kΩ pull-up resistor!',
  tags: ['ds18b20', 'waterproof', 'probe', 'temperature', '1-wire', 'aquarium'],
  width: 112,
  height: 88,
  defaultProps: { tempC: 24 },
  propertySchema: [{ key: 'tempC', label: 'Probe Temperature (°C)', type: 'number', min: -55, max: 125, step: 0.5 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'DS18B20 Waterproof 1m Stainless Probe', partNumber: 'DS18B20-WP', valueLabel: '-55..125°C • 1-Wire', category: 'Sensors', approxCostUsd: 3.2 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ds18wp_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 3200, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'DS18B20 Probe', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  getLiveReading: (_r, props) => ({ label: `${Number(props.tempC ?? 24).toFixed(1)}°C (1-Wire)` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={112} height={88} title="DS18B20 WP" subtitle={`${Number(instance.props.tempC ?? 24).toFixed(1)}°C`} pcbColor="#0f172a" chipLabel="STEEL" chipShape="metal-probe" isRunning={isRunning} />
  ),
};

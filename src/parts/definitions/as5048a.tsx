import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { buildPoweredSensorElements, checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: '3v3', name: '3V3 Power Input (3.0–3.6V)', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'clk', name: 'CLK (SPI SCK)', shortLabel: 'CLK', type: 'digital' },
    { id: 'mosi', name: 'MOSI (SPI Data In)', shortLabel: 'MOSI', type: 'digital' },
    { id: 'miso', name: 'MISO (SPI Data Out)', shortLabel: 'MISO', type: 'output' },
    { id: 'csn', name: 'CSN (Chip Select)', shortLabel: 'CSN', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 16, pitch: 18 }
);

export const as5048aPart: PartDefinition<{ angleDeg: number }> = {
  id: 'as5048a',
  name: 'AS5048A 14-Bit Mag Encoder',
  category: 'input',
  subcategory: 'Motion, Mag & Distance',
  modelQuality: 'simplified',
  datasheetUrl: 'https://ams.com/documents/20143/36005/AS5048_DS000298_4-00.pdf',
  description: 'High-precision 14-bit contactless magnetic gimbal/BLDC motor angle encoder (`0.0219°`, SPI).',
  pinoutNote: 'Datasheet Ref: ams AS5048A 6-pin SPI (3v3, gnd, clk, mosi, miso, csn). Angle slider included.',
  tags: ['as5048a', 'encoder', 'magnetic', '14-bit', 'gimbal', 'foc', 'spi'],
  width: 122,
  height: 88,
  defaultProps: { angleDeg: 135 },
  propertySchema: [{ key: 'angleDeg', label: 'Rotor Angle (°)', type: 'number', min: 0, max: 359 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'AS5048A 14-Bit SPI Magnetic Encoder Board', partNumber: 'AS5048A-TS', valueLabel: '3.3V • 14-bit SPI', category: 'Sensors', approxCostUsd: 11.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => buildPoweredSensorElements({ instanceId: instance.instanceId, pinNetMap, vccPin: '3v3', ratio: Number(instance.props.angleDeg ?? 135) / 360, loadOhms: 420 }),
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'AS5048A Encoder', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: '3v3', minV: 3.0, maxV: 3.6 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages['3v3'] ?? 0) > 2.8 ? `${props.angleDeg}° (14-bit)` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={122} height={88} title="AS5048A" subtitle={`${instance.props.angleDeg}° 14b`} pcbColor="#111827" chipShape="qfn" chipLabel="5048A" isRunning={isRunning} />,
};

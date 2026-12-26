import { PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const LEFT: SimplePinSpec[] = [
  { id: 'vcc', name: 'VCC (2.7V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 's0', name: 'S0 Frequency Scale 0', shortLabel: 'S0', type: 'digital' },
  { id: 's1', name: 'S1 Frequency Scale 1', shortLabel: 'S1', type: 'digital' },
];
const RIGHT: SimplePinSpec[] = [
  { id: 's2', name: 'S2 Filter Select 0', shortLabel: 'S2', type: 'digital' },
  { id: 's3', name: 'S3 Filter Select 1', shortLabel: 'S3', type: 'digital' },
  { id: 'out', name: 'OUT Square-Wave Freq', shortLabel: 'OUT', type: 'output' },
  { id: 'oe', name: 'OE Output Enable (Low)', shortLabel: 'OE', type: 'digital' },
];
const W = 132;
const H = 96;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 22, 17, 5.5, 15);

export const tcs3200Part: PartDefinition<{ targetColor: 'Red' | 'Green' | 'Blue' | 'White' }> = {
  id: 'tcs3200',
  name: 'TCS3200 Color Sensor (GY-31)',
  category: 'input',
  subcategory: 'Optical & Audio Sensors',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.mouser.com/catalog/specsheets/TCS3200-E11.pdf',
  description: '8-pin optical color-to-frequency sensor module with 4 bright white LEDs & S0–S3 matrix.',
  pinoutNote: 'Datasheet Ref: TAOS TCS3200 GY-31 (8 pins: vcc, gnd, s0, s1, s2, s3, out, oe). Simplified color readout.',
  tags: ['tcs3200', 'gy-31', 'color', 'rgb', 'frequency', 'optical'],
  width: W,
  height: H,
  defaultProps: { targetColor: 'Green' },
  propertySchema: [{ key: 'targetColor', label: 'Surface Color', type: 'select', options: ['Red', 'Green', 'Blue', 'White'].map((v) => ({ label: v, value: v })) }],
  pins: PINS,
  bomSpec: () => ({ partName: 'GY-31 TCS3200 Color-to-Frequency Sensor', partNumber: 'GY-31', valueLabel: '2.7–5.5V • Freq Out', category: 'Sensors', approxCostUsd: 4.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tcs32_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 210, pinAId: 'vcc', pinBId: 'gnd' },
    { kind: 'voltage_source', id: `tcs32o_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: 2.5, seriesResistance: 100, posPinId: 'out' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'TCS3200', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.7, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 2.5 ? `${props.targetColor} ~12 kHz` : 'Off' }),
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={W} height={H} title="TCS3200" subtitle={`${instance.props.targetColor} GY-31`} pcbColor="#1d4ed8" chipShape="lens" isRunning={isRunning} />,
};

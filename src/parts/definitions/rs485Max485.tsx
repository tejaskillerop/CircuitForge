import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'RO', name: 'Pin 1: RO (Receiver Out)', shortLabel: 'RO', type: 'output' },
  { id: 'RE', name: 'Pin 2: !RE (Rx Enable)', shortLabel: 'RE', type: 'digital' },
  { id: 'DE', name: 'Pin 3: DE (Driver Enable)', shortLabel: 'DE', type: 'digital' },
  { id: 'DI', name: 'Pin 4: DI (Driver In)', shortLabel: 'DI', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VCC', name: 'Pin 8: VCC (+5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  { id: 'B', name: 'Pin 7: B (Inverting Bus -)', shortLabel: 'B', type: 'passive' },
  { id: 'A', name: 'Pin 6: A (Non-Inv Bus +)', shortLabel: 'A', type: 'passive' },
  { id: 'GND', name: 'Pin 5: GND', shortLabel: 'GND', type: 'ground', optional: false },
];

const WIDTH = 112;
const HEIGHT = 108;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 26, 20, 5.5, 60);

export const rs485Max485Part: PartDefinition = {
  id: 'rs485-max485',
  name: 'MAX485 RS-485 Transceiver',
  category: 'ic',
  description: 'Half-duplex differential RS-485 / Modbus transceiver in DIP-8 (up to 1200m cable).',
  pinoutNote: 'Maxim MAX485CPA DIP-8 datasheet: 1=RO, 2=!RE, 3=DE, 4=DI, 5=GND, 6=A, 7=B, 8=VCC. Simplified model.',
  tags: ['rs485', 'max485', 'modbus', 'differential', 'dip-8', 'comm'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MAX485CPA RS-485 Transceiver (DIP-8)',
    partNumber: 'MAX485CPA',
    valueLabel: '5V / 2.5Mbps RS-485',
    category: 'Communication',
    approxCostUsd: 0.65,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `485_bus_${instance.instanceId}`, nodeA: pinNetMap.A, nodeB: pinNetMap.B, resistance: 120, pinAId: 'A', pinBId: 'B' },
  ],
  getLiveReading: () => ({ label: 'RS-485 Bus (Sim)', status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="MAX485" subtitle="RS-485" accent="#fb923c" />,
};

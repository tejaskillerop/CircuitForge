import { PartDefinition } from '../types';
import { buildDualRowPins, GrittyDipIcBody, SimplePinSpec } from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'A0', name: 'Pin 1: Addr A0', shortLabel: 'A0', type: 'digital' },
  { id: 'A1', name: 'Pin 2: Addr A1', shortLabel: 'A1', type: 'digital' },
  { id: 'A2', name: 'Pin 3: Addr A2', shortLabel: 'A2', type: 'digital' },
  { id: 'P0', name: 'Pin 4: GPIO P0', shortLabel: 'P0', type: 'digital' },
  { id: 'P1', name: 'Pin 5: GPIO P1', shortLabel: 'P1', type: 'digital' },
  { id: 'P2', name: 'Pin 6: GPIO P2', shortLabel: 'P2', type: 'digital' },
  { id: 'P3', name: 'Pin 7: GPIO P3', shortLabel: 'P3', type: 'digital' },
  { id: 'VSS', name: 'Pin 8: VSS / GND', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'VDD', name: 'Pin 16: VDD (2.5V–6V)', shortLabel: 'VDD', type: 'power', maxV: 6, optional: false },
  { id: 'SDA', name: 'Pin 15: I2C SDA', shortLabel: 'SDA', type: 'digital' },
  { id: 'SCL', name: 'Pin 14: I2C SCL', shortLabel: 'SCL', type: 'digital' },
  { id: 'INT', name: 'Pin 13: INT! Interrupt', shortLabel: 'INT', type: 'output' },
  { id: 'P7', name: 'Pin 12: GPIO P7', shortLabel: 'P7', type: 'digital' },
  { id: 'P6', name: 'Pin 11: GPIO P6', shortLabel: 'P6', type: 'digital' },
  { id: 'P5', name: 'Pin 10: GPIO P5', shortLabel: 'P5', type: 'digital' },
  { id: 'P4', name: 'Pin 9: GPIO P4', shortLabel: 'P4', type: 'digital' },
];

const WIDTH = 116;
const HEIGHT = 166;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 22, 18, 6, 25);

export const pcf8574Part: PartDefinition = {
  id: 'pcf8574',
  name: 'PCF8574 I2C I/O Expander',
  category: 'ic',
  description: 'Remote 8-bit I2C GPIO expander in DIP-16 (pins P0–P7, 3-bit address A0–A2).',
  pinoutNote: 'TI PCF8574N DIP-16 datasheet: 1–3=A0–A2, 4–7=P0–P3, 8=VSS, 9–12=P4–P7, 13=INT, 14=SCL, 15=SDA, 16=VDD. Simplified model.',
  tags: ['pcf8574', 'i2c', 'gpio', 'expander', 'lcd backpack', 'dip-16'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'PCF8574N 8-Bit I2C I/O Expander (DIP-16)',
    partNumber: 'PCF8574N',
    valueLabel: '8-Bit I2C 0x20–0x27',
    category: 'ICs & Logic',
    approxCostUsd: 1.1,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `8574_${instance.instanceId}`, nodeA: pinNetMap.VDD, nodeB: pinNetMap.VSS, resistance: 40000, pinAId: 'VDD', pinBId: 'VSS' },
  ],
  getLiveReading: () => ({ label: 'I2C 8-Bit IO (Sim)', status: 'normal' }),
  renderSvg: () => <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="PCF8574" subtitle="I2C 8-IO" accent="#fb923c" />,
};

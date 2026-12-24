import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const HEADER: SimplePinSpec[] = [
  { id: 'vcc', name: 'VCC (+5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'din', name: 'DIN (SPI MOSI)', shortLabel: 'DIN', type: 'digital' },
  { id: 'cs', name: 'CS / LOAD', shortLabel: 'CS', type: 'digital' },
  { id: 'clk', name: 'CLK (SPI SCK)', shortLabel: 'CLK', type: 'digital' },
];

const WIDTH = 128;
const HEIGHT = 112;
const PINS = buildSingleRowPins(HEADER, { side: 'bottom', fixedCoord: HEIGHT, startOffset: 20, pitch: 22 });

export const max7219Part: PartDefinition = {
  id: 'max7219',
  name: 'MAX7219 8×8 Module',
  category: 'ic',
  description: 'SPI-controlled MAX7219 8×8 LED matrix / 8-digit driver module (VCC, GND, DIN, CS, CLK).',
  pinoutNote: 'FC-16 MAX7219 5-pin SPI header: VCC (5V), GND, DIN, CS, CLK. Simplified behavioral model.',
  tags: ['max7219', 'dot matrix', 'spi', 'display', 'driver', 'ic'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MAX7219 8×8 LED Matrix Module',
    partNumber: 'MAX7219-FC16',
    valueLabel: '5V SPI / 5-Pin',
    category: 'LEDs & Displays',
    approxCostUsd: 2.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `max72_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 120, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: () => ({ label: 'MAX7219 SPI (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <g>
      <rect x={8} y={6} width={WIDTH - 16} height={HEIGHT - 16} rx={6} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
      <rect x={22} y={14} width={84} height={64} rx={4} fill="#111827" stroke="#334155" strokeWidth={1.2} />
      <text x={WIDTH / 2} y={49} textAnchor="middle" fill={isRunning ? '#ef4444' : '#64748b'} fontSize={10} fontWeight={800} fontFamily="JetBrains Mono, monospace">MAX7219</text>
    </g>
  ),
};

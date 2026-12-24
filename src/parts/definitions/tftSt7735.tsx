import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'scl', name: 'SCL (SPI SCK)', shortLabel: 'SCL', type: 'digital', maxV: 3.6 },
    { id: 'sda', name: 'SDA (SPI MOSI)', shortLabel: 'SDA', type: 'digital', maxV: 3.6 },
    { id: 'res', name: 'RES (Reset)', shortLabel: 'RES', type: 'digital', maxV: 3.6 },
    { id: 'dc', name: 'DC (Data/Command)', shortLabel: 'DC', type: 'digital', maxV: 3.6 },
    { id: 'cs', name: 'CS (Chip Select)', shortLabel: 'CS', type: 'digital', maxV: 3.6 },
    { id: 'blk', name: 'BLK (Backlight)', shortLabel: 'BLK', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 132, startOffset: 14, pitch: 15 }
);

export const tftSt7735Part: PartDefinition = {
  id: 'tft-st7735',
  name: 'ST7735 1.8" Color TFT',
  category: 'output',
  description: '128×160 full-color SPI TFT LCD display module (ST7735R, 3.3V logic).',
  pinoutNote: 'ST7735 1.8" 8-pin SPI module: GND, VCC, SCL, SDA, RES, DC, CS, BLK. Logic pins are 3.3V. Simplified model.',
  tags: ['tft', 'st7735', 'lcd', 'color', 'spi', 'display'],
  width: 134,
  height: 132,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: '1.8" 128×160 ST7735 SPI Color TFT Display',
    partNumber: 'TFT-ST7735-1.8',
    valueLabel: '128×160 3.3V SPI',
    category: 'LEDs & Displays',
    approxCostUsd: 4.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tft_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 180, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  getLiveReading: () => ({ label: '128×160 TFT (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <g>
      <rect x={10} y={8} width={114} height={108} rx={6} fill="#991b1b" stroke="#0f172a" strokeWidth={2.4} />
      <rect x={20} y={18} width={94} height={84} rx={3} fill={isRunning ? '#0f172a' : '#1e293b'} stroke="#0f172a" strokeWidth={1.6} />
      <rect x={26} y={24} width={82} height={14} rx={2} fill={isRunning ? '#fb923c' : '#334155'} />
      <text x={67} y={66} textAnchor="middle" fill={isRunning ? '#38bdf8' : '#64748b'} fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">ST7735 TFT</text>
    </g>
  ),
};

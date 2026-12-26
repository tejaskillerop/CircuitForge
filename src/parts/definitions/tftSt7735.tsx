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
      <rect x={10} y={8} width={114} height={116} rx={4} fill="#991b1b" stroke="#0b0e14" strokeWidth={2.4} />
      {[[16, 14], [118, 14], [16, 118], [118, 118]].map(([mx, my], i) => (
        <g key={i}>
          <circle cx={mx} cy={my} r={3.5} fill="#d97706" stroke="#0b0e14" strokeWidth={1.1} />
          <circle cx={mx} cy={my} r={1.6} fill="#0f172a" />
        </g>
      ))}
      <rect x={20} y={18} width={94} height={86} rx={2} fill="#090d16" stroke="#0b0e14" strokeWidth={1.8} />
      <rect x={24} y={22} width={86} height={78} rx={1.5} fill={isRunning ? '#0f172a' : '#1e293b'} />
      <rect x={28} y={26} width={78} height={14} rx={1.5} fill={isRunning ? '#ff7a3d' : '#334155'} />
      <text x={67} y={35.5} textAnchor="middle" fill="#ffffff" fontSize={6.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">128×160</text>
      <text x={67} y={66} textAnchor="middle" fill={isRunning ? '#38bdf8' : '#64748b'} fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">ST7735 TFT</text>
      <text x={67} y={118} textAnchor="middle" fill="#fed7aa" fontSize={5.2} fontWeight={700} fontFamily="JetBrains Mono, monospace">GND VCC SCL SDA RES DC CS BLK</text>
    </g>
  ),
};

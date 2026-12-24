import { PartDefinition } from '../types';
import { buildSingleRowPins, GrittyBoardBody, SimplePinSpec } from '../helpers/stage8Helpers';

const PINS = buildSingleRowPins(
  [
    { id: 'sda', name: 'SDA / SS (SPI)', shortLabel: 'SDA', type: 'digital', maxV: 3.6 },
    { id: 'sck', name: 'SCK (SPI Clock)', shortLabel: 'SCK', type: 'digital', maxV: 3.6 },
    { id: 'mosi', name: 'MOSI (SPI Data In)', shortLabel: 'MOSI', type: 'digital', maxV: 3.6 },
    { id: 'miso', name: 'MISO (SPI Data Out)', shortLabel: 'MISO', type: 'output' },
    { id: 'irq', name: 'IRQ Interrupt', shortLabel: 'IRQ', type: 'output' },
    { id: 'gnd', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'rst', name: 'RST (Reset)', shortLabel: 'RST', type: 'digital', maxV: 3.6 },
    { id: '3v3', name: '3.3V Supply (ONLY!)', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 102, startOffset: 16, pitch: 18 }
);

export const rfidRc522Part: PartDefinition = {
  id: 'rfid-rc522',
  name: 'MFRC522 RFID Reader',
  category: 'ic',
  description: '13.56 MHz MIFARE RFID reader/writer over SPI (strictly 3.3V supply!).',
  pinoutNote: 'RC522 8-pin blue module: SDA(SS), SCK, MOSI, MISO, IRQ, GND, RST, 3.3V. Simplified model.',
  tags: ['rfid', 'rc522', 'mfrc522', '13.56mhz', 'spi', 'access control'],
  width: 158,
  height: 102,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MFRC522 13.56MHz RFID Reader/Writer + Tag',
    partNumber: 'RFID-RC522',
    valueLabel: '3.3V SPI / 13.56MHz',
    category: 'Communication',
    approxCostUsd: 2.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `rc522_${instance.instanceId}`, nodeA: pinNetMap['3v3'], nodeB: pinNetMap.gnd, resistance: 120, pinAId: '3v3', pinBId: 'gnd' },
  ],
  getLiveReading: () => ({ label: 'RFID 13.56MHz (Sim)', status: 'normal' }),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={158} height={102} title="MFRC522" subtitle="RFID • 3.3V" accent="#38bdf8" bodyFill="#172542" hasUsb={false} isRunning={isRunning} />
  ),
};

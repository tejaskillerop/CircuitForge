import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC 3.3V Max (2.7V–3.6V)', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'cs', name: 'CS Chip Select (3.3V)', shortLabel: 'CS', type: 'digital', maxV: 3.6 },
    { id: 'clk', name: 'CLK SPI Clock (3.3V)', shortLabel: 'CLK', type: 'digital', maxV: 3.6 },
    { id: 'di', name: 'DI MOSI Data In (3.3V)', shortLabel: 'DI', type: 'digital', maxV: 3.6 },
    { id: 'do', name: 'DO MISO Data Out (3.3V)', shortLabel: 'DO', type: 'output', maxV: 3.6 },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 88, startOffset: 18, pitch: 18 }
);

export const flashW25q32Part: PartDefinition = {
  id: 'flash-w25q32',
  name: 'W25Q32JV 32Mbit SPI Flash Module',
  category: 'ic',
  subcategory: 'RTC & Memory',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.winbond.com/hq/product/code-storage-flash-memory/serial-nor-flash/',
  description: 'Winbond 4MB (32Mbit) 3.3V SPI NOR flash memory breakout (simplified bus model).',
  pinoutNote: 'Datasheet Ref: Winbond W25Q32 breakout (VCC 2.7–3.6V, GND, CS, CLK, DI, DO). Do NOT supply 5V!',
  tags: ['w25q32', 'flash', 'spi', 'memory', '4mb', 'winbond', '3.3v'],
  width: 126,
  height: 88,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'W25Q32JV 32Mbit SPI Flash Breakout', partNumber: 'MOD-W25Q32', valueLabel: '4MB • 3.3V SPI', category: 'ICs & Logic', approxCostUsd: 1.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `w25q32_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'W25Q32 Flash', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.7, maxV: 3.6 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vcc ?? 0) > 3.6 ? 'OVER-VOLT (>3.6V)' : '4MB SPI Ready' }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={126} height={88} title="W25Q32" subtitle="32Mbit 3.3V" pcbColor="#1e3a8a" chipLabel="25Q32JV" isRunning={isRunning} />
  ),
};

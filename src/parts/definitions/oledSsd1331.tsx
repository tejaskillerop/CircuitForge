import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'scl', name: 'SCL (SPI SCK)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (SPI MOSI)', shortLabel: 'SDA', type: 'digital' },
    { id: 'res', name: 'RES (Reset)', shortLabel: 'RES', type: 'digital' },
    { id: 'dc', name: 'DC (Data/Cmd)', shortLabel: 'DC', type: 'digital' },
    { id: 'cs', name: 'CS (Chip Select)', shortLabel: 'CS', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 108, startOffset: 22, pitch: 15 }
);

export const oledSsd1331Part: PartDefinition<{ text: string }> = {
  id: 'oled-ssd1331',
  name: 'SSD1331 0.95" RGB OLED',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-shop.adafruit.com/datasheets/SSD1331_1.2.pdf',
  description: '0.95" 96×64 16-bit full-color SPI OLED display module with 7-pin header.',
  pinoutNote: 'Datasheet Ref: SSD1331 7-pin SPI (GND, VCC, SCL, SDA, RES, DC, CS). Check 3.3V logic levels. Simplified model.',
  tags: ['oled', 'ssd1331', 'rgb', 'color', 'spi', 'display'],
  width: 134,
  height: 108,
  defaultProps: { text: '65K COLOR RGB' },
  propertySchema: [{ key: 'text', label: 'Preview Banner', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: '0.95" 96×64 RGB SPI OLED (SSD1331)',
    partNumber: 'SSD1331-095',
    valueLabel: '3.3V SPI • 65K Color',
    category: 'Displays',
    approxCostUsd: 9.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ssd1331_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 180, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: 'SSD1331 RGB OLED', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.8, maxV: 5.2 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return (
      <IllustratedDisplayBody
        width={134}
        height={108}
        title="SSD1331 RGB"
        pcbColor="#1e3a8a"
        screenFg="#fb923c"
        lines={[String(instance.props.text || '65K COLOR RGB'), '96x64 16-bit']}
        isRunning={isRunning && v >= 2.7}
      />
    );
  },
};

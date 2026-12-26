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
    { id: 'blk', name: 'BLK (Backlight PWM)', shortLabel: 'BLK', type: 'pwm' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 120, startOffset: 17, pitch: 14.5 }
);

export const tftSt7789Part: PartDefinition<{ text: string }> = {
  id: 'tft-st7789',
  name: 'ST7789 240×240 IPS TFT',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.waveshare.com/w/upload/a/ae/ST7789_Datasheet.pdf',
  description: 'High-brightness 240×240 IPS color TFT breakout driven via SPI + BLK backlight pin (3.3V logic).',
  pinoutNote: 'Datasheet Ref: ST7789VW 8-pin IPS SPI (3.3V logic signals). Simplified power/backlight/display preview.',
  tags: ['tft', 'st7789', 'ips', '240x240', 'spi', 'color'],
  width: 136,
  height: 120,
  defaultProps: { text: 'IPS 240x240' },
  propertySchema: [{ key: 'text', label: 'Screen Title', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: '1.3"–1.54" ST7789 240×240 IPS SPI TFT',
    partNumber: 'ST7789-IPS',
    valueLabel: '3.3V • SPI 8-Pin',
    category: 'Displays',
    approxCostUsd: 6.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `st7789_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 120, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: 'ST7789 IPS TFT', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return (
      <IllustratedDisplayBody
        width={136}
        height={120}
        title="ST7789 IPS"
        pcbColor="#0f766e"
        screenFg="#fbbf24"
        lines={[String(instance.props.text || 'IPS 240x240'), '65K COLOR']}
        isRunning={isRunning && v >= 2.8}
      />
    );
  },
};

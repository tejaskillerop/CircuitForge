import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V)', shortLabel: 'VCC', type: 'power', maxV: 3.6, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'din', name: 'DIN (SPI MOSI)', shortLabel: 'DIN', type: 'digital' },
    { id: 'clk', name: 'CLK (SPI SCK)', shortLabel: 'CLK', type: 'digital' },
    { id: 'cs', name: 'CS (Chip Select)', shortLabel: 'CS', type: 'digital' },
    { id: 'dc', name: 'DC (Data/Cmd)', shortLabel: 'DC', type: 'digital' },
    { id: 'rst', name: 'RST (Reset)', shortLabel: 'RST', type: 'digital' },
    { id: 'busy', name: 'BUSY Output', shortLabel: 'BUSY', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'left', fixedCoord: 0, startOffset: 10, pitch: 11.5 }
);

export const epaper290Part: PartDefinition<{ text: string }> = {
  id: 'epaper-290',
  name: '2.9" e-Paper (296×128)',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.waveshare.com/wiki/2.9inch_e-Paper_Module',
  description: 'Widescreen 2.9" 296×128 daylight-readable e-Ink shelf-label module (SPI + BUSY).',
  pinoutNote: 'Datasheet Ref: Waveshare 2.9" e-Paper V2 / SSD1680 (8 pins, 3.3V logic). Retains image unpowered.',
  tags: ['epaper', 'e-ink', '2.9', '296x128', 'ssd1680', 'spi'],
  width: 176,
  height: 98,
  defaultProps: { text: '296x128 EPD TAG' },
  propertySchema: [{ key: 'text', label: 'Displayed Text', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Waveshare 2.9" 296×128 e-Paper Module',
    partNumber: 'WS-EPD-290',
    valueLabel: '3.3V • SPI 8-Pin',
    category: 'Displays',
    approxCostUsd: 17.9,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `epd290_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: '2.9" e-Paper', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.8, maxV: 3.6 })],
  renderSvg: ({ instance }) => (
    <IllustratedDisplayBody
      width={176}
      height={98}
      title='e-Paper 2.9"'
      pcbColor="#1e3a8a"
      screenBg="#f1f5f9"
      screenFg="#0f172a"
      lines={[String(instance.props.text || '296x128 EPD TAG'), 'Waveshare SSD1680']}
      isRunning={true}
    />
  ),
};

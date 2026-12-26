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
  { side: 'bottom', fixedCoord: 112, startOffset: 14, pitch: 14.5 }
);

export const epaper154Part: PartDefinition<{ text: string }> = {
  id: 'epaper-154',
  name: '1.54" e-Paper (200×200)',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.waveshare.com/wiki/1.54inch_e-Paper_Module',
  description: 'Square 1.54" 200×200 bi-stable e-Ink display retaining static image at 0 µA quiescent.',
  pinoutNote: 'Datasheet Ref: Waveshare 1.54" e-Paper 8-pin SPI (VCC, GND, DIN, CLK, CS, DC, RST, BUSY). Strictly 3.3V signals.',
  tags: ['epaper', 'e-ink', '1.54', '200x200', 'waveshare', 'spi'],
  width: 128,
  height: 112,
  defaultProps: { text: '0uA STATIC INK' },
  propertySchema: [{ key: 'text', label: 'E-Ink Label', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Waveshare 1.54" 200×200 e-Paper Module',
    partNumber: 'WS-EPD-154',
    valueLabel: '3.3V • SPI 8-Pin',
    category: 'Displays',
    approxCostUsd: 11.9,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `epd154_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: '1.54" e-Paper', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.8, maxV: 3.6 })],
  renderSvg: ({ instance }) => (
    <IllustratedDisplayBody
      width={128}
      height={112}
      title='e-Paper 1.54"'
      pcbColor="#1e3a8a"
      screenBg="#e2e8f0"
      screenFg="#0f172a"
      lines={[String(instance.props.text || '0uA STATIC INK'), '200x200 EPD']}
      isRunning={true}
    />
  ),
};

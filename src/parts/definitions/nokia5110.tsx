import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'rst', name: 'RST (Reset Active Low)', shortLabel: 'RST', type: 'digital' },
    { id: 'ce', name: 'CE (Chip Enable / CS)', shortLabel: 'CE', type: 'digital' },
    { id: 'dc', name: 'D/C (Data / Command)', shortLabel: 'DC', type: 'digital' },
    { id: 'din', name: 'DIN (SPI MOSI)', shortLabel: 'DIN', type: 'digital' },
    { id: 'clk', name: 'CLK (SPI SCK)', shortLabel: 'CLK', type: 'digital' },
    { id: 'vcc', name: 'VCC (2.7V–3.3V STRICT!)', shortLabel: 'VCC', type: 'power', maxV: 3.6, optional: false },
    { id: 'bl', name: 'LIGHT (Backlight LED)', shortLabel: 'BL', type: 'pwm' },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 108, startOffset: 14, pitch: 14.5 }
);

export const nokia5110Part: PartDefinition<{ text: string }> = {
  id: 'nokia-5110',
  name: 'Nokia 5110 LCD (PCD8544)',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.sparkfun.com/datasheets/LCD/Monochrome/Nokia5110.pdf',
  description: 'Retro 84×48 monochrome graphic LCD powered by Philips PCD8544 (strictly 3.3V max).',
  pinoutNote: 'Datasheet Ref: PCD8544 (8 pins: RST, CE, DC, DIN, CLK, VCC, LIGHT, GND). WARNING: 3.3V MAX — feeding 5V burns out the LCD!',
  tags: ['nokia 5110', 'pcd8544', '84x48', 'lcd', 'spi', '3.3v'],
  width: 128,
  height: 108,
  defaultProps: { text: 'NOKIA 84x48' },
  propertySchema: [{ key: 'text', label: 'LCD Text', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Nokia 5110 84×48 PCD8544 Graphic LCD',
    partNumber: 'PCD8544-5110',
    valueLabel: '3.3V ONLY • SPI 8-Pin',
    category: 'Displays',
    approxCostUsd: 3.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `n5110_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 450, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: 'Nokia 5110 PCD8544', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.7, maxV: 3.6 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return (
      <IllustratedDisplayBody
        width={128}
        height={108}
        title="Nokia 5110"
        pcbColor="#b91c1c"
        screenBg="#84cc16"
        screenFg="#0f172a"
        lines={[String(instance.props.text || 'NOKIA 84x48'), 'PCD8544 3.3V']}
        isRunning={isRunning && v >= 2.6}
      />
    );
  },
};

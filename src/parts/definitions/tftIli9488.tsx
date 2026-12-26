import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V LDO)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'cs', name: 'CS (Chip Select)', shortLabel: 'CS', type: 'digital' },
    { id: 'reset', name: 'RESET', shortLabel: 'RST', type: 'digital' },
    { id: 'dc', name: 'DC / RS', shortLabel: 'DC', type: 'digital' },
    { id: 'sdi', name: 'SDI (MOSI)', shortLabel: 'SDI', type: 'digital' },
    { id: 'sck', name: 'SCK (SPI Clock)', shortLabel: 'SCK', type: 'digital' },
    { id: 'led', name: 'LED (Backlight 3.3V)', shortLabel: 'LED', type: 'pwm' },
    { id: 'sdo', name: 'SDO (MISO)', shortLabel: 'SDO', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'left', fixedCoord: 0, startOffset: 14, pitch: 12.5 }
);

export const tftIli9488Part: PartDefinition<{ text: string }> = {
  id: 'tft-ili9488',
  name: 'ILI9488 3.5" 480×320 TFT',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.displayfuture.com/Display/datasheet/controller/ILI9488.pdf',
  description: 'Large 3.5" 480×320 SPI color TFT display module (3.3V I/O logic).',
  pinoutNote: 'Datasheet Ref: ILI9488 9-pin SPI header (VCC, GND, CS, RESET, DC, SDI, SCK, LED, SDO). 3.3V logic signals required.',
  tags: ['tft', 'ili9488', '3.5', '480x320', 'spi', 'display'],
  width: 176,
  height: 128,
  defaultProps: { text: 'ILI9488 480x320' },
  propertySchema: [{ key: 'text', label: 'Display Label', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: '3.5" ILI9488 480×320 SPI TFT Module',
    partNumber: 'MSP3520-ILI9488',
    valueLabel: '3.3V Logic • SPI',
    category: 'Displays',
    approxCostUsd: 13.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ili9488_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 75, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: 'ILI9488 3.5" TFT', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.1, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return (
      <IllustratedDisplayBody
        width={176}
        height={128}
        title="ILI9488 3.5in TFT"
        pcbColor="#991b1b"
        screenFg="#38bdf8"
        lines={[String(instance.props.text || 'ILI9488 480x320'), '480 × 320 SPI']}
        isRunning={isRunning && v >= 3.0}
      />
    );
  },
};

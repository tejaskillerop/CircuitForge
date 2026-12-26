import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (+5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'din', name: 'DIN (SPI Data In)', shortLabel: 'DIN', type: 'digital' },
    { id: 'cs', name: 'CS / LOAD', shortLabel: 'CS', type: 'digital' },
    { id: 'clk', name: 'CLK (SPI Clock)', shortLabel: 'CLK', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'left', fixedCoord: 0, startOffset: 12, pitch: 11 }
);

export const max7219Matrix4in1Part: PartDefinition<{ text: string }> = {
  id: 'max7219-matrix-4in1',
  name: 'MAX7219 4-in-1 Matrix (32×8)',
  category: 'output',
  subcategory: 'LEDs & Displays',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/MAX7219-MAX7221.pdf',
  description: 'Cascaded four 8×8 LED dot matrix bar (32×8 pixels) controlled via 3-wire SPI.',
  pinoutNote: 'Datasheet Ref: FC-16 MAX7219 4-in-1 (5 pins: VCC, GND, DIN, CS, CLK). Simplified banner text preview.',
  tags: ['max7219', 'matrix', '32x8', '4-in-1', 'led', 'spi'],
  width: 212,
  height: 70,
  defaultProps: { text: 'FORGE 32x8' },
  propertySchema: [{ key: 'text', label: 'Banner Message', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'MAX7219 4-in-1 32×8 Dot Matrix Module', partNumber: 'FC-16-4X8', valueLabel: '5V • 32×8 SPI', category: 'Displays', approxCostUsd: 5.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `mx4_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 65, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'MAX7219 4-in-1 Matrix', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.2, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return <IllustratedDisplayBody width={212} height={70} title="MAX7219 32×8" pcbColor="#111827" screenBg="#090d16" screenFg="#ef4444" lines={[String(instance.props.text || 'FORGE 32x8')]} isRunning={isRunning && v >= 4.0} />;
  },
};

import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: '5V Power', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'ci', name: 'CI (Clock In)', shortLabel: 'CI', type: 'digital' },
    { id: 'di', name: 'DI (Data In)', shortLabel: 'DI', type: 'digital' },
    { id: 'co', name: 'CO (Clock Out)', shortLabel: 'CO', type: 'output' },
    { id: 'do', name: 'DO (Data Out)', shortLabel: 'DO', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 24, pitch: 22 }
);

export const apa102DotstarPart: PartDefinition<{ color: string }> = {
  id: 'apa102-dotstar',
  name: 'APA102 DotStar RGB Strip',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-shop.adafruit.com/datasheets/APA102.pdf',
  description: 'Clocked 2-wire SPI addressable RGB LED strip (no strict timing limits like WS2812B).',
  pinoutNote: 'Datasheet Ref: APA102C (VCC, GND, CI, DI, CO, DO). Simplified glow & current load model.',
  tags: ['apa102', 'dotstar', 'rgb', 'spi', 'addressable', 'led'],
  width: 158,
  height: 76,
  defaultProps: { color: '#38bdf8' },
  propertySchema: [{ key: 'color', label: 'Pixel Color', type: 'color' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'APA102 DotStar 4-LED RGB Module', partNumber: 'ADA-APA102', valueLabel: '5V • Clocked SPI', category: 'Displays', approxCostUsd: 4.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `apa_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 85, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'APA102 DotStar', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.2, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return (
      <IllustratedModuleBody
        width={158}
        height={76}
        title="APA102 DOTSTAR"
        subtitle="CLK+DATA RGB"
        pcbColor="#18181b"
        ledColor={String(instance.props.color || '#38bdf8')}
        isRunning={isRunning && v >= 4.0}
      />
    );
  },
};

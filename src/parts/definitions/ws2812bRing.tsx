import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: '5V VCC Power', shortLabel: '5V', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'din', name: 'DIN (NZR Data In)', shortLabel: 'DIN', type: 'digital' },
    { id: 'dout', name: 'DOUT (Cascade Out)', shortLabel: 'DOUT', type: 'output' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 108, startOffset: 24, pitch: 20 }
);

export const ws2812bRingPart: PartDefinition<{ hueColor: string }> = {
  id: 'ws2812b-ring',
  name: 'WS2812B 12-LED Ring',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-shop.adafruit.com/datasheets/WS2812B.pdf',
  description: '12-pixel circular NeoPixel WS2812B RGB ring with DIN & DOUT daisy-chaining at 5V.',
  pinoutNote: 'Datasheet Ref: Worldsemi WS2812B 12-LED Ring (VCC, GND, DIN, DOUT). Simplified power & color glow.',
  tags: ['ws2812b', 'neopixel', 'ring', 'rgb', 'addressable'],
  width: 108,
  height: 108,
  defaultProps: { hueColor: '#fb923c' },
  propertySchema: [{ key: 'hueColor', label: 'Glow Color', type: 'color' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'WS2812B 12-Pixel RGB LED Ring', partNumber: 'ADA-1643', valueLabel: '5V • 12 RGB LEDs', category: 'Displays', approxCostUsd: 7.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `wsr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 45, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'WS2812B Ring', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.7, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const active = isRunning && v >= 3.5;
    const col = String(instance.props.hueColor || '#fb923c');
    return (
      <g>
        <circle cx={54} cy={50} r={42} fill="#1e293b" stroke="#090d16" strokeWidth={2.4} />
        <circle cx={54} cy={50} r={22} fill="#0f172a" stroke="#090d16" strokeWidth={1.8} />
        {Array.from({ length: 12 }).map((_, idx) => {
          const ang = (idx / 12) * Math.PI * 2;
          const x = 54 + Math.cos(ang) * 32;
          const y = 50 + Math.sin(ang) * 32;
          return <circle key={idx} cx={x} cy={y} r={4} fill={active ? col : '#475569'} stroke="#090d16" strokeWidth={1.1} />;
        })}
        <text x={54} y={53} textAnchor="middle" fill="#e2e8f0" fontSize={6.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">WS2812×12</text>
      </g>
    );
  },
};

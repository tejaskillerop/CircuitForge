import { PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Ws2812Props extends Record<string, unknown> {
  previewColor: string;
}

export const ws2812bPart: PartDefinition<Ws2812Props> = {
  id: 'ws2812b',
  name: 'WS2812B NeoPixel',
  category: 'output',
  description: '5V individually addressable RGB LED (5050 SMD breakout with VDD, DOUT, DIN, GND).',
  pinoutNote: 'WS2812B 4-pin datasheet: 1 = VDD (3.5V–5.3V), 2 = DOUT, 3 = VSS/GND, 4 = DIN. Simplified model: 800kHz NeoPixel data stream not emulated.',
  tags: ['ws2812b', 'neopixel', 'rgb', 'addressable', 'led'],
  width: 82,
  height: 70,
  defaultProps: { previewColor: '#fb923c' },
  propertySchema: [{ key: 'previewColor', label: 'Preview Color', type: 'color' }],
  pins: [
    { id: 'vdd', name: 'Pin 1: VDD (+5V)', shortLabel: 'VDD', x: 0, y: 20, side: 'left', electricalType: 'power', maxVoltage: 5.5, optional: false },
    { id: 'gnd', name: 'Pin 3: GND (0V)', shortLabel: 'GND', x: 0, y: 50, side: 'left', electricalType: 'ground', optional: false },
    { id: 'din', name: 'Pin 4: DIN (Data In)', shortLabel: 'DIN', x: 82, y: 20, side: 'right', electricalType: 'digital' },
    { id: 'dout', name: 'Pin 2: DOUT (Chain Out)', shortLabel: 'DOUT', x: 82, y: 50, side: 'right', electricalType: 'output', optional: true },
  ],
  bomSpec: () => ({
    partName: 'WS2812B Addressable RGB LED (5050 Breakout)',
    partNumber: 'WS2812B',
    valueLabel: '5V Single-Wire 800kHz (Sim)',
    category: 'LEDs & Displays',
    approxCostUsd: 0.3,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ws_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.gnd, resistance: 250, pinAId: 'vdd', pinBId: 'gnd' },
  ],
  getLiveReading: (runtime) => {
    const v = (runtime.pinVoltages.vdd ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return { label: `${formatVoltage(v)} (Sim Model)`, status: v > 5.5 ? 'danger' : 'normal' };
  },
  renderSvg: ({ instance, runtime, isRunning }) => {
    const v = (runtime.pinVoltages.vdd ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const on = isRunning && v >= 3.3;
    return (
      <g>
        <rect x={14} y={6} width={54} height={58} rx={7} fill="#1e2430" stroke="#0f172a" strokeWidth={2.2} />
        <rect x={25} y={17} width={32} height={32} rx={4} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
        <circle cx={41} cy={33} r={11} fill={on ? String(instance.props.previewColor ?? '#fb923c') : '#475569'} stroke="#0f172a" strokeWidth={1.2} />
        <text x={41} y={59} textAnchor="middle" fill="#94a3b8" fontSize={6.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">WS2812B</text>
      </g>
    );
  },
};

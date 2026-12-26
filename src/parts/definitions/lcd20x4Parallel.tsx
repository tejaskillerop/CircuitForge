import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vss', name: 'VSS (GND 0V)', shortLabel: 'VSS', type: 'ground', optional: false },
    { id: 'vdd', name: 'VDD (+5V Logic)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
    { id: 'v0', name: 'V0 (Contrast Trim)', shortLabel: 'V0', type: 'analog' },
    { id: 'rs', name: 'RS (Reg Select)', shortLabel: 'RS', type: 'digital' },
    { id: 'rw', name: 'R/W (Read/Write)', shortLabel: 'RW', type: 'digital' },
    { id: 'e', name: 'E (Enable Clock)', shortLabel: 'E', type: 'digital' },
    { id: 'd0', name: 'D0', shortLabel: 'D0', type: 'digital' },
    { id: 'd1', name: 'D1', shortLabel: 'D1', type: 'digital' },
    { id: 'd2', name: 'D2', shortLabel: 'D2', type: 'digital' },
    { id: 'd3', name: 'D3', shortLabel: 'D3', type: 'digital' },
    { id: 'd4', name: 'D4', shortLabel: 'D4', type: 'digital' },
    { id: 'd5', name: 'D5', shortLabel: 'D5', type: 'digital' },
    { id: 'd6', name: 'D6', shortLabel: 'D6', type: 'digital' },
    { id: 'd7', name: 'D7', shortLabel: 'D7', type: 'digital' },
    { id: 'a', name: 'A (Backlight Anode +)', shortLabel: 'LED+', type: 'power', maxV: 5.5 },
    { id: 'k', name: 'K (Backlight Cathode -)', shortLabel: 'LED-', type: 'ground' },
  ] as SimplePinSpec[],
  { side: 'top', fixedCoord: 0, startOffset: 15, pitch: 13 }
);

export const lcd20x4ParallelPart: PartDefinition<{ line1: string; line2: string }> = {
  id: 'lcd-20x4-parallel',
  name: '20×4 LCD Parallel (16-Pin)',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.sparkfun.com/datasheets/LCD/HD44780.pdf',
  description: '20×4 character parallel HD44780 LCD with full 16-pin D0–D7 bus and backlit A/K anode-cathode.',
  pinoutNote: 'Datasheet Ref: HD44780 16-pin parallel (VSS..VDD..D0–D7, A, K). Needs 220Ω resistor on backlight A if not onboard. Simplified model.',
  tags: ['lcd', '20x4', 'parallel', 'hd44780', '16-pin', 'display'],
  width: 226,
  height: 112,
  defaultProps: { line1: 'HD44780 20x4 LCD', line2: 'Parallel 4/8-bit' },
  propertySchema: [
    { key: 'line1', label: 'Row 1 Text', type: 'text' },
    { key: 'line2', label: 'Row 2 Text', type: 'text' },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: '20×4 Character Parallel LCD (HD44780)',
    partNumber: 'LCD2004-16P',
    valueLabel: '5V • 16-Pin Parallel',
    category: 'Displays',
    approxCostUsd: 6.9,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `lcd20p_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.vss, resistance: 1200, pinAId: 'vdd', pinBId: 'vss' },
    { kind: 'resistor', id: `lcd20bl_${instance.instanceId}`, nodeA: pinNetMap.a, nodeB: pinNetMap.k, resistance: 200, pinAId: 'a', pinBId: 'k' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: '20×4 Parallel LCD', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vdd', gndPin: 'vss', minV: 4.5, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vdd ?? 0) - (runtime.pinVoltages.vss ?? 0);
    return (
      <IllustratedDisplayBody
        width={226}
        height={112}
        title="HD44780 20×4"
        pcbColor="#14532d"
        screenBg="#65a30d"
        screenFg="#0f172a"
        lines={[
          String(instance.props.line1 || 'HD44780 20x4 LCD').slice(0, 20),
          String(instance.props.line2 || 'Parallel 4/8-bit').slice(0, 20),
        ]}
        isRunning={isRunning && v >= 4.2}
      />
    );
  },
};

import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatVoltage } from '@/engine/mnaSolver';

export interface Lcd16x2Props extends Record<string, unknown> {
  line1: string;
  line2: string;
}

export const lcd16x2Part: PartDefinition<Lcd16x2Props> = {
  id: 'lcd-16x2',
  name: '16×2 LCD Display',
  category: 'output',
  description: 'HD44780 16×2 character LCD module with authentic 16-pin parallel header and LED backlight.',
  pinoutNote:
    'Standard Hitachi HD44780 16-pin single-row top header (left-to-right): 1 VSS (GND), 2 VDD (+5V), 3 V0 (Contrast), 4 RS, 5 RW, 6 E, 7–10 D0–D3, 11–14 D4–D7, 15 A (Backlight +), 16 K (Backlight -). Text preview renders when VDD (5V) and VSS (GND) are powered.',
  tags: ['lcd', '16x2', 'hd44780', 'display', 'screen', 'character'],
  model3d: { kind: 'lcd-16x2' },
  width: 260,
  height: 115,
  defaultProps: {
    line1: 'CircuitForge v1 ',
    line2: 'Temp: 24C Ready ',
  },
  propertySchema: [
    { key: 'line1', label: 'Display Row 1 (16 chars)', type: 'text' },
    { key: 'line2', label: 'Display Row 2 (16 chars)', type: 'text' },
  ],
  pins: [
    { id: 'vss', name: 'Pin 1: VSS (GND)', shortLabel: 'VSS', x: 25, y: 0, side: 'top', electricalType: 'ground' },
    { id: 'vdd', name: 'Pin 2: VDD (+5V)', shortLabel: 'VDD', x: 39, y: 0, side: 'top', electricalType: 'power', maxVoltage: 5.5 },
    { id: 'v0', name: 'Pin 3: V0 (Contrast)', shortLabel: 'V0', x: 53, y: 0, side: 'top', electricalType: 'analog', optional: true },
    { id: 'rs', name: 'Pin 4: RS (Register Select)', shortLabel: 'RS', x: 67, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'rw', name: 'Pin 5: RW (Read/Write)', shortLabel: 'RW', x: 81, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'e', name: 'Pin 6: E (Enable)', shortLabel: 'E', x: 95, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'd0', name: 'Pin 7: D0', shortLabel: 'D0', x: 109, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'd1', name: 'Pin 8: D1', shortLabel: 'D1', x: 123, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'd2', name: 'Pin 9: D2', shortLabel: 'D2', x: 137, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'd3', name: 'Pin 10: D3', shortLabel: 'D3', x: 151, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'd4', name: 'Pin 11: D4', shortLabel: 'D4', x: 165, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'd5', name: 'Pin 12: D5', shortLabel: 'D5', x: 179, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'd6', name: 'Pin 13: D6', shortLabel: 'D6', x: 193, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'd7', name: 'Pin 14: D7', shortLabel: 'D7', x: 207, y: 0, side: 'top', electricalType: 'digital', optional: true },
    { id: 'bla', name: 'Pin 15: Backlight A (+)', shortLabel: 'A+', x: 221, y: 0, side: 'top', electricalType: 'power', optional: true },
    { id: 'blk', name: 'Pin 16: Backlight K (-)', shortLabel: 'K-', x: 235, y: 0, side: 'top', electricalType: 'ground', optional: true },
  ],
  bomSpec: () => ({
    partName: '16×2 Character LCD (HD44780 16-Pin)',
    partNumber: 'LCD1602A',
    valueLabel: '5V Parallel (4/8-bit)',
    category: 'Output',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const elements: MnaElement[] = [
      { kind: 'resistor', id: `lcd_logic_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.vss, resistance: 2500, pinAId: 'vdd', pinBId: 'vss' },
      { kind: 'diode', id: `lcd_bl_${instance.instanceId}`, anodeNode: pinNetMap.bla, cathodeNode: pinNetMap.blk, forwardVoltage: 3.2, onResistance: 47, anodePinId: 'bla', cathodePinId: 'blk' },
    ];
    for (const p of ['v0', 'rs', 'rw', 'e', 'd0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7']) {
      elements.push({ kind: 'resistor', id: `lcd_${p}_${instance.instanceId}`, nodeA: pinNetMap[p], nodeB: pinNetMap.vss, resistance: 100_000, pinAId: p });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const vdd = (runtime.pinVoltages.vdd ?? 0) - (runtime.pinVoltages.vss ?? 0);
    const bl = (runtime.pinVoltages.bla ?? 0) - (runtime.pinVoltages.blk ?? 0);
    return {
      label: vdd >= 4.2 ? `ON (${formatVoltage(vdd)})${bl >= 3.2 ? ' • BL LIT' : ''}` : `Unpowered (${formatVoltage(vdd)})`,
      status: vdd > 5.5 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      const vdd = (runtime.pinVoltages.vdd ?? 0) - (runtime.pinVoltages.vss ?? 0);
      if ((connectedPins.rs || connectedPins.e || connectedPins.d4) && (!connectedPins.vdd || !connectedPins.vss)) {
        diagnostics.push({
          id: `lcd_pwr_${instance.instanceId}`,
          severity: 'error',
          title: '16×2 LCD Missing Logic Power',
          message: 'Control/data lines are wired, but Pin 2 (VDD +5V) and Pin 1 (VSS GND) are not both connected.',
          fixHint: 'Connect Pin 1 (VSS) to GND and Pin 2 (VDD) to 5V.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [
            { partInstanceId: instance.instanceId, pinId: 'vdd' },
            { partInstanceId: instance.instanceId, pinId: 'vss' },
          ],
          wireIds: [],
        });
      } else if (vdd > 5.5) {
        diagnostics.push({
          id: `lcd_ov_${instance.instanceId}`,
          severity: 'error',
          title: 'LCD1602 Over-Voltage!',
          message: `VDD is receiving ${formatVoltage(vdd)} (HD44780 max rating is 5.5V).`,
          fixHint: 'Power VDD strictly from a regulated 5V rail.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'vdd' }],
          wireIds: [],
        });
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vdd = (runtime.pinVoltages.vdd ?? 0) - (runtime.pinVoltages.vss ?? 0);
    const blV = (runtime.pinVoltages.bla ?? 0) - (runtime.pinVoltages.blk ?? 0);
    const powered = isRunning && vdd >= 4.0;
    const lit = isRunning && (blV >= 3.2 || (!runtime.pinVoltages.bla && powered));
    const labels = ['VSS', 'VDD', 'V0', 'RS', 'RW', 'E', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'A+', 'K-'];
    return (
      <g>
        {/* Matte Green HD44780 PCB + Corner M2.5 Brass Mounting Holes */}
        <rect x="4" y="6" width="252" height="104" rx="5" fill="#14532d" stroke="#0b0e14" strokeWidth="2.4" />
        {[[12, 14], [248, 14], [12, 102], [248, 102]].map(([mx, my], i) => (
          <g key={i}>
            <circle cx={mx} cy={my} r="4.5" fill="#d97706" stroke="#0b0e14" strokeWidth="1.2" />
            <circle cx={mx} cy={my} r="2.2" fill="#0f172a" />
          </g>
        ))}

        {/* 16-Pin Top Header Bar */}
        <rect x="18" y="0" width="224" height="11" rx="2" fill="#11151c" stroke="#0b0e14" strokeWidth="1.6" />
        {labels.map((lbl, idx) => (
          <text
            key={lbl}
            x={25 + idx * 14}
            y="21"
            textAnchor="middle"
            fill={idx === 0 || idx === 15 ? '#5eead4' : idx === 1 || idx === 14 ? '#fb923c' : '#e2e8f0'}
            fontSize="4.8"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {lbl}
          </text>
        ))}

        {/* Stamped Charcoal Metal Retaining Frame & Active LCD Glass */}
        <rect x="16" y="27" width="228" height="75" rx="4" fill="#181b20" stroke="#0b0e14" strokeWidth="2" />
        <rect x="22" y="32" width="216" height="65" rx="2" fill="#090d16" stroke="#334155" strokeWidth="1" />
        <rect
          x="26"
          y="35"
          width="208"
          height="59"
          rx="2"
          fill={powered ? (lit ? '#38bdf8' : '#0284c7') : '#1c2c38'}
        />
        <text x="34" y="58" fill={powered ? '#0f172a' : '#475569'} fontSize="13.2" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          {String(instance.props.line1 ?? 'CircuitForge    ').slice(0, 16)}
        </text>
        <text x="34" y="81" fill={powered ? '#0f172a' : '#475569'} fontSize="13.2" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          {String(instance.props.line2 ?? 'Ready           ').slice(0, 16)}
        </text>
      </g>
    );
  },
};

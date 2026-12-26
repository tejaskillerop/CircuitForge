import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: ST7920 128x64 Graphic LCD (QC12864B 20-pin top header)
 */
const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'Pin 1: GND / VSS', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'Pin 2: VCC / VDD (+5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'v0', name: 'Pin 3: V0 Contrast', shortLabel: 'V0', type: 'analog' },
    { id: 'rs', name: 'Pin 4: RS (SPI CS)', shortLabel: 'RS', type: 'digital' },
    { id: 'rw', name: 'Pin 5: R/W (SPI SID)', shortLabel: 'RW', type: 'digital' },
    { id: 'e', name: 'Pin 6: E (SPI SCLK)', shortLabel: 'E', type: 'digital' },
    { id: 'db0', name: 'Pin 7: DB0', shortLabel: 'D0', type: 'digital' },
    { id: 'db1', name: 'Pin 8: DB1', shortLabel: 'D1', type: 'digital' },
    { id: 'db2', name: 'Pin 9: DB2', shortLabel: 'D2', type: 'digital' },
    { id: 'db3', name: 'Pin 10: DB3', shortLabel: 'D3', type: 'digital' },
    { id: 'db4', name: 'Pin 11: DB4', shortLabel: 'D4', type: 'digital' },
    { id: 'db5', name: 'Pin 12: DB5', shortLabel: 'D5', type: 'digital' },
    { id: 'db6', name: 'Pin 13: DB6', shortLabel: 'D6', type: 'digital' },
    { id: 'db7', name: 'Pin 14: DB7', shortLabel: 'D7', type: 'digital' },
    { id: 'psb', name: 'Pin 15: PSB (GND=SPI, VCC=Parallel)', shortLabel: 'PSB', type: 'digital' },
    { id: 'nc', name: 'Pin 16: NC', shortLabel: 'NC', type: 'passive' },
    { id: 'rst', name: 'Pin 17: RST Reset', shortLabel: 'RST', type: 'digital' },
    { id: 'vout', name: 'Pin 18: VOUT (-Vee Bias)', shortLabel: 'VOUT', type: 'power' },
    { id: 'bla', name: 'Pin 19: Backlight Anode (+)', shortLabel: 'BLA', type: 'power', maxV: 5.5 },
    { id: 'blk', name: 'Pin 20: Backlight Cathode (-)', shortLabel: 'BLK', type: 'ground' },
  ] as SimplePinSpec[],
  { side: 'top', fixedCoord: 0, startOffset: 20, pitch: 14 }
);

export const glcd128x64Part: PartDefinition<{ textLine: string }> = {
  id: 'glcd-128x64',
  name: '128×64 Graphic LCD',
  category: 'output',
  description: 'ST7920 20-pin 128×64 dot-matrix graphic LCD supporting 8-bit parallel or 3-wire SPI (tie PSB LOW).',
  pinoutNote:
    'Datasheet Ref: QC12864B / ST7920 20-pin top header (GND, VCC, V0, RS, RW, E, DB0..DB7, PSB, NC, RST, VOUT, BLA, BLK). Simplified graphic bitmap display model.',
  tags: ['glcd', '128x64', 'st7920', 'lcd', 'graphic', 'display'],
  width: 306,
  height: 158,
  defaultProps: { textLine: 'GLCD 128x64 OK' },
  propertySchema: [{ key: 'textLine', label: 'Graphic Display Label', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: '128×64 Graphic LCD (ST7920)',
    partNumber: 'QC12864B-ST7920',
    valueLabel: '5V • Parallel / SPI • 20-Pin',
    category: 'LEDs & Displays',
    approxCostUsd: 8.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `glcd_pwr_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 800, pinAId: 'vcc', pinBId: 'gnd' },
    { kind: 'diode', id: `glcd_bl_${instance.instanceId}`, anodeNode: pinNetMap.bla, cathodeNode: pinNetMap.blk, forwardVoltage: 3.4, onResistance: 47, anodePinId: 'bla', cathodePinId: 'blk' },
  ],
  getLiveReading: (runtime) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return {
      label: vcc >= 4.2 ? `128×64 ACTIVE (${vcc.toFixed(1)}V)` : 'Unpowered',
      status: vcc > 5.5 ? 'danger' : 'normal',
    };
  },
  renderSvg: ({ instance, isRunning, runtime }) => {
    const vcc = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    const on = isRunning && vcc >= 4.2;
    return (
      <g>
        <rect x={4} y={6} width={298} height={146} rx={5} fill="#14532d" stroke="#0b0e14" strokeWidth={2.4} />
        <rect x={14} y={0} width={278} height={10} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.4} />
        {/* Bezel & Active Blue-White Graphic LCD Viewport */}
        <rect x={18} y={24} width={270} height={116} rx={4} fill="#181b20" stroke="#0b0e14" strokeWidth={2} />
        <rect x={28} y={32} width={250} height={100} rx={2} fill={on ? '#1d4ed8' : '#1e293b'} stroke="#090d16" strokeWidth={1.4} />
        <rect x={36} y={40} width={234} height={84} fill="none" stroke={on ? '#93c5fd' : '#334155'} strokeWidth={1.2} />
        <path d="M 46 112 L 80 94 L 112 104 L 154 78 L 196 90 L 240 62 L 260 66" fill="none" stroke={on ? '#e0f2fe' : '#334155'} strokeWidth={2} />
        <text x={153} y={64} textAnchor="middle" fill={on ? '#ffffff' : '#64748b'} fontSize={12} fontWeight={800} fontFamily="JetBrains Mono, monospace">
          {String(instance.props.textLine ?? 'GLCD 128x64 OK').slice(0, 18)}
        </text>
      </g>
    );
  },
};

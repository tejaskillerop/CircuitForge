import { PartDefinition } from '../types';
import {
  buildDualRowPins,
  GrittyDipIcBody,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: Microchip MCP23017-E/SP 28-Pin SPDIP 16-Bit I2C I/O Expander
 */
const LEFT: SimplePinSpec[] = [
  { id: 'gpb0', name: 'Pin 1: GPB0', shortLabel: 'B0', type: 'digital' },
  { id: 'gpb1', name: 'Pin 2: GPB1', shortLabel: 'B1', type: 'digital' },
  { id: 'gpb2', name: 'Pin 3: GPB2', shortLabel: 'B2', type: 'digital' },
  { id: 'gpb3', name: 'Pin 4: GPB3', shortLabel: 'B3', type: 'digital' },
  { id: 'gpb4', name: 'Pin 5: GPB4', shortLabel: 'B4', type: 'digital' },
  { id: 'gpb5', name: 'Pin 6: GPB5', shortLabel: 'B5', type: 'digital' },
  { id: 'gpb6', name: 'Pin 7: GPB6', shortLabel: 'B6', type: 'digital' },
  { id: 'gpb7', name: 'Pin 8: GPB7', shortLabel: 'B7', type: 'digital' },
  { id: 'vdd', name: 'Pin 9: VDD (1.8V–5.5V)', shortLabel: 'VDD', type: 'power', maxV: 5.5, optional: false },
  { id: 'vss', name: 'Pin 10: VSS (Ground)', shortLabel: 'VSS', type: 'ground', optional: false },
  { id: 'nc1', name: 'Pin 11: NC', shortLabel: 'NC', type: 'passive' },
  { id: 'scl', name: 'Pin 12: SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
  { id: 'sda', name: 'Pin 13: SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
  { id: 'nc2', name: 'Pin 14: NC', shortLabel: 'NC', type: 'passive' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'gpA7', name: 'Pin 28: GPA7', shortLabel: 'A7', type: 'digital' },
  { id: 'gpA6', name: 'Pin 27: GPA6', shortLabel: 'A6', type: 'digital' },
  { id: 'gpA5', name: 'Pin 26: GPA5', shortLabel: 'A5', type: 'digital' },
  { id: 'gpA4', name: 'Pin 25: GPA4', shortLabel: 'A4', type: 'digital' },
  { id: 'gpA3', name: 'Pin 24: GPA3', shortLabel: 'A3', type: 'digital' },
  { id: 'gpA2', name: 'Pin 23: GPA2', shortLabel: 'A2', type: 'digital' },
  { id: 'gpA1', name: 'Pin 22: GPA1', shortLabel: 'A1', type: 'digital' },
  { id: 'gpA0', name: 'Pin 21: GPA0', shortLabel: 'A0', type: 'digital' },
  { id: 'inta', name: 'Pin 20: INTA Interrupt', shortLabel: 'INTA', type: 'output' },
  { id: 'intb', name: 'Pin 19: INTB Interrupt', shortLabel: 'INTB', type: 'output' },
  { id: 'reset', name: 'Pin 18: RESET (Active LOW)', shortLabel: 'RST', type: 'digital' },
  { id: 'a2', name: 'Pin 17: A2 Address Bit', shortLabel: 'A2', type: 'digital' },
  { id: 'a1', name: 'Pin 16: A1 Address Bit', shortLabel: 'A1', type: 'digital' },
  { id: 'a0', name: 'Pin 15: A0 Address Bit', shortLabel: 'A0', type: 'digital' },
];

const WIDTH = 110;
const HEIGHT = 248;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 20, 16, 5.5, 25);

export const mcp23017Part: PartDefinition = {
  id: 'mcp23017',
  name: 'MCP23017 I/O Expander',
  category: 'ic',
  description: '28-pin SPDIP 16-bit bidirectional GPIO expander over I2C (address 0x20–0x27) with INTA/INTB interrupts.',
  pinoutNote:
    'Datasheet Ref: Microchip MCP23017-E/SP 28-pin SPDIP (Pins 1–14 left top-to-bottom, 28–15 right top-to-bottom). 1.8V–5.5V supply. Simplified I2C expander behavioral model.',
  tags: ['mcp23017', 'i2c', 'expander', 'gpio', '16-bit', 'ic', 'dip-28'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({
    partName: 'MCP23017 16-Bit I2C I/O Expander',
    partNumber: 'MCP23017-E/SP',
    valueLabel: 'SPDIP-28 • I2C 0x20',
    category: 'Drivers & ICs',
    approxCostUsd: 1.6,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `mcp_pwr_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.vss, resistance: 1200, pinAId: 'vdd', pinBId: 'vss' },
    { kind: 'resistor', id: `mcp_scl_${instance.instanceId}`, nodeA: pinNetMap.scl, nodeB: pinNetMap.vss, resistance: 100_000, pinAId: 'scl' },
    { kind: 'resistor', id: `mcp_sda_${instance.instanceId}`, nodeA: pinNetMap.sda, nodeB: pinNetMap.vss, resistance: 100_000, pinAId: 'sda' },
  ],
  getLiveReading: (runtime) => {
    const vdd = (runtime.pinVoltages.vdd ?? 0) - (runtime.pinVoltages.vss ?? 0);
    return {
      label: vdd >= 1.8 ? `0x20 ONLINE (${vdd.toFixed(1)}V)` : 'Unpowered',
      status: vdd > 5.5 ? 'danger' : 'normal',
    };
  },
  renderSvg: () => (
    <g>
      {LEFT.map((_, i) => (
        <g key={i}>
          <rect x={0} y={20 + i * 16 - 2.5} width={10} height={5} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1} />
          <rect x={WIDTH - 10} y={20 + i * 16 - 2.5} width={10} height={5} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1} />
        </g>
      ))}
      <GrittyDipIcBody width={WIDTH} height={HEIGHT} title="MCP23017" subtitle="16-BIT I2C" accent="#38bdf8" />
    </g>
  ),
};

import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { ARDUINO_PIN_MAP, UnoPinElectricalState } from '@/engine/avrRunner';

/**
 * Datasheet Reference: Arduino Uno R3 Schematic & Board (Model A000066 / ATmega328P-PU DIP-28)
 * - Top Header J3/J2 (left-to-right): SCL, SDA, AREF, GND (beside D13), 13, 12, ~11(PWM), ~10(PWM), ~9(PWM), 8 | 7, ~6(PWM), ~5(PWM), 4, ~3(PWM), 2, TX1, RX0
 * - Bottom Power Header (NC slot unpopulated + IOREF, RESET, 3V3, 5V, GND, GND2, VIN) & Analog In (A0..A3, A4/SDA, A5/SCL)
 * - Right-Edge 2x3 ICSP Header (ATmega328P ISP): 1 MISO (D12), 2 +5V, 3 SCK (D13), 4 MOSI (D11), 5 RESET, 6 GND
 */
export interface ArduinoUnoProps extends Record<string, unknown> {
  d13High: boolean;
}

export const arduinoUnoPart: PartDefinition<ArduinoUnoProps> = {
  id: 'arduino-uno',
  name: 'Arduino Uno R3',
  category: 'brain',
  description:
    'ATmega328P microcontroller board with full R3 digital (D0–D13, 6 PWM), analog (A0–A5), I2C (SDA/SCL), power, and ICSP headers.',
  pinoutNote:
    'Datasheet Ref: Arduino Uno R3 (A000066 / ATmega328P). Full 37-pin layout: Top D0(RX)–D13 (PWM on D3/5/6/9/10/11), AREF, GND_TOP, SDA/SCL; Bottom [NC blank], IOREF, RESET, 3V3, 5V, GND×2, VIN, A0–A5 (A4=SDA, A5=SCL); Right 2×3 ICSP (MISO, 5V, SCK, MOSI, RST, GND). Live avr8js executes D2/D3/D5/D6/D9/D10/D11/D13 and A0–A2.',
  tags: ['arduino', 'uno', 'r3', 'microcontroller', 'atmega328p', 'brain', 'mcu', 'icsp'],
  model3d: { kind: 'arduino-uno' },
  width: 350,
  height: 196,
  defaultProps: {
    d13High: true,
  },
  propertySchema: [
    {
      key: 'd13High',
      label: 'Pin D13 Idle Fallback (HIGH 5V)',
      type: 'boolean',
    },
  ],
  pins: [
    // Top Digital & I2C Header (18 pins: SCL, SDA, AREF, GND_TOP, D13..D8 | D7..D0)
    { id: 'SCL', name: 'I2C Clock (SCL / A5)', shortLabel: 'SCL', x: 68, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },
    { id: 'SDA', name: 'I2C Data (SDA / A4)', shortLabel: 'SDA', x: 82, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },
    { id: 'AREF', name: 'Analog Reference (AREF)', shortLabel: 'AREF', x: 96, y: 0, side: 'top', electricalType: 'analog', optional: true },
    { id: 'GND_TOP', name: 'Ground (Top Header beside D13)', shortLabel: 'GND', x: 110, y: 0, side: 'top', electricalType: 'ground', optional: true },
    { id: 'D13', name: 'Digital D13 (SCK / Built-in LED)', shortLabel: 'D13', x: 124, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },
    { id: 'D12', name: 'Digital D12 (MISO)', shortLabel: 'D12', x: 138, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },
    { id: 'D11', name: 'Digital D11 (PWM~ / MOSI)', shortLabel: '~D11', x: 152, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 40, optional: true },
    { id: 'D10', name: 'Digital D10 (PWM~ / SS)', shortLabel: '~D10', x: 166, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 40, optional: true },
    { id: 'D9', name: 'Digital D9 (PWM~)', shortLabel: '~D9', x: 180, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 40, optional: true },
    { id: 'D8', name: 'Digital D8', shortLabel: 'D8', x: 194, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },

    { id: 'D7', name: 'Digital D7', shortLabel: 'D7', x: 222, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },
    { id: 'D6', name: 'Digital D6 (PWM~)', shortLabel: '~D6', x: 236, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 40, optional: true },
    { id: 'D5', name: 'Digital D5 (PWM~)', shortLabel: '~D5', x: 250, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 40, optional: true },
    { id: 'D4', name: 'Digital D4', shortLabel: 'D4', x: 264, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },
    { id: 'D3', name: 'Digital D3 (PWM~ / INT1)', shortLabel: '~D3', x: 278, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 40, optional: true },
    { id: 'D2', name: 'Digital D2 (INT0)', shortLabel: 'D2', x: 292, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },
    { id: 'D1', name: 'Digital D1 (TX / UART TX)', shortLabel: 'TX1', x: 306, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },
    { id: 'D0', name: 'Digital D0 (RX / UART RX)', shortLabel: 'RX0', x: 320, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 40, optional: true },

    // Bottom Power Header (NC blank slot at x=92; 7 active pins: IOREF, RESET, 3V3, 5V, GND, GND2, VIN)
    { id: 'IOREF', name: 'IOREF (5V Reference)', shortLabel: 'IORF', x: 106, y: 196, side: 'bottom', electricalType: 'power', maxCurrentMa: 50, optional: true },
    { id: 'RESET', name: 'RESET (Active-LOW)', shortLabel: 'RST', x: 120, y: 196, side: 'bottom', electricalType: 'digital', optional: true },
    { id: '3V3', name: '3.3V Regulated Output', shortLabel: '3V3', x: 134, y: 196, side: 'bottom', electricalType: 'power', maxCurrentMa: 150, optional: true },
    { id: '5V', name: '5V Regulated Output', shortLabel: '5V', x: 148, y: 196, side: 'bottom', electricalType: 'power', maxCurrentMa: 500, optional: true },
    { id: 'GND', name: 'Ground (GND 1)', shortLabel: 'GND', x: 162, y: 196, side: 'bottom', electricalType: 'ground' },
    { id: 'GND2', name: 'Ground (GND 2)', shortLabel: 'GND', x: 176, y: 196, side: 'bottom', electricalType: 'ground', optional: true },
    { id: 'VIN', name: 'VIN External Input (7–12V)', shortLabel: 'VIN', x: 190, y: 196, side: 'bottom', electricalType: 'power', maxVoltage: 12, optional: true },

    // Bottom Analog In Header (A0..A5 with A4=SDA, A5=SCL)
    { id: 'A0', name: 'Analog In A0 (PC0)', shortLabel: 'A0', x: 250, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A1', name: 'Analog In A1 (PC1)', shortLabel: 'A1', x: 264, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A2', name: 'Analog In A2 (PC2)', shortLabel: 'A2', x: 278, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A3', name: 'Analog In A3 (PC3)', shortLabel: 'A3', x: 292, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A4', name: 'Analog In A4 (SDA / PC4)', shortLabel: 'A4', x: 306, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A5', name: 'Analog In A5 (SCL / PC5)', shortLabel: 'A5', x: 320, y: 196, side: 'bottom', electricalType: 'analog', optional: true },

    // Right-Edge 2x3 ICSP Header (ATmega328P ISP)
    { id: 'ICSP_MISO', name: 'ICSP Pin 1: MISO (D12)', shortLabel: 'MISO', x: 350, y: 74, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ICSP_VCC', name: 'ICSP Pin 2: VCC (+5V)', shortLabel: '5V', x: 350, y: 88, side: 'right', electricalType: 'power', optional: true },
    { id: 'ICSP_SCK', name: 'ICSP Pin 3: SCK (D13)', shortLabel: 'SCK', x: 350, y: 102, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ICSP_MOSI', name: 'ICSP Pin 4: MOSI (D11)', shortLabel: 'MOSI', x: 350, y: 116, side: 'right', electricalType: 'pwm', optional: true },
    { id: 'ICSP_RST', name: 'ICSP Pin 5: RESET', shortLabel: 'RST', x: 350, y: 130, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ICSP_GND', name: 'ICSP Pin 6: GND', shortLabel: 'GND', x: 350, y: 144, side: 'right', electricalType: 'ground', optional: true },
  ],
  bomSpec: () => ({
    partName: 'Arduino Uno R3 (ATmega328P)',
    partNumber: 'A000066',
    valueLabel: '5V / 16MHz / 37 Pins',
    category: 'Brains',
    approxCostUsd: 12.0,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime, isRunning }) => {
    const elements: MnaElement[] = [
      { kind: 'voltage_source', id: `uno_5v_${instance.instanceId}`, posNode: pinNetMap['5V'], negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 0.1, posPinId: '5V', negPinId: 'GND' },
      { kind: 'voltage_source', id: `uno_3v3_${instance.instanceId}`, posNode: pinNetMap['3V3'], negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 0.2, posPinId: '3V3' },
      { kind: 'voltage_source', id: `uno_ioref_${instance.instanceId}`, posNode: pinNetMap.IOREF, negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 10, posPinId: 'IOREF' },
      // GND bridges
      { kind: 'resistor', id: `uno_gnd2_tie_${instance.instanceId}`, nodeA: pinNetMap.GND2, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND2', pinBId: 'GND' },
      { kind: 'resistor', id: `uno_gndt_tie_${instance.instanceId}`, nodeA: pinNetMap.GND_TOP, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND_TOP', pinBId: 'GND' },
      // I2C & ICSP internal PCB bridges
      { kind: 'resistor', id: `uno_sda_a4_${instance.instanceId}`, nodeA: pinNetMap.SDA, nodeB: pinNetMap.A4, resistance: 0.01, pinAId: 'SDA', pinBId: 'A4' },
      { kind: 'resistor', id: `uno_scl_a5_${instance.instanceId}`, nodeA: pinNetMap.SCL, nodeB: pinNetMap.A5, resistance: 0.01, pinAId: 'SCL', pinBId: 'A5' },
      { kind: 'resistor', id: `uno_icsp_miso_${instance.instanceId}`, nodeA: pinNetMap.ICSP_MISO, nodeB: pinNetMap.D12, resistance: 0.01, pinAId: 'ICSP_MISO', pinBId: 'D12' },
      { kind: 'resistor', id: `uno_icsp_vcc_${instance.instanceId}`, nodeA: pinNetMap.ICSP_VCC, nodeB: pinNetMap['5V'], resistance: 0.01, pinAId: 'ICSP_VCC', pinBId: '5V' },
      { kind: 'resistor', id: `uno_icsp_sck_${instance.instanceId}`, nodeA: pinNetMap.ICSP_SCK, nodeB: pinNetMap.D13, resistance: 0.01, pinAId: 'ICSP_SCK', pinBId: 'D13' },
      { kind: 'resistor', id: `uno_icsp_mosi_${instance.instanceId}`, nodeA: pinNetMap.ICSP_MOSI, nodeB: pinNetMap.D11, resistance: 0.01, pinAId: 'ICSP_MOSI', pinBId: 'D11' },
      { kind: 'resistor', id: `uno_icsp_rst_${instance.instanceId}`, nodeA: pinNetMap.ICSP_RST, nodeB: pinNetMap.RESET, resistance: 0.01, pinAId: 'ICSP_RST', pinBId: 'RESET' },
      { kind: 'resistor', id: `uno_icsp_gnd_${instance.instanceId}`, nodeA: pinNetMap.ICSP_GND, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'ICSP_GND', pinBId: 'GND' },
      // RESET pull-up, VIN & AREF
      { kind: 'voltage_source', id: `uno_rst_pu_${instance.instanceId}`, posNode: pinNetMap.RESET, negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 10_000, posPinId: 'RESET' },
      { kind: 'resistor', id: `uno_vin_in_${instance.instanceId}`, nodeA: pinNetMap.VIN, nodeB: pinNetMap.GND, resistance: 100_000, pinAId: 'VIN' },
      { kind: 'resistor', id: `uno_aref_in_${instance.instanceId}`, nodeA: pinNetMap.AREF, nodeB: pinNetMap.GND, resistance: 1_000_000, pinAId: 'AREF' },
    ];

    for (const extraPin of ['D0', 'D1', 'D4', 'D7', 'D8', 'D12', 'A3', 'A4', 'A5']) {
      elements.push({ kind: 'resistor', id: `uno_ext_${extraPin}_${instance.instanceId}`, nodeA: pinNetMap[extraPin], nodeB: pinNetMap.GND, resistance: 1_000_000, pinAId: extraPin });
    }

    const unoPins = runtime.internalState?.unoPins as Record<string, UnoPinElectricalState> | undefined;
    if (isRunning && unoPins) {
      for (const pinId of Object.keys(ARDUINO_PIN_MAP)) {
        const pState = unoPins[pinId];
        if (!pState) continue;
        if (pState.isOutput) {
          elements.push({ kind: 'voltage_source', id: `uno_${pinId}_${instance.instanceId}`, posNode: pinNetMap[pinId], negNode: pinNetMap.GND, voltage: pState.voltage, seriesResistance: 1, posPinId: pinId });
        } else if (pState.isPullup) {
          elements.push({ kind: 'voltage_source', id: `uno_pu_${pinId}_${instance.instanceId}`, posNode: pinNetMap[pinId], negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 30_000, posPinId: pinId });
        } else {
          elements.push({ kind: 'resistor', id: `uno_in_${pinId}_${instance.instanceId}`, nodeA: pinNetMap[pinId], nodeB: pinNetMap.GND, resistance: 1_000_000, pinAId: pinId });
        }
      }
      return elements;
    }

    elements.push({ kind: 'voltage_source', id: `uno_d13_${instance.instanceId}`, posNode: pinNetMap.D13, negNode: pinNetMap.GND, voltage: instance.props.d13High ? 5.0 : 0.0, seriesResistance: 1, posPinId: 'D13' });
    for (const aPin of ['A0', 'A1', 'A2']) {
      elements.push({ kind: 'resistor', id: `uno_${aPin}_${instance.instanceId}`, nodeA: pinNetMap[aPin], nodeB: pinNetMap.GND, resistance: 1_000_000, pinAId: aPin });
    }
    return elements;
  },
  getLiveReading: (runtime) => {
    const iD13 = Math.abs(runtime.pinCurrents.D13 ?? 0);
    const vD13 = runtime.pinVoltages.D13 ?? 0;
    return {
      label: `5V • D13 ${formatVoltage(vD13)} (${formatCurrent(iD13)})`,
      status: iD13 > 0.04 ? 'danger' : 'normal',
    };
  },
  checkerRules: [
    ({ instance, definition, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      for (const pin of definition.pins) {
        if (pin.electricalType !== 'digital' && pin.electricalType !== 'pwm') continue;
        const ma = Math.abs(runtime.pinCurrents[pin.id] ?? 0) * 1000;
        if (ma > 40) {
          diagnostics.push({
            id: `uno_pin_oc_${instance.instanceId}_${pin.id}`,
            severity: 'error',
            title: `Arduino Pin ${pin.id} Overcurrent!`,
            message: `Pin ${pin.id} is sourcing/sinking ${ma.toFixed(1)} mA, exceeding the ATmega328P's 40 mA absolute pin limit.`,
            fixHint: 'Add a 220Ω–330Ω resistor for LEDs, or use a transistor / L293D driver for motors.',
            partInstanceIds: [instance.instanceId],
            pinRefs: [{ partInstanceId: instance.instanceId, pinId: pin.id }],
            wireIds: [],
          });
        }
      }
      return diagnostics;
    },
  ],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const d13Active = isRunning && (runtime.pinVoltages.D13 ?? 0) > 2.5;
    const vD13 = runtime.pinVoltages.D13 ?? 0;
    const topPinLabels = [
      { x: 68, t: 'SCL' }, { x: 82, t: 'SDA' }, { x: 96, t: 'ARF' }, { x: 110, t: 'GND' },
      { x: 124, t: '13' }, { x: 138, t: '12' }, { x: 152, t: '~11' }, { x: 166, t: '~10' },
      { x: 180, t: '~9' }, { x: 194, t: '8' },
      { x: 222, t: '7' }, { x: 236, t: '~6' }, { x: 250, t: '~5' }, { x: 264, t: '4' },
      { x: 278, t: '~3' }, { x: 292, t: '2' }, { x: 306, t: 'TX1' }, { x: 320, t: 'RX0' },
    ];
    const bottomPinLabels = [
      { x: 92, t: 'NC', c: '#64748b' }, { x: 106, t: 'IOR', c: '#f97316' },
      { x: 120, t: 'RST', c: '#cbd5e1' }, { x: 134, t: '3V3', c: '#eab308' },
      { x: 148, t: '5V', c: '#f97316' }, { x: 162, t: 'GND', c: '#94a3b8' },
      { x: 176, t: 'GND', c: '#94a3b8' }, { x: 190, t: 'VIN', c: '#f97316' },
      { x: 250, t: 'A0', c: '#e2e8f0' }, { x: 264, t: 'A1', c: '#e2e8f0' },
      { x: 278, t: 'A2', c: '#e2e8f0' }, { x: 292, t: 'A3', c: '#e2e8f0' },
      { x: 306, t: 'A4/SDA', c: '#eab308' }, { x: 320, t: 'A5/SCL', c: '#eab308' },
    ];

    return (
      <g>
        <defs>
          <pattern id={`unoGrain-${instance.instanceId}`} width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="0.6" fill="rgba(255,255,255,0.06)" />
            <circle cx="4.5" cy="4.5" r="0.5" fill="rgba(0,0,0,0.22)" />
          </pattern>
        </defs>

        {/* Matte gunmetal-slate PCB with thick dark ink outline */}
        <path
          d="M 16 10 L 332 10 L 342 20 L 342 178 L 332 188 L 16 188 L 10 182 L 10 16 Z"
          fill="#26313c"
          stroke="#0b0e14"
          strokeWidth="2.6"
        />
        <path
          d="M 16 10 L 332 10 L 342 20 L 342 178 L 332 188 L 16 188 L 10 182 L 10 16 Z"
          fill={`url(#unoGrain-${instance.instanceId})`}
        />

        {/* Subtle etched copper PCB traces */}
        <g stroke="#3d4c5c" strokeWidth="1.2" fill="none">
          <path d="M 124 22 L 124 98 L 160 98" />
          <path d="M 152 22 L 152 94 L 180 94" />
          <path d="M 250 176 L 250 144 L 240 144" />
          <path d="M 292 22 L 292 94 L 270 94" />
          <path d="M 148 176 L 148 150 L 90 150" />
        </g>

        {/* 4 Plated Mounting Holes with Tiny Slotted Brass Screws */}
        {[
          [22, 22],
          [328, 22],
          [22, 174],
          [328, 174],
        ].map(([mx, my], idx) => (
          <g key={idx}>
            <circle cx={mx} cy={my} r="6.5" fill="#475569" stroke="#0b0e14" strokeWidth="1.8" />
            <circle cx={mx} cy={my} r="4" fill="#d97706" stroke="#0b0e14" strokeWidth="1.2" />
            <line x1={mx - 2.6} y1={my - 2.6} x2={mx + 2.6} y2={my + 2.6} stroke="#0b0e14" strokeWidth="1.3" />
          </g>
        ))}

        {/* Reset Tactile Button (matte housing + orange plunger) */}
        <rect x="44" y="16" width="16" height="14" rx="2" fill="#334155" stroke="#0b0e14" strokeWidth="1.8" />
        <circle cx="52" cy="23" r="3.6" fill="#ff7a3d" stroke="#0b0e14" strokeWidth="1.2" />

        {/* Matte Metal USB-B Shell */}
        <rect x="0" y="38" width="44" height="44" rx="3" fill="#64748b" stroke="#0b0e14" strokeWidth="2.4" />
        <rect x="6" y="45" width="26" height="30" rx="2" fill="#475569" stroke="#0b0e14" strokeWidth="1.4" />
        <text x="19" y="62.5" textAnchor="middle" fill="#e2e8f0" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">USB</text>

        {/* Barrel Jack 7-12V DC */}
        <rect x="0" y="120" width="42" height="38" rx="3" fill="#181b20" stroke="#0b0e14" strokeWidth="2.4" />
        <circle cx="28" cy="139" r="5" fill="#0f172a" stroke="#475569" strokeWidth="1" />
        <text x="16" y="141" textAnchor="middle" fill="#eab308" fontSize="6" fontWeight="700" fontFamily="JetBrains Mono, monospace">DC</text>

        {/* 16MHz Crystal Can & Voltage Regulator */}
        <rect x="66" y="48" width="22" height="9" rx="3" fill="#94a3b8" stroke="#0b0e14" strokeWidth="1.6" />
        <rect x="48" y="96" width="18" height="18" rx="2" fill="#181b20" stroke="#0b0e14" strokeWidth="1.8" />

        {/* Matte Female Header Strips */}
        <rect x="60" y="1" width="142" height="14" rx="2" fill="#11151c" stroke="#0b0e14" strokeWidth="1.6" />
        <rect x="214" y="1" width="114" height="14" rx="2" fill="#11151c" stroke="#0b0e14" strokeWidth="1.6" />
        <rect x="85" y="181" width="113" height="14" rx="2" fill="#11151c" stroke="#0b0e14" strokeWidth="1.6" />
        <rect x="242" y="181" width="86" height="14" rx="2" fill="#11151c" stroke="#0b0e14" strokeWidth="1.6" />

        {/* Tiny Embedded Status Telemetry Screen */}
        <rect x="140" y="40" width="108" height="44" rx="4" fill="#11151c" stroke="#0b0e14" strokeWidth="2" />
        <text x="194" y="55" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700" letterSpacing="0.8" fontFamily="JetBrains Mono, monospace">
          UNO R3
        </text>
        <text x="194" y="68" textAnchor="middle" fill="#eab308" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
          A000066 • 5V/16M
        </text>
        <text x="194" y="78" textAnchor="middle" fill="#ff7a3d" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          {isRunning ? `D13 ${vD13.toFixed(1)}V` : 'READY'}
        </text>

        {/* ATmega328P-PU DIP-28 Chip */}
        <rect x="122" y="102" width="152" height="40" rx="3" fill="#181b20" stroke="#0b0e14" strokeWidth="2.2" />
        <path d="M 122 115 A 6 6 0 0 1 122 129" fill="#0b0e14" />
        <text x="198" y="125" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          ATMEGA328P-PU
        </text>

        {/* Right-Edge 2x3 ICSP Pin Block */}
        <rect x="334" y="68" width="16" height="82" rx="2" fill="#11151c" stroke="#0b0e14" strokeWidth="1.6" />
        <text x="329" y="111" textAnchor="end" fill="#94a3b8" fontSize="5.8" fontWeight="700" fontFamily="JetBrains Mono, monospace" transform="rotate(-90 329 111)">
          ICSP
        </text>

        {/* Onboard L (Orange) & ON (Yellow) Indicators */}
        <circle cx="114" cy="54" r="4" fill={d13Active ? '#ff7a3d' : '#3a2217'} stroke="#0b0e14" strokeWidth="1.2" />
        <text x="106" y="57" textAnchor="end" fill="#cbd5e1" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">L</text>

        <circle cx="272" cy="54" r="4" fill={isRunning ? '#eab308' : '#332b12'} stroke="#0b0e14" strokeWidth="1.2" />
        <text x="264" y="57" textAnchor="end" fill="#cbd5e1" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">ON</text>

        {/* Printed Silkscreen Labels */}
        {topPinLabels.map((p) => (
          <text
            key={p.t}
            x={p.x}
            y="26"
            textAnchor="middle"
            fill={p.t.startsWith('~') ? '#ff7a3d' : p.t === 'GND' ? '#94a3b8' : '#e2e8f0'}
            fontSize="5.2"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {p.t}
          </text>
        ))}

        {bottomPinLabels.map((p, idx) => (
          <text
            key={`${p.t}-${idx}`}
            x={p.x}
            y="175"
            textAnchor="middle"
            fill={p.c}
            fontSize="4.8"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {p.t}
          </text>
        ))}
      </g>
    );
  },
};

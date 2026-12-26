import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { ARDUINO_PIN_MAP, UnoPinElectricalState } from '@/engine/avrRunner';

/**
 * Datasheet Reference: Arduino Uno R4 WiFi (ABX00087) / Minima (ABX00080)
 * - 32-bit Renesas RA4M1 Cortex-M4 operating natively at 5V logic + 12x8 LED matrix & USB-C.
 * - Matches standard Uno R3 header geometry (37 pins: D0–D13, A0–A5 w/ DAC on A0, Power & ICSP).
 */
export interface ArduinoUnoR4Props extends Record<string, unknown> {
  d13High: boolean;
  matrixOn: boolean;
}

export const arduinoUnoR4Part: PartDefinition<ArduinoUnoR4Props> = {
  id: 'arduino-uno-r4',
  name: 'Arduino Uno R4 WiFi',
  category: 'brain',
  description: '32-bit Renesas RA4M1 (48 MHz, 5V logic) with ESP32-S3 Wi-Fi, 12×8 LED matrix, USB-C & 12-bit DAC on A0.',
  pinoutNote:
    'Datasheet Ref: Arduino Uno R4 (ABX00087/ABX00080). Full 37-pin Uno header footprint at 5V native logic (8 mA typ/pin on RA4M1). Simplified runtime maps core digital/PWM/ADC pins to the shared Arduino sketch engine; Wi-Fi & CAN are not emulated.',
  tags: ['arduino', 'uno r4', 'r4', 'ra4m1', 'wifi', 'dac', '5v', 'brain'],
  width: 350,
  height: 196,
  defaultProps: {
    d13High: true,
    matrixOn: true,
  },
  propertySchema: [
    { key: 'd13High', label: 'Pin D13 Idle Fallback (HIGH 5V)', type: 'boolean' },
    { key: 'matrixOn', label: '12×8 LED Matrix Heart Demo', type: 'boolean' },
  ],
  pins: [
    { id: 'SCL', name: 'I2C Clock (SCL / A5)', shortLabel: 'SCL', x: 68, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'SDA', name: 'I2C Data (SDA / A4)', shortLabel: 'SDA', x: 82, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'AREF', name: 'Analog Reference (AREF)', shortLabel: 'AREF', x: 96, y: 0, side: 'top', electricalType: 'analog', optional: true },
    { id: 'GND_TOP', name: 'Ground (Top Header beside D13)', shortLabel: 'GND', x: 110, y: 0, side: 'top', electricalType: 'ground', optional: true },
    { id: 'D13', name: 'Digital D13 (SCK / Built-in LED)', shortLabel: 'D13', x: 124, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D12', name: 'Digital D12 (CIPO / MISO)', shortLabel: 'D12', x: 138, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D11', name: 'Digital D11 (PWM~ / COPI)', shortLabel: '~D11', x: 152, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D10', name: 'Digital D10 (PWM~ / CS)', shortLabel: '~D10', x: 166, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D9', name: 'Digital D9 (PWM~)', shortLabel: '~D9', x: 180, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D8', name: 'Digital D8', shortLabel: 'D8', x: 194, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D7', name: 'Digital D7', shortLabel: 'D7', x: 222, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D6', name: 'Digital D6 (PWM~)', shortLabel: '~D6', x: 236, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D5', name: 'Digital D5 (PWM~)', shortLabel: '~D5', x: 250, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D4', name: 'Digital D4', shortLabel: 'D4', x: 264, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D3', name: 'Digital D3 (PWM~ / INT1)', shortLabel: '~D3', x: 278, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D2', name: 'Digital D2 (INT0)', shortLabel: 'D2', x: 292, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D1', name: 'Digital D1 (TX / UART TX)', shortLabel: 'TX1', x: 306, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D0', name: 'Digital D0 (RX / UART RX)', shortLabel: 'RX0', x: 320, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },

    { id: 'IOREF', name: 'IOREF (5V Reference)', shortLabel: 'IORF', x: 106, y: 196, side: 'bottom', electricalType: 'power', maxCurrentMa: 50, optional: true },
    { id: 'RESET', name: 'RESET (Active-LOW)', shortLabel: 'RST', x: 120, y: 196, side: 'bottom', electricalType: 'digital', optional: true },
    { id: '3V3', name: '3.3V Regulated Output', shortLabel: '3V3', x: 134, y: 196, side: 'bottom', electricalType: 'power', maxCurrentMa: 500, optional: true },
    { id: '5V', name: '5V Regulated Output', shortLabel: '5V', x: 148, y: 196, side: 'bottom', electricalType: 'power', maxCurrentMa: 1200, optional: true },
    { id: 'GND', name: 'Ground (GND 1)', shortLabel: 'GND', x: 162, y: 196, side: 'bottom', electricalType: 'ground' },
    { id: 'GND2', name: 'Ground (GND 2)', shortLabel: 'GND', x: 176, y: 196, side: 'bottom', electricalType: 'ground', optional: true },
    { id: 'VIN', name: 'VIN Input (6V–24V Buck)', shortLabel: 'VIN', x: 190, y: 196, side: 'bottom', electricalType: 'power', maxVoltage: 24, optional: true },

    { id: 'A0', name: 'Analog A0 / 12-bit DAC', shortLabel: 'A0/DAC', x: 250, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A1', name: 'Analog In A1', shortLabel: 'A1', x: 264, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A2', name: 'Analog In A2', shortLabel: 'A2', x: 278, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A3', name: 'Analog In A3', shortLabel: 'A3', x: 292, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A4', name: 'Analog A4 (SDA)', shortLabel: 'A4', x: 306, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A5', name: 'Analog A5 (SCL)', shortLabel: 'A5', x: 320, y: 196, side: 'bottom', electricalType: 'analog', optional: true },

    { id: 'ICSP_MISO', name: 'ICSP Pin 1: MISO (D12)', shortLabel: 'MISO', x: 350, y: 74, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ICSP_VCC', name: 'ICSP Pin 2: VCC (+5V)', shortLabel: '5V', x: 350, y: 88, side: 'right', electricalType: 'power', optional: true },
    { id: 'ICSP_SCK', name: 'ICSP Pin 3: SCK (D13)', shortLabel: 'SCK', x: 350, y: 102, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ICSP_MOSI', name: 'ICSP Pin 4: MOSI (D11)', shortLabel: 'MOSI', x: 350, y: 116, side: 'right', electricalType: 'pwm', optional: true },
    { id: 'ICSP_RST', name: 'ICSP Pin 5: RESET', shortLabel: 'RST', x: 350, y: 130, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ICSP_GND', name: 'ICSP Pin 6: GND', shortLabel: 'GND', x: 350, y: 144, side: 'right', electricalType: 'ground', optional: true },
  ],
  bomSpec: () => ({
    partName: 'Arduino Uno R4 WiFi (RA4M1 + ESP32-S3)',
    partNumber: 'ABX00087',
    valueLabel: '5V / 48MHz / 37 Pins',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 27.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime, isRunning }) => {
    const elements: MnaElement[] = [
      { kind: 'voltage_source', id: `r4_5v_${instance.instanceId}`, posNode: pinNetMap['5V'], negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 0.1, posPinId: '5V', negPinId: 'GND' },
      { kind: 'voltage_source', id: `r4_3v3_${instance.instanceId}`, posNode: pinNetMap['3V3'], negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 0.2, posPinId: '3V3' },
      { kind: 'voltage_source', id: `r4_ior_${instance.instanceId}`, posNode: pinNetMap.IOREF, negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 10, posPinId: 'IOREF' },
      { kind: 'resistor', id: `r4_g2_${instance.instanceId}`, nodeA: pinNetMap.GND2, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND2', pinBId: 'GND' },
      { kind: 'resistor', id: `r4_gt_${instance.instanceId}`, nodeA: pinNetMap.GND_TOP, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND_TOP', pinBId: 'GND' },
      { kind: 'resistor', id: `r4_sda_${instance.instanceId}`, nodeA: pinNetMap.SDA, nodeB: pinNetMap.A4, resistance: 0.01, pinAId: 'SDA', pinBId: 'A4' },
      { kind: 'resistor', id: `r4_scl_${instance.instanceId}`, nodeA: pinNetMap.SCL, nodeB: pinNetMap.A5, resistance: 0.01, pinAId: 'SCL', pinBId: 'A5' },
    ];
    const unoPins = runtime.internalState?.unoPins as Record<string, UnoPinElectricalState> | undefined;
    if (isRunning && unoPins) {
      for (const pinId of Object.keys(ARDUINO_PIN_MAP)) {
        const pState = unoPins[pinId];
        if (!pState) continue;
        if (pState.isOutput) {
          elements.push({ kind: 'voltage_source', id: `r4_out_${pinId}_${instance.instanceId}`, posNode: pinNetMap[pinId], negNode: pinNetMap.GND, voltage: pState.voltage, seriesResistance: 1, posPinId: pinId });
        } else if (pState.isPullup) {
          elements.push({ kind: 'voltage_source', id: `r4_pu_${pinId}_${instance.instanceId}`, posNode: pinNetMap[pinId], negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 30_000, posPinId: pinId });
        } else {
          elements.push({ kind: 'resistor', id: `r4_in_${pinId}_${instance.instanceId}`, nodeA: pinNetMap[pinId], nodeB: pinNetMap.GND, resistance: 1_000_000, pinAId: pinId });
        }
      }
      return elements;
    }

    elements.push({ kind: 'voltage_source', id: `r4_d13_${instance.instanceId}`, posNode: pinNetMap.D13, negNode: pinNetMap.GND, voltage: instance.props.d13High ? 5.0 : 0.0, seriesResistance: 1, posPinId: 'D13' });
    for (const aPin of ['A0', 'A1', 'A2']) {
      elements.push({ kind: 'resistor', id: `r4_${aPin}_${instance.instanceId}`, nodeA: pinNetMap[aPin], nodeB: pinNetMap.GND, resistance: 1_000_000, pinAId: aPin });
    }
    return elements;
  },
  getLiveReading: (runtime) => ({
    label: `UNO R4 5V • D13 ${formatVoltage(runtime.pinVoltages.D13 ?? 0)} • ${formatCurrent(Math.abs(runtime.pinCurrents.D13 ?? 0))}`,
    status: 'normal',
  }),
  checkerRules: [
    ({ instance, definition, runtime }) => {
      const diagnostics: Diagnostic[] = [];
      for (const pin of definition.pins) {
        if (pin.electricalType !== 'digital' && pin.electricalType !== 'pwm') continue;
        const ma = Math.abs(runtime.pinCurrents[pin.id] ?? 0) * 1000;
        if (ma > 24) {
          diagnostics.push({
            id: `r4_oc_${instance.instanceId}_${pin.id}`,
            severity: 'error',
            title: `Uno R4 Pin ${pin.id} Overcurrent!`,
            message: `Pin ${pin.id} is driving ${ma.toFixed(1)} mA (RA4M1 recommends 8 mA continuous, ~20 mA max).`,
            fixHint: 'Use a series resistor (220Ω–330Ω) or external driver.',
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
    const matrixLit = isRunning && Boolean(instance.props.matrixOn);
    return (
      <g>
        {/* Teal-Slate R4 PCB */}
        <path d="M 16 10 L 332 10 L 342 20 L 342 178 L 332 188 L 16 188 L 10 182 L 10 16 Z" fill="#0f4c5c" stroke="#0b0e14" strokeWidth={2.6} />
        {[ [22, 22], [328, 22], [22, 174], [328, 174] ].map(([mx, my], idx) => (
          <g key={idx}>
            <circle cx={mx} cy={my} r={6} fill="#475569" stroke="#0b0e14" strokeWidth={1.6} />
            <circle cx={mx} cy={my} r={3.5} fill="#d97706" stroke="#0b0e14" strokeWidth={1} />
          </g>
        ))}
        {/* USB-C Top-Left + Barrel Jack Bottom-Left */}
        <rect x={0} y={44} width={34} height={28} rx={3} fill="#94a3b8" stroke="#0b0e14" strokeWidth={2.2} />
        <text x={17} y={60} textAnchor="middle" fill="#0f172a" fontSize={5.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">USB-C</text>
        <rect x={0} y={120} width={42} height={38} rx={3} fill="#181b20" stroke="#0b0e14" strokeWidth={2.2} />
        <text x={18} y={142} textAnchor="middle" fill="#eab308" fontSize={6} fontWeight={800} fontFamily="JetBrains Mono, monospace">VIN</text>

        {/* Female Header Strips */}
        <rect x={60} y={1} width={142} height={14} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.5} />
        <rect x={214} y={1} width={114} height={14} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.5} />
        <rect x={85} y={181} width={113} height={14} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.5} />
        <rect x={242} y={181} width={86} height={14} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.5} />
        <rect x={334} y={68} width={16} height={82} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.5} />

        {/* ESP32-S3 MINI-1 Co-Processor Can */}
        <rect x={54} y={38} width={46} height={42} rx={3} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1.8} />
        <text x={77} y={61} textAnchor="middle" fill="#1e293b" fontSize={5.4} fontWeight={800} fontFamily="JetBrains Mono, monospace">ESP32-S3</text>

        {/* 12x8 Red LED Matrix Grid */}
        <rect x={144} y={40} width={96} height={60} rx={3} fill="#181b20" stroke="#0b0e14" strokeWidth={2} />
        {Array.from({ length: 6 }).map((_, r) =>
          Array.from({ length: 10 }).map((__, c) => {
            const litDot = matrixLit && ((r + c) % 3 === 0 || (r === 2 && c >= 3 && c <= 6));
            return (
              <rect
                key={`${r}-${c}`}
                x={152 + c * 8.2}
                y={47 + r * 8}
                width={5.2}
                height={5.2}
                rx={1}
                fill={litDot ? '#ef4444' : '#334155'}
              />
            );
          })
        )}

        {/* Renesas RA4M1 QFP-64 Chip */}
        <rect x={166} y={114} width={56} height={44} rx={3} fill="#181b20" stroke="#0b0e14" strokeWidth={2} />
        <text x={194} y={134} textAnchor="middle" fill="#f8fafc" fontSize={8} fontWeight={800} fontFamily="JetBrains Mono, monospace">UNO R4</text>
        <text x={194} y={145} textAnchor="middle" fill="#5eead4" fontSize={5.8} fontWeight={700} fontFamily="JetBrains Mono, monospace">RA4M1 5V</text>

        {/* Built-in L & ON LEDs */}
        <circle cx={116} cy={52} r={4} fill={d13Active ? '#ff7a3d' : '#3a2217'} stroke="#0b0e14" strokeWidth={1.2} />
        <circle cx={270} cy={52} r={4} fill={isRunning ? '#22c55e' : '#14532d'} stroke="#0b0e14" strokeWidth={1.2} />
      </g>
    );
  },
};

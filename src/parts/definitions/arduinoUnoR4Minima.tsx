import { Diagnostic, MnaElement, PartDefinition } from '../types';
import { formatCurrent, formatVoltage } from '@/engine/mnaSolver';
import { ARDUINO_PIN_MAP, UnoPinElectricalState } from '@/engine/avrRunner';

export interface ArduinoUnoR4MinimaProps extends Record<string, unknown> {
  d13High: boolean;
}

export const arduinoUnoR4MinimaPart: PartDefinition<ArduinoUnoR4MinimaProps> = {
  id: 'arduino-uno-r4-minima',
  name: 'Arduino Uno R4 Minima',
  category: 'brain',
  subcategory: 'Arduino & AVR',
  modelQuality: 'simplified',
  datasheetUrl: 'https://docs.arduino.cc/hardware/uno-r4-minima/',
  description: '32-bit Renesas RA4M1 (48 MHz, 5V native logic) with USB-C, 12-bit DAC on A0 & CAN without Wi-Fi.',
  pinoutNote: 'Datasheet Ref: ABX00080 (37 pins). 5V logic; simplified runtime maps GPIO/PWM/ADC to the shared sketch engine.',
  tags: ['arduino', 'uno r4', 'minima', 'ra4m1', 'dac', '5v', 'brain'],
  width: 350,
  height: 196,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'Pin D13 Idle Fallback (HIGH 5V)', type: 'boolean' }],
  pins: [
    { id: 'SCL', name: 'I2C Clock (SCL / A5)', shortLabel: 'SCL', x: 68, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'SDA', name: 'I2C Data (SDA / A4)', shortLabel: 'SDA', x: 82, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'AREF', name: 'Analog Reference (AREF)', shortLabel: 'AREF', x: 96, y: 0, side: 'top', electricalType: 'analog', optional: true },
    { id: 'GND_TOP', name: 'Ground (Top Header beside D13)', shortLabel: 'GND', x: 110, y: 0, side: 'top', electricalType: 'ground', optional: true },
    { id: 'D13', name: 'Digital D13 (SCK / Built-in LED)', shortLabel: 'D13', x: 124, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D12', name: 'Digital D12 (MISO)', shortLabel: 'D12', x: 138, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D11', name: 'Digital D11 (PWM~ / MOSI)', shortLabel: '~D11', x: 152, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D10', name: 'Digital D10 (PWM~ / CS)', shortLabel: '~D10', x: 166, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D9', name: 'Digital D9 (PWM~)', shortLabel: '~D9', x: 180, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D8', name: 'Digital D8', shortLabel: 'D8', x: 194, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D7', name: 'Digital D7', shortLabel: 'D7', x: 222, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D6', name: 'Digital D6 (PWM~)', shortLabel: '~D6', x: 236, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D5', name: 'Digital D5 (PWM~)', shortLabel: '~D5', x: 250, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D4', name: 'Digital D4', shortLabel: 'D4', x: 264, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D3', name: 'Digital D3 (PWM~)', shortLabel: '~D3', x: 278, y: 0, side: 'top', electricalType: 'pwm', maxCurrentMa: 20, optional: true },
    { id: 'D2', name: 'Digital D2', shortLabel: 'D2', x: 292, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D1', name: 'Digital D1 (TX)', shortLabel: 'TX1', x: 306, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'D0', name: 'Digital D0 (RX)', shortLabel: 'RX0', x: 320, y: 0, side: 'top', electricalType: 'digital', maxCurrentMa: 20, optional: true },
    { id: 'IOREF', name: 'IOREF (5V)', shortLabel: 'IORF', x: 106, y: 196, side: 'bottom', electricalType: 'power', maxCurrentMa: 50, optional: true },
    { id: 'RESET', name: 'RESET', shortLabel: 'RST', x: 120, y: 196, side: 'bottom', electricalType: 'digital', optional: true },
    { id: '3V3', name: '3.3V Out', shortLabel: '3V3', x: 134, y: 196, side: 'bottom', electricalType: 'power', maxCurrentMa: 500, optional: true },
    { id: '5V', name: '5V Out', shortLabel: '5V', x: 148, y: 196, side: 'bottom', electricalType: 'power', maxCurrentMa: 1200, optional: true },
    { id: 'GND', name: 'GND 1', shortLabel: 'GND', x: 162, y: 196, side: 'bottom', electricalType: 'ground' },
    { id: 'GND2', name: 'GND 2', shortLabel: 'GND', x: 176, y: 196, side: 'bottom', electricalType: 'ground', optional: true },
    { id: 'VIN', name: 'VIN (6V–24V)', shortLabel: 'VIN', x: 190, y: 196, side: 'bottom', electricalType: 'power', maxVoltage: 24, optional: true },
    { id: 'A0', name: 'A0 / 12-bit DAC', shortLabel: 'A0/DAC', x: 250, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A1', name: 'A1', shortLabel: 'A1', x: 264, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A2', name: 'A2', shortLabel: 'A2', x: 278, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A3', name: 'A3', shortLabel: 'A3', x: 292, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A4', name: 'A4 (SDA)', shortLabel: 'A4', x: 306, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'A5', name: 'A5 (SCL)', shortLabel: 'A5', x: 320, y: 196, side: 'bottom', electricalType: 'analog', optional: true },
    { id: 'ICSP_MISO', name: 'ICSP MISO', shortLabel: 'MISO', x: 350, y: 74, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ICSP_VCC', name: 'ICSP +5V', shortLabel: '5V', x: 350, y: 88, side: 'right', electricalType: 'power', optional: true },
    { id: 'ICSP_SCK', name: 'ICSP SCK', shortLabel: 'SCK', x: 350, y: 102, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ICSP_MOSI', name: 'ICSP MOSI', shortLabel: 'MOSI', x: 350, y: 116, side: 'right', electricalType: 'pwm', optional: true },
    { id: 'ICSP_RST', name: 'ICSP RST', shortLabel: 'RST', x: 350, y: 130, side: 'right', electricalType: 'digital', optional: true },
    { id: 'ICSP_GND', name: 'ICSP GND', shortLabel: 'GND', x: 350, y: 144, side: 'right', electricalType: 'ground', optional: true },
  ],
  bomSpec: () => ({
    partName: 'Arduino Uno R4 Minima (RA4M1)',
    partNumber: 'ABX00080',
    valueLabel: '5V / 48MHz / 37 Pins',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 20,
  }),
  getElectricalElements: ({ instance, pinNetMap, runtime, isRunning }) => {
    const elements: MnaElement[] = [
      { kind: 'voltage_source', id: `r4m_5v_${instance.instanceId}`, posNode: pinNetMap['5V'], negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 0.1, posPinId: '5V', negPinId: 'GND' },
      { kind: 'voltage_source', id: `r4m_3v3_${instance.instanceId}`, posNode: pinNetMap['3V3'], negNode: pinNetMap.GND, voltage: 3.3, seriesResistance: 0.25, posPinId: '3V3' },
      { kind: 'resistor', id: `r4m_g2_${instance.instanceId}`, nodeA: pinNetMap.GND2, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND2', pinBId: 'GND' },
      { kind: 'resistor', id: `r4m_gt_${instance.instanceId}`, nodeA: pinNetMap.GND_TOP, nodeB: pinNetMap.GND, resistance: 0.01, pinAId: 'GND_TOP', pinBId: 'GND' },
    ];
    const unoPins = runtime.internalState?.unoPins as Record<string, UnoPinElectricalState> | undefined;
    if (isRunning && unoPins) {
      for (const pinId of Object.keys(ARDUINO_PIN_MAP)) {
        const pState = unoPins[pinId];
        if (!pState) continue;
        if (pState.isOutput) {
          elements.push({ kind: 'voltage_source', id: `r4m_pin_${instance.instanceId}_${pinId}`, posNode: pinNetMap[pinId], negNode: pinNetMap.GND, voltage: pState.voltage, seriesResistance: 32, posPinId: pinId });
        }
      }
    } else if (isRunning && instance.props.d13High && pinNetMap.D13 && pinNetMap.GND) {
      elements.push({ kind: 'voltage_source', id: `r4m_d13_${instance.instanceId}`, posNode: pinNetMap.D13, negNode: pinNetMap.GND, voltage: 5.0, seriesResistance: 32, posPinId: 'D13' });
    }
    return elements;
  },
  getLiveReading: (runtime) => ({
    label: `5V • D13 ${formatVoltage(Math.abs(runtime.pinVoltages.D13 ?? 0))} (${formatCurrent(Math.abs(runtime.pinCurrents.D13 ?? 0))})`,
    status: Math.abs((runtime.pinCurrents.D13 ?? 0) * 1000) > 20 ? 'warning' : 'normal',
  }),
  checkerRules: [({ instance, connectedPins, runtime }) => {
    const out: Diagnostic[] = [];
    for (const pinId of Object.keys(ARDUINO_PIN_MAP)) {
      if (!connectedPins[pinId]) continue;
      const ma = Math.abs((runtime.pinCurrents[pinId] ?? 0) * 1000);
      if (ma > 20) {
        out.push({
          id: `r4m_oi_${instance.instanceId}_${pinId}`,
          severity: 'warning',
          title: `Uno R4 Minima ${pinId} High Current`,
          message: `Drawing ${formatCurrent(ma / 1000)} exceeds RA4M1 recommended 8–16 mA pin drive.`,
          fixHint: 'Increase your series resistor or use a transistor/MOSFET driver.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId }],
          wireIds: [],
        });
      }
    }
    return out;
  }],
  renderSvg: ({ isRunning, runtime }) => {
    const d13Lit = isRunning && (runtime.pinVoltages.D13 ?? 0) > 2.2;
    return (
      <g>
        <rect x={8} y={6} width={334} height={184} rx={12} fill="#0f2933" stroke="#090d16" strokeWidth={2.6} />
        <rect x={4} y={32} width={30} height={24} rx={3} fill="#94a3b8" stroke="#090d16" strokeWidth={1.8} />
        <rect x={4} y={134} width={28} height={24} rx={2.5} fill="#181b20" stroke="#090d16" strokeWidth={1.8} />
        <rect x={156} y={76} width={64} height={44} rx={4} fill="#111827" stroke="#020617" strokeWidth={2} />
        <text x={188} y={96} textAnchor="middle" fill="#e2e8f0" fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">RA4M1</text>
        <text x={188} y={108} textAnchor="middle" fill="#38bdf8" fontSize={6.2} fontWeight={700} fontFamily="JetBrains Mono, monospace">SWD + 12b DAC</text>
        <text x={188} y={54} textAnchor="middle" fill="#f8fafc" fontSize={12} fontWeight={800} fontFamily="JetBrains Mono, monospace">UNO R4 MINIMA</text>
        <circle cx={124} cy={38} r={3.5} fill={d13Lit ? '#fb923c' : '#475569'} stroke="#0b0e14" strokeWidth={1} />
        <circle cx={292} cy={46} r={3.5} fill={isRunning ? '#22c55e' : '#475569'} stroke="#0b0e14" strokeWidth={1} />
      </g>
    );
  },
};

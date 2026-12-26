import { PartDefinition } from '../types';
import {
  buildSimplifiedMcuElements,
  mcuLiveReading,
  runMcuLogicChecker,
} from '../helpers/stage8Helpers';

/**
 * Datasheet Reference: STMicroelectronics UM1724 STM32 Nucleo-64 (MB1136) Arduino Uno V3 Header
 * - CN5 (Top): D15(SCL), D14(SDA), AREF, GND, D13..D8 | CN9 (Top): D7..D0
 * - CN6 (Bottom Power): IOREF (3.3V), RESET, 3V3, 5V, GND, GND2, VIN | CN8 (Bottom): A0..A5
 */
export const stm32NucleoPart: PartDefinition<{ d13High: boolean }> = {
  id: 'stm32-nucleo',
  name: 'STM32 Nucleo-64',
  category: 'brain',
  description: 'ST Nucleo-64 (MB1136) with integrated ST-LINK programmer, white PCB, and 3.3V Arduino Uno V3 headers.',
  pinoutNote:
    'Datasheet Ref: ST UM1724 CN5/CN6/CN8/CN9 Arduino Uno V3 headers (31 pins). Native 3.3V logic (IOREF = 3.3V; Analog A0–A5 are NOT 5V tolerant). Simplified behavioral MCU model.',
  tags: ['stm32', 'nucleo', 'nucleo-64', 'stmicroelectronics', 'arm', '3.3v'],
  width: 290,
  height: 196,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'LD2 User LED (D13 / PA5) HIGH', type: 'boolean' }],
  pins: [
    // Top Digital & I2C Headers (CN5 + CN9)
    { id: 'D15_SCL', name: 'D15 / SCL (CN5.10)', shortLabel: 'SCL', x: 34, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, optional: true },
    { id: 'D14_SDA', name: 'D14 / SDA (CN5.9)', shortLabel: 'SDA', x: 48, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, optional: true },
    { id: 'AREF', name: 'AREF (CN5.8)', shortLabel: 'AREF', x: 62, y: 0, side: 'top', electricalType: 'analog', maxVoltage: 3.6, optional: true },
    { id: 'GND_TOP', name: 'GND (CN5.7)', shortLabel: 'GND', x: 76, y: 0, side: 'top', electricalType: 'ground', optional: true },
    { id: 'D13', name: 'D13 / PA5 / LD2 (CN5.6)', shortLabel: 'D13', x: 90, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, maxCurrentMa: 25, optional: true },
    { id: 'D12', name: 'D12 / PA6 (CN5.5)', shortLabel: 'D12', x: 104, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, optional: true },
    { id: 'D11', name: 'D11 / PA7 (CN5.4)', shortLabel: 'D11', x: 118, y: 0, side: 'top', electricalType: 'pwm', maxVoltage: 5.5, optional: true },
    { id: 'D10', name: 'D10 / PB6 (CN5.3)', shortLabel: 'D10', x: 132, y: 0, side: 'top', electricalType: 'pwm', maxVoltage: 5.5, optional: true },
    { id: 'D9', name: 'D9 / PC7 (CN5.2)', shortLabel: 'D9', x: 146, y: 0, side: 'top', electricalType: 'pwm', maxVoltage: 5.5, optional: true },
    { id: 'D8', name: 'D8 / PA9 (CN5.1)', shortLabel: 'D8', x: 160, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, optional: true },
    { id: 'D7', name: 'D7 / PA8 (CN9.8)', shortLabel: 'D7', x: 180, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, optional: true },
    { id: 'D6', name: 'D6 / PB10 (CN9.7)', shortLabel: 'D6', x: 194, y: 0, side: 'top', electricalType: 'pwm', maxVoltage: 5.5, optional: true },
    { id: 'D5', name: 'D5 / PB4 (CN9.6)', shortLabel: 'D5', x: 208, y: 0, side: 'top', electricalType: 'pwm', maxVoltage: 5.5, optional: true },
    { id: 'D4', name: 'D4 / PB5 (CN9.5)', shortLabel: 'D4', x: 222, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, optional: true },
    { id: 'D3', name: 'D3 / PB3 (CN9.4)', shortLabel: 'D3', x: 236, y: 0, side: 'top', electricalType: 'pwm', maxVoltage: 5.5, optional: true },
    { id: 'D2', name: 'D2 / PA10 (CN9.3)', shortLabel: 'D2', x: 250, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, optional: true },
    { id: 'D1', name: 'D1 / TX (CN9.2)', shortLabel: 'TX', x: 264, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, optional: true },
    { id: 'D0', name: 'D0 / RX (CN9.1)', shortLabel: 'RX', x: 278, y: 0, side: 'top', electricalType: 'digital', maxVoltage: 5.5, optional: true },

    // Bottom Power & Analog Headers (CN6 + CN8)
    { id: 'IOREF', name: 'IOREF (3.3V Reference)', shortLabel: 'IORF', x: 64, y: 196, side: 'bottom', electricalType: 'power', maxVoltage: 3.6, optional: true },
    { id: 'RESET', name: 'NRST Reset (CN6.3)', shortLabel: 'RST', x: 78, y: 196, side: 'bottom', electricalType: 'digital', maxVoltage: 3.6, optional: true },
    { id: '3V3', name: '+3.3V Regulated Out (CN6.4)', shortLabel: '3V3', x: 92, y: 196, side: 'bottom', electricalType: 'power', maxVoltage: 3.6, optional: true },
    { id: '5V', name: '+5V Rail (CN6.5)', shortLabel: '5V', x: 106, y: 196, side: 'bottom', electricalType: 'power', maxVoltage: 5.5, optional: true },
    { id: 'GND', name: 'Ground 1 (CN6.6)', shortLabel: 'GND', x: 120, y: 196, side: 'bottom', electricalType: 'ground' },
    { id: 'GND2', name: 'Ground 2 (CN6.7)', shortLabel: 'GND', x: 134, y: 196, side: 'bottom', electricalType: 'ground', optional: true },
    { id: 'VIN', name: 'VIN Input (7V–12V, CN6.8)', shortLabel: 'VIN', x: 148, y: 196, side: 'bottom', electricalType: 'power', maxVoltage: 12, optional: true },
    { id: 'A0', name: 'Analog A0 (PA0 / 3.3V Max)', shortLabel: 'A0', x: 196, y: 196, side: 'bottom', electricalType: 'analog', maxVoltage: 3.6, optional: true },
    { id: 'A1', name: 'Analog A1 (PA1 / 3.3V Max)', shortLabel: 'A1', x: 210, y: 196, side: 'bottom', electricalType: 'analog', maxVoltage: 3.6, optional: true },
    { id: 'A2', name: 'Analog A2 (PA4 / 3.3V Max)', shortLabel: 'A2', x: 224, y: 196, side: 'bottom', electricalType: 'analog', maxVoltage: 3.6, optional: true },
    { id: 'A3', name: 'Analog A3 (PB0 / 3.3V Max)', shortLabel: 'A3', x: 238, y: 196, side: 'bottom', electricalType: 'analog', maxVoltage: 3.6, optional: true },
    { id: 'A4', name: 'Analog A4 / PC1 (3.3V Max)', shortLabel: 'A4', x: 252, y: 196, side: 'bottom', electricalType: 'analog', maxVoltage: 3.6, optional: true },
    { id: 'A5', name: 'Analog A5 / PC0 (3.3V Max)', shortLabel: 'A5', x: 266, y: 196, side: 'bottom', electricalType: 'analog', maxVoltage: 3.6, optional: true },
  ],
  bomSpec: () => ({
    partName: 'STM32 Nucleo-64 (MB1136)',
    partNumber: 'NUCLEO-F401RE',
    valueLabel: 'STM32 Cortex-M4 • 3.3V',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 14,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND', 'GND2', 'GND_TOP'],
      activeGpioPin: 'D13',
      gpioActive: Boolean(instance.props.d13High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', '3V3'),
  checkerRules: [
    ({ instance, definition, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'STM32 Nucleo-64',
        instanceId: instance.instanceId,
        pins: definition.pins,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        maxPinCurrentMa: 25,
      }),
  ],
  renderSvg: ({ instance, isRunning }) => (
    <g>
      {/* Signature White Nucleo-64 PCB */}
      <rect x={8} y={8} width={274} height={180} rx={5} fill="#e2e8f0" stroke="#0b0e14" strokeWidth={2.4} />
      {/* Breakaway ST-LINK Top Section (Left) */}
      <rect x={14} y={14} width={72} height={168} rx={3} fill="#cbd5e1" stroke="#0b0e14" strokeWidth={1.6} />
      <line x1={86} y1={14} x2={86} y2={182} stroke="#475569" strokeWidth={1.5} strokeDasharray="3 3" />
      <rect x={2} y={76} width={22} height={44} rx={2} fill="#94a3b8" stroke="#0b0e14" strokeWidth={1.8} />
      <text x={50} y={40} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={900} fontFamily="JetBrains Mono, monospace">ST-LINK</text>
      {/* Blue User Button B1 & Black Reset B2 */}
      <rect x={36} y={120} width={16} height={16} rx={2} fill="#2563eb" stroke="#0b0e14" strokeWidth={1.4} />
      <rect x={60} y={120} width={16} height={16} rx={2} fill="#1e293b" stroke="#0b0e14" strokeWidth={1.4} />
      {/* Header Blocks */}
      <rect x={28} y={1} width={138} height={12} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.4} />
      <rect x={174} y={1} width={110} height={12} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.4} />
      <rect x={58} y={183} width={96} height={12} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.4} />
      <rect x={190} y={183} width={82} height={12} rx={2} fill="#11151c" stroke="#0b0e14" strokeWidth={1.4} />
      {/* Center STM32 LQFP-64 IC */}
      <rect x={156} y={66} width={64} height={64} rx={3} fill="#181b20" stroke="#0b0e14" strokeWidth={2.2} />
      <text x={188} y={96} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">STM32</text>
      <text x={188} y={108} textAnchor="middle" fill="#38bdf8" fontSize={6.2} fontWeight={700} fontFamily="JetBrains Mono, monospace">NUCLEO-64</text>
      {/* LD2 Green User LED */}
      <circle cx={124} cy={70} r={4.5} fill={isRunning && instance.props.d13High ? '#22c55e' : '#1e293b'} stroke="#0b0e14" strokeWidth={1.2} />
    </g>
  ),
};

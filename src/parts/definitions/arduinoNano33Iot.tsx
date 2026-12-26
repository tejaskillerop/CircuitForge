import { PartDefinition } from '../types';
import {
  buildDualRowPins,
  buildSimplifiedMcuElements,
  GrittyBoardBody,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';

const LEFT: SimplePinSpec[] = [
  { id: 'D13', name: 'D13 (SCK / Built-in LED)', type: 'digital' },
  { id: '3V3', name: '3.3V Regulated Out', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
  { id: 'AREF', name: 'Analog Reference (3.3V max)', type: 'analog' },
  { id: 'A0', name: 'A0 / DAC0 (10-bit)', type: 'analog' },
  { id: 'A1', name: 'A1 Analog In', type: 'analog' },
  { id: 'A2', name: 'A2 / PWM', type: 'analog' },
  { id: 'A3', name: 'A3 / PWM', type: 'analog' },
  { id: 'A4', name: 'A4 / SDA (I2C)', type: 'analog' },
  { id: 'A5', name: 'A5 / SCL (I2C)', type: 'analog' },
  { id: 'A6', name: 'A6 Analog In', type: 'analog' },
  { id: 'A7', name: 'A7 Analog In', type: 'analog' },
  { id: 'VUSB', name: 'VUSB (+5V Jumper Pad)', shortLabel: 'VUSB', type: 'power', maxV: 5.5 },
  { id: 'RST2', name: 'RESET (Pin 27)', shortLabel: 'RST', type: 'digital' },
  { id: 'GND2', name: 'GND (Bottom)', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'VIN', name: 'VIN (5V–21V In)', shortLabel: 'VIN', type: 'power', maxV: 21 },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'D12', name: 'D12 (CIPO / MISO)', type: 'digital' },
  { id: 'D11', name: 'D11 (COPI / MOSI)', type: 'digital' },
  { id: 'D10', name: 'D10 (PWM~)', shortLabel: '~D10', type: 'pwm' },
  { id: 'D9', name: 'D9 (PWM~)', shortLabel: '~D9', type: 'pwm' },
  { id: 'D8', name: 'D8 Digital', type: 'digital' },
  { id: 'D7', name: 'D7 Digital', type: 'digital' },
  { id: 'D6', name: 'D6 (PWM~)', shortLabel: '~D6', type: 'pwm' },
  { id: 'D5', name: 'D5 (PWM~)', shortLabel: '~D5', type: 'pwm' },
  { id: 'D4', name: 'D4 Digital', type: 'digital' },
  { id: 'D3', name: 'D3 (PWM~)', shortLabel: '~D3', type: 'pwm' },
  { id: 'D2', name: 'D2 (PWM~)', shortLabel: '~D2', type: 'pwm' },
  { id: 'GND1', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'RST1', name: 'RESET', shortLabel: 'RST', type: 'digital' },
  { id: 'RX0', name: 'D0 / RX1', type: 'digital' },
  { id: 'TX1', name: 'D1 / TX1', type: 'digital' },
];

const W = 136;
const H = 264;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 22, 16, 3.3, 10);

export const arduinoNano33IotPart: PartDefinition<{ d13High: boolean }> = {
  id: 'arduino-nano-33-iot',
  name: 'Arduino Nano 33 IoT',
  category: 'brain',
  subcategory: 'Arduino & AVR',
  modelQuality: 'simplified',
  datasheetUrl: 'https://docs.arduino.cc/hardware/nano-33-iot/',
  description: '30-pin SAMD21 Cortex-M0+ + NINA-W102 Wi-Fi/BLE & LSM6DS3 6-axis IMU. Strictly 3.3V I/O.',
  pinoutNote: 'Datasheet Ref: ABX00027 (30 pins, 3.3V ONLY — not 5V tolerant). Simplified MNA GPIO/power model.',
  tags: ['arduino', 'nano 33 iot', 'samd21', 'wifi', 'ble', 'imu', '3.3v'],
  width: W,
  height: H,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'D13 Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Arduino Nano 33 IoT (SAMD21 + NINA-W102)',
    partNumber: 'ABX00027',
    valueLabel: '3.3V Only • WiFi/BLE/IMU',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 22.9,
  }),
  getElectricalElements: ({ instance, pinNetMap, isRunning }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'VUSB',
      vcc33Pin: '3V3',
      gndPins: ['GND1', 'GND2'],
      activeGpioPin: 'D13',
      gpioActive: isRunning && Boolean(instance.props.d13High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', 'Nano 33 IoT'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'Nano 33 IoT',
      instanceId: instance.instanceId,
      pins: PINS,
      connectedPins,
      runtime,
      logicVoltage: 3.3,
      maxPinCurrentMa: 7,
    })],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={W}
      height={H}
      title="NANO 33 IoT"
      subtitle="SAMD21 • 3.3V"
      accent="#38bdf8"
      bodyFill="#0e3a4c"
      icLabel="NINA-W102"
      isRunning={isRunning}
    />
  ),
};

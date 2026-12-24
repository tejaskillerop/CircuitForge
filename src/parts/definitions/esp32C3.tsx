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
  { id: 'GPIO5', name: 'GPIO5 (SPI_MISO)', shortLabel: 'IO5', type: 'digital' },
  { id: 'GPIO6', name: 'GPIO6 (SPI_MOSI)', shortLabel: 'IO6', type: 'digital' },
  { id: 'GPIO7', name: 'GPIO7 (SPI_SS)', shortLabel: 'IO7', type: 'digital' },
  { id: 'GPIO8', name: 'GPIO8 (I2C_SDA / LED / Strap)', shortLabel: 'IO8', type: 'pwm' },
  { id: 'GPIO9', name: 'GPIO9 (BOOT Strapping / SCL)', shortLabel: 'IO9', type: 'digital' },
  { id: 'GPIO10', name: 'GPIO10', shortLabel: 'IO10', type: 'digital' },
  { id: 'GPIO20', name: 'GPIO20 (UART0_RX)', shortLabel: 'RX', type: 'digital' },
  { id: 'GPIO21', name: 'GPIO21 (UART0_TX)', shortLabel: 'TX', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: '5V', name: '5V VBUS Power', shortLabel: '5V', type: 'power', maxV: 5.5, maxMa: 800 },
  { id: 'GND', name: 'Ground', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '3V3', name: '3.3V Regulator Out', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 500 },
  { id: 'GPIO4', name: 'GPIO4 (ADC1_CH4 / SCK)', shortLabel: 'IO4', type: 'analog' },
  { id: 'GPIO3', name: 'GPIO3 (ADC1_CH3)', shortLabel: 'IO3', type: 'analog' },
  { id: 'GPIO2', name: 'GPIO2 (ADC1_CH2 / Strap)', shortLabel: 'IO2', type: 'analog' },
  { id: 'GPIO1', name: 'GPIO1 (ADC1_CH1)', shortLabel: 'IO1', type: 'analog' },
  { id: 'GPIO0', name: 'GPIO0 (ADC1_CH0)', shortLabel: 'IO0', type: 'analog' },
];

const WIDTH = 148;
const HEIGHT = 186;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 17, 3.6, 40);

export const esp32C3Part: PartDefinition = {
  id: 'esp32-c3',
  name: 'ESP32-C3 SuperMini',
  category: 'brain',
  description: 'Compact 16-pin RISC-V Wi-Fi/BLE 5.0 MCU board with 3.3V logic and 12-bit ADC.',
  pinoutNote:
    'ESP32-C3 SuperMini 16-pin header (8 left + 8 right). Strictly 3.3V logic; GPIO2/GPIO8/GPIO9 are boot strapping pins; ADC1 reads 0–2.5V natively (attenuated up to ~3.1V). Simplified behavioral model.',
  tags: ['esp32-c3', 'risc-v', 'supermini', 'wifi', 'ble', '3.3v'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { io8High: true },
  propertySchema: [{ key: 'io8High', label: 'GPIO8 LED HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ESP32-C3 SuperMini RISC-V Dev Board (16-Pin)',
    partNumber: 'ESP32-C3-SUPERMINI',
    valueLabel: '3.3V Logic / 5V USB-C',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 3.0,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND'],
      activeGpioPin: 'GPIO8',
      gpioActive: Boolean(instance.props.io8High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', '3V3'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'ESP32-C3',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        strappingPins: new Set(['GPIO2', 'GPIO8', 'GPIO9']),
        adcMaxVoltage: 3.1,
        maxPinCurrentMa: 40,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="ESP32-C3"
      subtitle="16P RISC-V • 3.3V"
      accent="#38bdf8"
      icLabel="C3FH4"
      isRunning={isRunning}
    />
  ),
};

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
  { id: 'D0', name: 'D0 / A0 (GPIO2)', type: 'analog' },
  { id: 'D1', name: 'D1 / A1 (GPIO3)', type: 'analog' },
  { id: 'D2', name: 'D2 / A2 (GPIO4)', type: 'analog' },
  { id: 'D3', name: 'D3 / A3 (GPIO5)', type: 'analog' },
  { id: 'D4', name: 'D4 / SDA (GPIO6)', type: 'digital' },
  { id: 'D5', name: 'D5 / SCL (GPIO7)', type: 'digital' },
  { id: 'D6', name: 'D6 / TX (GPIO21)', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: '5V', name: '5V VBUS', type: 'power', maxV: 5.5 },
  { id: 'GND', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '3V3', name: '3V3 Regulated Out', type: 'power', maxV: 3.6, optional: false },
  { id: 'D10', name: 'D10 / MOSI (GPIO10)', type: 'pwm' },
  { id: 'D9', name: 'D9 / MISO (GPIO9 Boot)', type: 'pwm' },
  { id: 'D8', name: 'D8 / SCK (GPIO8 Strap)', type: 'pwm' },
  { id: 'D7', name: 'D7 / RX (GPIO20)', type: 'digital' },
];

const W = 120;
const H = 144;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 24, 16, 3.3, 20);

export const seeedXiaoEsp32c3Part: PartDefinition<{ d10High: boolean }> = {
  id: 'seeed-xiao-esp32c3',
  name: 'Seeed XIAO ESP32C3',
  category: 'brain',
  subcategory: 'ESP & Wi-Fi',
  modelQuality: 'simplified',
  datasheetUrl: 'https://wiki.seeedstudio.com/XIAO_ESP32C3_Getting_Started/',
  description: 'Thumb-sized 14-pin RISC-V ESP32-C3 Wi-Fi/BLE board with USB-C and Li-Po charging.',
  pinoutNote: 'Datasheet Ref: Seeed XIAO ESP32C3 (14 pins, 3.3V logic). D8/D9 are boot strapping pins.',
  tags: ['seeed', 'xiao', 'esp32c3', 'wifi', 'ble', 'stamp', '3.3v'],
  width: W,
  height: H,
  defaultProps: { d10High: true },
  propertySchema: [{ key: 'd10High', label: 'D10 Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Seeed Studio XIAO ESP32C3',
    partNumber: '113991054',
    valueLabel: '3.3V / 14 Pins / WiFi+BLE',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 4.99,
  }),
  getElectricalElements: ({ instance, pinNetMap, isRunning }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND'],
      activeGpioPin: 'D10',
      gpioActive: isRunning && Boolean(instance.props.d10High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', 'XIAO C3'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'XIAO ESP32C3',
      instanceId: instance.instanceId,
      pins: PINS,
      connectedPins,
      runtime,
      logicVoltage: 3.3,
      strappingPins: new Set(['D8', 'D9']),
      maxPinCurrentMa: 20,
    })],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={W}
      height={H}
      title="XIAO C3"
      subtitle="RISC-V • 3.3V"
      accent="#22c55e"
      bodyFill="#181b20"
      icLabel="ESP32C3"
      isRunning={isRunning}
    />
  ),
};

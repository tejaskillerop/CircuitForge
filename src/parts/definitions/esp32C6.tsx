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
  { id: '3V3', name: '3V3 Regulated Out', type: 'power', maxV: 3.6, optional: false },
  { id: '3V3_2', name: '3V3 Output Pin 2', shortLabel: '3V3', type: 'power', maxV: 3.6 },
  { id: 'RST', name: 'EN / CHIP_PU Reset', type: 'digital' },
  { id: 'GPIO4', name: 'GPIO4 (ADC1_4 / Strapping)', type: 'analog' },
  { id: 'GPIO5', name: 'GPIO5 (ADC1_5 / Strapping)', type: 'analog' },
  { id: 'GPIO6', name: 'GPIO6 (ADC1_6 / I2C SDA)', type: 'analog' },
  { id: 'GPIO7', name: 'GPIO7 (ADC1_7 / I2C SCL)', type: 'analog' },
  { id: 'GPIO0', name: 'GPIO0 (ADC1_0 / XTAL/LP)', type: 'analog' },
  { id: 'GPIO1', name: 'GPIO1 (ADC1_1)', type: 'analog' },
  { id: 'GPIO8', name: 'GPIO8 (RGB LED / Strap)', type: 'digital' },
  { id: 'GPIO10', name: 'GPIO10 (PWM)', type: 'pwm' },
  { id: 'GPIO11', name: 'GPIO11 (PWM)', type: 'pwm' },
  { id: 'GPIO2', name: 'GPIO2 (ADC1_2)', type: 'analog' },
  { id: 'GPIO3', name: 'GPIO3 (ADC1_3)', type: 'analog' },
  { id: 'NC', name: 'NC (Not Connected)', type: 'passive' },
  { id: 'GND1', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'GND2', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GPIO17', name: 'GPIO17 (U0RXD)', type: 'digital' },
  { id: 'GPIO16', name: 'GPIO16 (U0TXD)', type: 'digital' },
  { id: 'GPIO18', name: 'GPIO18 (PWM)', type: 'pwm' },
  { id: 'GPIO19', name: 'GPIO19 (SPI CS)', type: 'digital' },
  { id: 'GPIO20', name: 'GPIO20 (SPI SCLK)', type: 'digital' },
  { id: 'GPIO21', name: 'GPIO21 (SPI MOSI)', type: 'digital' },
  { id: 'GPIO22', name: 'GPIO22 (SPI MISO)', type: 'digital' },
  { id: 'GPIO23', name: 'GPIO23 (Digital)', type: 'digital' },
  { id: 'GPIO15', name: 'GPIO15 (Strapping)', type: 'digital' },
  { id: 'GPIO9', name: 'GPIO9 (BOOT Strapping)', type: 'digital' },
  { id: 'NC2', name: 'NC', type: 'passive' },
  { id: 'GND3', name: 'GND', shortLabel: 'GND', type: 'ground', optional: true },
  { id: 'GPIO13', name: 'GPIO13 (USB D+)', type: 'digital' },
  { id: 'GPIO12', name: 'GPIO12 (USB D-)', type: 'digital' },
  { id: '5V', name: '5V USB Power', type: 'power', maxV: 5.5 },
];

const W = 152;
const H = 280;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 22, 16, 3.3, 20);
const STRAP = new Set(['GPIO4', 'GPIO5', 'GPIO8', 'GPIO9', 'GPIO15']);

export const esp32C6Part: PartDefinition<{ gpio10High: boolean }> = {
  id: 'esp32-c6',
  name: 'ESP32-C6 DevKitC-1',
  category: 'brain',
  subcategory: 'ESP & Wi-Fi',
  modelQuality: 'simplified',
  datasheetUrl: 'https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32c6/esp32-c6-devkitc-1/user_guide.html',
  description: '32-pin Espressif RISC-V Wi-Fi 6 + BLE 5.3 + Thread/Zigbee dev board (3.3V logic).',
  pinoutNote: 'Datasheet Ref: ESP32-C6-DevKitC-1 (32 pins, 3.3V only). Strapping pins: GPIO4, 5, 8, 9, 15. Simplified model.',
  tags: ['esp32-c6', 'wifi 6', 'zigbee', 'thread', 'risc-v', '3.3v'],
  width: W,
  height: H,
  defaultProps: { gpio10High: true },
  propertySchema: [{ key: 'gpio10High', label: 'GPIO10 Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ESP32-C6-DevKitC-1 (ESP32-C6-WROOM-1)',
    partNumber: 'ESP32-C6-DEVKITC-1',
    valueLabel: '3.3V / WiFi 6 + Zigbee',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 10,
  }),
  getElectricalElements: ({ instance, pinNetMap, isRunning }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND1', 'GND2', 'GND3'],
      activeGpioPin: 'GPIO10',
      gpioActive: isRunning && Boolean(instance.props.gpio10High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', 'ESP32-C6'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'ESP32-C6',
      instanceId: instance.instanceId,
      pins: PINS,
      connectedPins,
      runtime,
      logicVoltage: 3.3,
      strappingPins: STRAP,
      maxPinCurrentMa: 20,
    })],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={W}
      height={H}
      title="ESP32-C6"
      subtitle="WiFi6 • Zigbee"
      accent="#fb923c"
      bodyFill="#1c222d"
      icLabel="WROOM-C6"
      isRunning={isRunning}
    />
  ),
};

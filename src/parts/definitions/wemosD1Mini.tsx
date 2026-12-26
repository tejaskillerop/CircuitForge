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
  { id: 'RST', name: 'RST (Reset)', type: 'digital' },
  { id: 'A0', name: 'A0 Analog In (0–3.3V via divider)', type: 'analog', maxV: 3.3 },
  { id: 'D0', name: 'D0 (GPIO16 / Wake)', type: 'digital' },
  { id: 'D5', name: 'D5 (GPIO14 / SPI SCK)', type: 'pwm' },
  { id: 'D6', name: 'D6 (GPIO12 / SPI MISO)', type: 'pwm' },
  { id: 'D7', name: 'D7 (GPIO13 / SPI MOSI)', type: 'pwm' },
  { id: 'D8', name: 'D8 (GPIO15 / Pull-down CS)', type: 'digital' },
  { id: '3V3', name: '3V3 Regulated Out', type: 'power', maxV: 3.6, optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'TX', name: 'TX (GPIO1)', type: 'digital' },
  { id: 'RX', name: 'RX (GPIO3)', type: 'digital' },
  { id: 'D1', name: 'D1 (GPIO5 / I2C SCL)', type: 'pwm' },
  { id: 'D2', name: 'D2 (GPIO4 / I2C SDA)', type: 'pwm' },
  { id: 'D3', name: 'D3 (GPIO0 / 10k Pull-up)', type: 'digital' },
  { id: 'D4', name: 'D4 (GPIO2 / LED_BUILTIN)', type: 'pwm' },
  { id: 'GND', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '5V', name: '5V USB VBUS', type: 'power', maxV: 5.5 },
];

const W = 132;
const H = 160;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 24, 16, 3.3, 12);

export const wemosD1MiniPart: PartDefinition<{ d4High: boolean }> = {
  id: 'wemos-d1-mini',
  name: 'WeMos D1 Mini (ESP8266)',
  category: 'brain',
  subcategory: 'ESP & Wi-Fi',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.wemos.cc/en/latest/d1/d1_mini.html',
  description: 'Compact 16-pin ESP8266EX Wi-Fi board with 3.3V divider on A0 and popular shield footprint.',
  pinoutNote: 'Datasheet Ref: LOLIN D1 Mini (16 pins, 3.3V logic). D3 (GPIO0), D4 (GPIO2), D8 (GPIO15) are boot strapping pins.',
  tags: ['wemos', 'd1 mini', 'esp8266', 'lolin', 'wifi', '3.3v'],
  width: W,
  height: H,
  defaultProps: { d4High: true },
  propertySchema: [{ key: 'd4High', label: 'D4 (GPIO2) Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'WeMos / LOLIN D1 Mini ESP8266EX',
    partNumber: 'D1-MINI-V3',
    valueLabel: '3.3V / 80MHz / 16 Pins',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, isRunning }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND'],
      activeGpioPin: 'D4',
      gpioActive: isRunning && Boolean(instance.props.d4High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', 'D1 Mini'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'WeMos D1 Mini',
      instanceId: instance.instanceId,
      pins: PINS,
      connectedPins,
      runtime,
      logicVoltage: 3.3,
      strappingPins: new Set(['D3', 'D4', 'D8']),
      maxPinCurrentMa: 12,
    })],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={W}
      height={H}
      title="D1 MINI"
      subtitle="ESP8266 • 3.3V"
      accent="#38bdf8"
      bodyFill="#1e3a8a"
      icLabel="ESP-12F"
      isRunning={isRunning}
    />
  ),
};

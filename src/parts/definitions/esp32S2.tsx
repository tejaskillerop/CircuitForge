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
  { id: 'GND1', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '3V3', name: '3V3 Regulated Out', type: 'power', maxV: 3.6, optional: false },
  { id: '3V3_2', name: '3V3 Out 2', shortLabel: '3V3', type: 'power', maxV: 3.6 },
  { id: 'RST', name: 'CHIP_PU / Reset', type: 'digital' },
  { id: 'GPIO4', name: 'GPIO4 (ADC1_3)', type: 'analog' },
  { id: 'GPIO5', name: 'GPIO5 (ADC1_4)', type: 'analog' },
  { id: 'GPIO6', name: 'GPIO6 (ADC1_5)', type: 'analog' },
  { id: 'GPIO7', name: 'GPIO7 (ADC1_6)', type: 'analog' },
  { id: 'GPIO15', name: 'GPIO15 (ADC2_4)', type: 'analog' },
  { id: 'GPIO16', name: 'GPIO16 (ADC2_5)', type: 'analog' },
  { id: 'GPIO17', name: 'GPIO17 (DAC1)', type: 'analog' },
  { id: 'GPIO18', name: 'GPIO18 (DAC2)', type: 'analog' },
  { id: 'GPIO8', name: 'GPIO8 (I2C SDA)', type: 'digital' },
  { id: 'GPIO19', name: 'GPIO19 (USB D-)', type: 'digital' },
  { id: 'GPIO20', name: 'GPIO20 (USB D+)', type: 'digital' },
  { id: 'GPIO3', name: 'GPIO3 (ADC1_2)', type: 'analog' },
  { id: 'GPIO46', name: 'GPIO46 (Input-Only / Strapping)', type: 'digital' },
  { id: 'GPIO9', name: 'GPIO9 (I2C SCL)', type: 'digital' },
  { id: 'GPIO10', name: 'GPIO10 (SPI FSPICS0)', type: 'digital' },
  { id: 'GPIO11', name: 'GPIO11 (SPI MOSI)', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'GND2', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GPIO43', name: 'GPIO43 (U0TXD)', type: 'digital' },
  { id: 'GPIO44', name: 'GPIO44 (U0RXD)', type: 'digital' },
  { id: 'GPIO1', name: 'GPIO1 (ADC1_0)', type: 'analog' },
  { id: 'GPIO2', name: 'GPIO2 (ADC1_1)', type: 'analog' },
  { id: 'GPIO42', name: 'GPIO42 (MTMS JTAG)', type: 'digital' },
  { id: 'GPIO41', name: 'GPIO41 (MTDI JTAG)', type: 'digital' },
  { id: 'GPIO40', name: 'GPIO40 (MTDO JTAG)', type: 'digital' },
  { id: 'GPIO39', name: 'GPIO39 (MTCK JTAG)', type: 'digital' },
  { id: 'GPIO38', name: 'GPIO38 (Digital)', type: 'digital' },
  { id: 'GPIO37', name: 'GPIO37 (Digital)', type: 'digital' },
  { id: 'GPIO36', name: 'GPIO36 (Digital)', type: 'digital' },
  { id: 'GPIO35', name: 'GPIO35 (Digital)', type: 'digital' },
  { id: 'GPIO0', name: 'GPIO0 (BOOT Strapping)', type: 'digital' },
  { id: 'GPIO45', name: 'GPIO45 (VSPI Strapping)', type: 'digital' },
  { id: 'GPIO34', name: 'GPIO34 (SPI MISO)', type: 'digital' },
  { id: 'GPIO33', name: 'GPIO33 (PWM)', type: 'pwm' },
  { id: 'GPIO21', name: 'GPIO21 (PWM)', type: 'pwm' },
  { id: 'GPIO14', name: 'GPIO14 (PWM)', type: 'pwm' },
  { id: '5V', name: '5V USB VBUS', type: 'power', maxV: 5.5 },
];

const W = 154;
const H = 342;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 22, 16, 3.3, 20);

export const esp32S2Part: PartDefinition<{ gpio1High: boolean }> = {
  id: 'esp32-s2',
  name: 'ESP32-S2 Saola-1',
  category: 'brain',
  subcategory: 'ESP & Wi-Fi',
  modelQuality: 'simplified',
  datasheetUrl: 'https://docs.espressif.com/projects/esp-idf/en/latest/esp32s2/hw-reference/esp32s2/user-guide-saola-1-v1.2.html',
  description: '40-pin ESP32-S2 single-core Xtensa LX7 Wi-Fi board with native USB OTG & dual DACs.',
  pinoutNote: 'Datasheet Ref: ESP32-S2-Saola-1 (40 pins, 3.3V only). GPIO46 is input-only; GPIO0/45/46 are strapping pins. Simplified model.',
  tags: ['esp32-s2', 'saola', 'wifi', 'dac', 'usb otg', '3.3v'],
  width: W,
  height: H,
  defaultProps: { gpio1High: true },
  propertySchema: [{ key: 'gpio1High', label: 'GPIO1 Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ESP32-S2-Saola-1 Development Board',
    partNumber: 'ESP32-S2-SAOLA-1',
    valueLabel: '3.3V / WiFi / Native USB',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 8.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, isRunning }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND1', 'GND2'],
      activeGpioPin: 'GPIO1',
      gpioActive: isRunning && Boolean(instance.props.gpio1High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', 'ESP32-S2'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'ESP32-S2',
      instanceId: instance.instanceId,
      pins: PINS,
      connectedPins,
      runtime,
      logicVoltage: 3.3,
      inputOnlyPins: new Set(['GPIO46']),
      strappingPins: new Set(['GPIO0', 'GPIO45', 'GPIO46']),
      maxPinCurrentMa: 20,
    })],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={W}
      height={H}
      title="ESP32-S2"
      subtitle="USB OTG • DAC"
      accent="#fb923c"
      bodyFill="#1e293b"
      icLabel="S2-WROOM"
      isRunning={isRunning}
    />
  ),
};

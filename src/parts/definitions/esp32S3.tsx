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
  { id: '3V3', name: '3.3V Power Out', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 600 },
  { id: '3V3_2', name: '3.3V Power Out 2', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 600 },
  { id: 'RST', name: 'RST (EN / CHIP_PU)', shortLabel: 'RST', type: 'digital' },
  { id: 'GPIO4', name: 'GPIO4 (ADC1_CH3)', shortLabel: 'IO4', type: 'analog' },
  { id: 'GPIO5', name: 'GPIO5 (ADC1_CH4)', shortLabel: 'IO5', type: 'analog' },
  { id: 'GPIO6', name: 'GPIO6 (ADC1_CH5)', shortLabel: 'IO6', type: 'analog' },
  { id: 'GPIO7', name: 'GPIO7 (ADC1_CH6)', shortLabel: 'IO7', type: 'analog' },
  { id: 'GPIO15', name: 'GPIO15 (ADC2_CH4)', shortLabel: 'IO15', type: 'digital' },
  { id: 'GPIO16', name: 'GPIO16 (ADC2_CH5)', shortLabel: 'IO16', type: 'digital' },
  { id: 'GPIO17', name: 'GPIO17 (ADC2_CH6)', shortLabel: 'IO17', type: 'digital' },
  { id: 'GPIO18', name: 'GPIO18 (ADC2_CH7)', shortLabel: 'IO18', type: 'digital' },
  { id: 'GPIO8', name: 'GPIO8 (I2C_SDA)', shortLabel: 'IO8', type: 'digital' },
  { id: 'GPIO3', name: 'GPIO3 (Strapping JTAG)', shortLabel: 'IO3', type: 'analog' },
  { id: 'GPIO46', name: 'GPIO46 (Strapping Input-Only)', shortLabel: 'IO46', type: 'digital' },
  { id: 'GPIO9', name: 'GPIO9 (I2C_SCL)', shortLabel: 'IO9', type: 'digital' },
  { id: 'GPIO10', name: 'GPIO10 (SPI_CS)', shortLabel: 'IO10', type: 'digital' },
  { id: 'GPIO11', name: 'GPIO11 (SPI_MOSI)', shortLabel: 'IO11', type: 'pwm' },
  { id: 'GPIO12', name: 'GPIO12 (SPI_CLK)', shortLabel: 'IO12', type: 'pwm' },
  { id: 'GPIO13', name: 'GPIO13 (SPI_MISO)', shortLabel: 'IO13', type: 'pwm' },
  { id: 'GPIO14', name: 'GPIO14 (ADC2_CH3)', shortLabel: 'IO14', type: 'digital' },
  { id: '5V', name: '5V USB Supply', shortLabel: '5V', type: 'power', maxV: 5.5, maxMa: 1000 },
  { id: 'GND1', name: 'Ground Left', shortLabel: 'GND', type: 'ground', optional: false },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'GND2', name: 'Ground Right Top', shortLabel: 'GND', type: 'ground' },
  { id: 'GPIO43', name: 'GPIO43 (UART0_TX)', shortLabel: 'TX0', type: 'digital' },
  { id: 'GPIO44', name: 'GPIO44 (UART0_RX)', shortLabel: 'RX0', type: 'digital' },
  { id: 'GPIO1', name: 'GPIO1 (ADC1_CH0)', shortLabel: 'IO1', type: 'analog' },
  { id: 'GPIO2', name: 'GPIO2 (ADC1_CH1)', shortLabel: 'IO2', type: 'analog' },
  { id: 'GPIO42', name: 'GPIO42 (MTMS)', shortLabel: 'IO42', type: 'digital' },
  { id: 'GPIO41', name: 'GPIO41 (MTDI)', shortLabel: 'IO41', type: 'digital' },
  { id: 'GPIO40', name: 'GPIO40 (MTDO)', shortLabel: 'IO40', type: 'digital' },
  { id: 'GPIO39', name: 'GPIO39 (MTCK)', shortLabel: 'IO39', type: 'digital' },
  { id: 'GPIO38', name: 'GPIO38 (RGB LED)', shortLabel: 'IO38', type: 'pwm' },
  { id: 'GPIO37', name: 'GPIO37 (PSRAM OCT)', shortLabel: 'IO37', type: 'digital' },
  { id: 'GPIO36', name: 'GPIO36 (PSRAM OCT)', shortLabel: 'IO36', type: 'digital' },
  { id: 'GPIO35', name: 'GPIO35 (PSRAM OCT)', shortLabel: 'IO35', type: 'digital' },
  { id: 'GPIO0', name: 'GPIO0 (BOOT Strapping)', shortLabel: 'IO0', type: 'digital' },
  { id: 'GPIO45', name: 'GPIO45 (Strapping VSPI)', shortLabel: 'IO45', type: 'digital' },
  { id: 'GPIO48', name: 'GPIO48 (Onboard RGB)', shortLabel: 'IO48', type: 'pwm' },
  { id: 'GPIO47', name: 'GPIO47', shortLabel: 'IO47', type: 'digital' },
  { id: 'GPIO21', name: 'GPIO21', shortLabel: 'IO21', type: 'digital' },
  { id: 'GPIO20', name: 'GPIO20 (USB_D+)', shortLabel: 'D+', type: 'digital' },
  { id: 'GPIO19', name: 'GPIO19 (USB_D-)', shortLabel: 'D-', type: 'digital' },
  { id: 'GND3', name: 'Ground Right 1', shortLabel: 'GND', type: 'ground' },
  { id: 'GND4', name: 'Ground Right 2', shortLabel: 'GND', type: 'ground' },
];

const WIDTH = 176;
const HEIGHT = 400;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 3.6, 40);

export const esp32S3Part: PartDefinition = {
  id: 'esp32-s3',
  name: 'ESP32-S3 DevKitC-1',
  category: 'brain',
  description: '44-pin dual-core ESP32-S3 with native USB OTG, AI vector instructions, and 3.3V logic.',
  pinoutNote:
    'Espressif ESP32-S3-DevKitC-1 44-pin header (22 left + 22 right). Strictly 3.3V I/O; GPIO0/GPIO3/GPIO45/GPIO46 are strapping pins; GPIO46 is input-only. Simplified behavioral model.',
  tags: ['esp32-s3', 'esp32', 'usb-otg', 'wifi', 'ble', '3.3v'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { io48High: true },
  propertySchema: [{ key: 'io48High', label: 'GPIO48 Output HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ESP32-S3-DevKitC-1 (44-Pin N8R2/N16R8)',
    partNumber: 'ESP32-S3-DEVKITC-1',
    valueLabel: '3.3V Logic / 5V USB-C',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 8.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND1', 'GND2', 'GND3', 'GND4'],
      activeGpioPin: 'GPIO48',
      gpioActive: Boolean(instance.props.io48High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', '3V3'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'ESP32-S3',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        inputOnlyPins: new Set(['GPIO46']),
        strappingPins: new Set(['GPIO0', 'GPIO3', 'GPIO45', 'GPIO46']),
        adcMaxVoltage: 3.1,
        maxPinCurrentMa: 40,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="ESP32-S3"
      subtitle="44P • 3.3V USB"
      accent="#fb923c"
      icLabel="S3-WROOM"
      isRunning={isRunning}
    />
  ),
};

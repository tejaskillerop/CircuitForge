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
  { id: 'D0', name: 'D0 / A0 (GP26)', type: 'analog' },
  { id: 'D1', name: 'D1 / A1 (GP27)', type: 'analog' },
  { id: 'D2', name: 'D2 / A2 (GP28)', type: 'analog' },
  { id: 'D3', name: 'D3 / A3 (GP29)', type: 'analog' },
  { id: 'D4', name: 'D4 / SDA (GP6)', type: 'digital' },
  { id: 'D5', name: 'D5 / SCL (GP7)', type: 'digital' },
  { id: 'D6', name: 'D6 / TX (GP0)', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: '5V', name: '5V VBUS', type: 'power', maxV: 5.5 },
  { id: 'GND', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '3V3', name: '3V3 Regulated Out', type: 'power', maxV: 3.6, optional: false },
  { id: 'D10', name: 'D10 / MOSI (GP3)', type: 'pwm' },
  { id: 'D9', name: 'D9 / MISO (GP4)', type: 'pwm' },
  { id: 'D8', name: 'D8 / SCK (GP2)', type: 'pwm' },
  { id: 'D7', name: 'D7 / RX (GP1)', type: 'digital' },
];

const W = 120;
const H = 144;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 24, 16, 3.3, 12);

export const seeedXiaoRp2040Part: PartDefinition<{ d10High: boolean }> = {
  id: 'seeed-xiao-rp2040',
  name: 'Seeed XIAO RP2040',
  category: 'brain',
  subcategory: 'RP2040, ARM & STM32',
  modelQuality: 'simplified',
  datasheetUrl: 'https://wiki.seeedstudio.com/XIAO-RP2040/',
  description: 'Thumb-sized 14-pin dual-core RP2040 board with USB-C, 4x ADC, and onboard NeoPixel.',
  pinoutNote: 'Datasheet Ref: Seeed XIAO RP2040 (14 pins, 3.3V strictly — not 5V tolerant). Simplified MNA model.',
  tags: ['seeed', 'xiao', 'rp2040', 'arm', 'usb-c', '3.3v'],
  width: W,
  height: H,
  defaultProps: { d10High: true },
  propertySchema: [{ key: 'd10High', label: 'D10 (GP3) Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Seeed Studio XIAO RP2040',
    partNumber: '102010428',
    valueLabel: '3.3V / 133MHz / 14 Pins',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 5.4,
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
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', 'XIAO RP2040'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'XIAO RP2040',
      instanceId: instance.instanceId,
      pins: PINS,
      connectedPins,
      runtime,
      logicVoltage: 3.3,
    })],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={W}
      height={H}
      title="XIAO RP2040"
      subtitle="Dual M0+ • 3.3V"
      accent="#fb923c"
      bodyFill="#111827"
      icLabel="RP2040"
      isRunning={isRunning}
    />
  ),
};

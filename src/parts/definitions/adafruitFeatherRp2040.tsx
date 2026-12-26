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
  { id: 'RST', name: 'RESET', type: 'digital' },
  { id: '3V', name: '3.3V Regulated Out', shortLabel: '3V', type: 'power', maxV: 3.6, optional: false },
  { id: 'AREF', name: 'AREF', type: 'analog' },
  { id: 'GND', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'A0', name: 'A0 (GP26)', type: 'analog' },
  { id: 'A1', name: 'A1 (GP27)', type: 'analog' },
  { id: 'A2', name: 'A2 (GP28)', type: 'analog' },
  { id: 'A3', name: 'A3 (GP29)', type: 'analog' },
  { id: 'D24', name: 'D24 (GP24)', type: 'digital' },
  { id: 'D25', name: 'D25 (GP25)', type: 'digital' },
  { id: 'SCK', name: 'SCK (GP18)', type: 'digital' },
  { id: 'MOSI', name: 'MOSI (GP19)', type: 'digital' },
  { id: 'MISO', name: 'MISO (GP20)', type: 'digital' },
  { id: 'RX', name: 'RX (GP1)', type: 'digital' },
  { id: 'TX', name: 'TX (GP0)', type: 'digital' },
  { id: 'D4', name: 'D4 (GP6)', type: 'pwm' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'BAT', name: 'VBAT (3.7V LiPo)', type: 'power', maxV: 4.3 },
  { id: 'EN', name: '3.3V Enable', type: 'digital' },
  { id: 'USB', name: 'VBUS (5V USB)', type: 'power', maxV: 5.5 },
  { id: 'D13', name: 'D13 (LED GP13)', type: 'pwm' },
  { id: 'D12', name: 'D12 (GP12)', type: 'pwm' },
  { id: 'D11', name: 'D11 (GP11)', type: 'pwm' },
  { id: 'D10', name: 'D10 (GP10)', type: 'pwm' },
  { id: 'D9', name: 'D9 (GP9)', type: 'pwm' },
  { id: 'D6', name: 'D6 (GP8)', type: 'pwm' },
  { id: 'D5', name: 'D5 (GP7)', type: 'pwm' },
  { id: 'SCL', name: 'SCL (GP3 I2C1)', type: 'digital' },
  { id: 'SDA', name: 'SDA (GP2 I2C1)', type: 'digital' },
];

const W = 148;
const H = 280;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 22, 16, 3.3, 12);

export const adafruitFeatherRp2040Part: PartDefinition<{ d13High: boolean }> = {
  id: 'adafruit-feather-rp2040',
  name: 'Adafruit Feather RP2040',
  category: 'brain',
  subcategory: 'RP2040, ARM & STM32',
  modelQuality: 'simplified',
  datasheetUrl: 'https://learn.adafruit.com/adafruit-feather-rp2040-pico/pinouts',
  description: '28-pin Adafruit Feather RP2040 board with USB-C, LiPo charger, and STEMMA QT I2C.',
  pinoutNote: 'Datasheet Ref: Adafruit Feather RP2040 (28 pins, 3.3V strictly — not 5V tolerant). Simplified MNA model.',
  tags: ['adafruit', 'feather', 'rp2040', 'lipo', 'stemma qt', '3.3v'],
  width: W,
  height: H,
  defaultProps: { d13High: true },
  propertySchema: [{ key: 'd13High', label: 'D13 LED Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Adafruit Feather RP2040',
    partNumber: 'ADA-4884',
    valueLabel: '3.3V / 28 Pins / USB-C',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 11.95,
  }),
  getElectricalElements: ({ instance, pinNetMap, isRunning }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'USB',
      vcc33Pin: '3V',
      gndPins: ['GND'],
      activeGpioPin: 'D13',
      gpioActive: isRunning && Boolean(instance.props.d13High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V', 'Feather RP2040'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'Feather RP2040',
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
      title="FEATHER"
      subtitle="RP2040 • LiPo"
      accent="#f472b6"
      bodyFill="#18181b"
      icLabel="RP2040"
      isRunning={isRunning}
    />
  ),
};

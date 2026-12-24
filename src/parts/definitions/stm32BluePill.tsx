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
  { id: 'VBAT', name: 'VBAT (RTC Battery)', shortLabel: 'VBAT', type: 'power', maxV: 3.6 },
  { id: 'PC13', name: 'PC13 (Onboard LED / TAMPER)', shortLabel: 'PC13', type: 'digital' },
  { id: 'PC14', name: 'PC14 (OSC32_IN)', shortLabel: 'PC14', type: 'digital' },
  { id: 'PC15', name: 'PC15 (OSC32_OUT)', shortLabel: 'PC15', type: 'digital' },
  { id: 'PA0', name: 'PA0 (ADC0 / WKUP)', shortLabel: 'PA0', type: 'analog' },
  { id: 'PA1', name: 'PA1 (ADC1)', shortLabel: 'PA1', type: 'analog' },
  { id: 'PA2', name: 'PA2 (ADC2 / TX2)', shortLabel: 'PA2', type: 'analog' },
  { id: 'PA3', name: 'PA3 (ADC3 / RX2)', shortLabel: 'PA3', type: 'analog' },
  { id: 'PA4', name: 'PA4 (ADC4 / SPI1_NSS)', shortLabel: 'PA4', type: 'analog' },
  { id: 'PA5', name: 'PA5 (ADC5 / SPI1_SCK)', shortLabel: 'PA5', type: 'analog' },
  { id: 'PA6', name: 'PA6 (ADC6 / SPI1_MISO)', shortLabel: 'PA6', type: 'analog' },
  { id: 'PA7', name: 'PA7 (ADC7 / SPI1_MOSI)', shortLabel: 'PA7', type: 'analog' },
  { id: 'PB0', name: 'PB0 (ADC8 / TIM3_CH3)', shortLabel: 'PB0', type: 'pwm' },
  { id: 'PB1', name: 'PB1 (ADC9 / TIM3_CH4)', shortLabel: 'PB1', type: 'pwm' },
  { id: 'PB10', name: 'PB10 (I2C2_SCL / 5V-Tol)', shortLabel: 'PB10', type: 'digital' },
  { id: 'PB11', name: 'PB11 (I2C2_SDA / 5V-Tol)', shortLabel: 'PB11', type: 'digital' },
  { id: 'NRST', name: 'NRST (Reset Active LOW)', shortLabel: 'RST', type: 'digital' },
  { id: '3V3_L', name: '3.3V Rail Left', shortLabel: '3V3', type: 'power', maxV: 3.6 },
  { id: 'GND_L1', name: 'GND Left 1', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GND_L2', name: 'GND Left 2', shortLabel: 'GND', type: 'ground' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'PB12', name: 'PB12 (SPI2_NSS / 5V-Tol)', shortLabel: 'PB12', type: 'digital' },
  { id: 'PB13', name: 'PB13 (SPI2_SCK / 5V-Tol)', shortLabel: 'PB13', type: 'digital' },
  { id: 'PB14', name: 'PB14 (SPI2_MISO / 5V-Tol)', shortLabel: 'PB14', type: 'digital' },
  { id: 'PB15', name: 'PB15 (SPI2_MOSI / 5V-Tol)', shortLabel: 'PB15', type: 'digital' },
  { id: 'PA8', name: 'PA8 (TIM1_CH1 / 5V-Tol)', shortLabel: 'PA8', type: 'pwm' },
  { id: 'PA9', name: 'PA9 (TX1 / 5V-Tol)', shortLabel: 'PA9', type: 'digital' },
  { id: 'PA10', name: 'PA10 (RX1 / 5V-Tol)', shortLabel: 'PA10', type: 'digital' },
  { id: 'PA11', name: 'PA11 (USB_DM / 5V-Tol)', shortLabel: 'PA11', type: 'digital' },
  { id: 'PA12', name: 'PA12 (USB_DP / 5V-Tol)', shortLabel: 'PA12', type: 'digital' },
  { id: 'PA15', name: 'PA15 (5V-Tol)', shortLabel: 'PA15', type: 'digital' },
  { id: 'PB3', name: 'PB3 (5V-Tol)', shortLabel: 'PB3', type: 'digital' },
  { id: 'PB4', name: 'PB4 (5V-Tol)', shortLabel: 'PB4', type: 'digital' },
  { id: 'PB5', name: 'PB5', shortLabel: 'PB5', type: 'digital' },
  { id: 'PB6', name: 'PB6 (I2C1_SCL / 5V-Tol)', shortLabel: 'PB6', type: 'pwm' },
  { id: 'PB7', name: 'PB7 (I2C1_SDA / 5V-Tol)', shortLabel: 'PB7', type: 'pwm' },
  { id: 'PB8', name: 'PB8 (TIM4_CH3 / 5V-Tol)', shortLabel: 'PB8', type: 'pwm' },
  { id: 'PB9', name: 'PB9 (TIM4_CH4 / 5V-Tol)', shortLabel: 'PB9', type: 'pwm' },
  { id: '5V', name: '5V USB Supply', shortLabel: '5V', type: 'power', maxV: 5.5 },
  { id: 'GND_R', name: 'GND Right', shortLabel: 'GND', type: 'ground' },
  { id: '3V3_R', name: '3.3V Rail Right', shortLabel: '3V3', type: 'power', maxV: 3.6 },
];

const FIVE_VOLT_TOLERANT = new Set([
  'PB10', 'PB11', 'PB12', 'PB13', 'PB14', 'PB15',
  'PA8', 'PA9', 'PA10', 'PA11', 'PA12', 'PA15',
  'PB3', 'PB4', 'PB6', 'PB7', 'PB8', 'PB9',
]);

const WIDTH = 166;
const HEIGHT = 368;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 16, 3.6, 25);

export const stm32BluePillPart: PartDefinition = {
  id: 'stm32-blue-pill',
  name: 'STM32 Blue Pill',
  category: 'brain',
  description: 'STM32F103C8T6 ARM Cortex-M3 40-pin board (3.3V logic with marked 5V-tolerant FT GPIOs).',
  pinoutNote:
    'STM32F103C8T6 Blue Pill 40-pin header (20 left + 20 right). Base logic is 3.3V (ADC pins PA0–PB1 are NOT 5V tolerant); FT pins (PB6–PB15, PA8–PA15, PB3/4) accept 5V digital inputs. Simplified behavioral model.',
  tags: ['stm32', 'blue pill', 'stm32f103', 'cortex-m3', '3.3v', '40-pin'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { pc13High: true },
  propertySchema: [{ key: 'pc13High', label: 'PC13 LED HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'STM32F103C8T6 Blue Pill Dev Board (40-Pin)',
    partNumber: 'STM32F103C8T6-BP',
    valueLabel: '3.3V Cortex-M3 72MHz',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 3.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3_L',
      gndPins: ['GND_L1', 'GND_L2', 'GND_R'],
      activeGpioPin: 'PC13',
      gpioActive: Boolean(instance.props.pc13High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3_L', '3V3'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'STM32 Blue Pill',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        fiveVoltTolerantPins: FIVE_VOLT_TOLERANT,
        adcMaxVoltage: 3.3,
        maxPinCurrentMa: 25,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="Blue Pill"
      subtitle="STM32F103 • 3.3V"
      accent="#60a5fa"
      bodyFill="#172542"
      icLabel="STM32F1"
      isRunning={isRunning}
    />
  ),
};

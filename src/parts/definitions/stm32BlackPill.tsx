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
  { id: 'VB', name: 'VBAT (RTC Battery)', type: 'power', maxV: 3.6 },
  { id: 'C13', name: 'PC13 (User LED / Tamper)', type: 'digital' },
  { id: 'C14', name: 'PC14 (OSC32_IN)', type: 'digital' },
  { id: 'C15', name: 'PC15 (OSC32_OUT)', type: 'digital' },
  { id: 'R', name: 'NRST Reset', type: 'digital' },
  { id: 'A0', name: 'PA0 (ADC0 / WKUP)', type: 'analog' },
  { id: 'A1', name: 'PA1 (ADC1 / TIM2)', type: 'analog' },
  { id: 'A2', name: 'PA2 (ADC2 / USART2 TX)', type: 'analog' },
  { id: 'A3', name: 'PA3 (ADC3 / USART2 RX)', type: 'analog' },
  { id: 'A4', name: 'PA4 (ADC4 / SPI1 NSS)', type: 'analog' },
  { id: 'A5', name: 'PA5 (ADC5 / SPI1 SCK)', type: 'analog' },
  { id: 'A6', name: 'PA6 (ADC6 / SPI1 MISO)', type: 'analog' },
  { id: 'A7', name: 'PA7 (ADC7 / SPI1 MOSI)', type: 'analog' },
  { id: 'B0', name: 'PB0 (ADC8 / TIM3)', type: 'analog' },
  { id: 'B1', name: 'PB1 (ADC9 / TIM3)', type: 'analog' },
  { id: 'B2', name: 'PB2 (BOOT1)', type: 'digital' },
  { id: 'B10', name: 'PB10 (I2C2 SCL)', type: 'digital' },
  { id: '3V3', name: '3V3 Out', type: 'power', maxV: 3.6, optional: false },
  { id: 'GND1', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: '5V', name: '5V USB VBUS', type: 'power', maxV: 5.5 },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'B12', name: 'PB12 (SPI2 NSS)', type: 'digital' },
  { id: 'B13', name: 'PB13 (SPI2 SCK)', type: 'digital' },
  { id: 'B14', name: 'PB14 (SPI2 MISO)', type: 'digital' },
  { id: 'B15', name: 'PB15 (SPI2 MOSI)', type: 'digital' },
  { id: 'A8', name: 'PA8 (TIM1 CH1)', type: 'pwm' },
  { id: 'A9', name: 'PA9 (USART1 TX)', type: 'digital' },
  { id: 'A10', name: 'PA10 (USART1 RX)', type: 'digital' },
  { id: 'A11', name: 'PA11 (USB D-)', type: 'digital' },
  { id: 'A12', name: 'PA12 (USB D+)', type: 'digital' },
  { id: 'A15', name: 'PA15 (TIM2)', type: 'pwm' },
  { id: 'B3', name: 'PB3 (SPI1 SCK)', type: 'digital' },
  { id: 'B4', name: 'PB4 (SPI1 MISO)', type: 'digital' },
  { id: 'B5', name: 'PB5 (SPI1 MOSI)', type: 'digital' },
  { id: 'B6', name: 'PB6 (I2C1 SCL)', type: 'digital' },
  { id: 'B7', name: 'PB7 (I2C1 SDA)', type: 'digital' },
  { id: 'B8', name: 'PB8 (TIM4 CH3)', type: 'pwm' },
  { id: 'B9', name: 'PB9 (TIM4 CH4)', type: 'pwm' },
  { id: '5V2', name: '5V USB', shortLabel: '5V', type: 'power', maxV: 5.5 },
  { id: 'GND2', name: 'GND', shortLabel: 'GND', type: 'ground', optional: true },
  { id: '3V3_2', name: '3V3 Out', shortLabel: '3V3', type: 'power', maxV: 3.6 },
];

const W = 148;
const H = 342;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 22, 16, 3.3, 20);
const FT_PINS = new Set(['B10', 'B12', 'B13', 'B14', 'B15', 'A8', 'A9', 'A10', 'A15', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9']);

export const stm32BlackPillPart: PartDefinition<{ c13High: boolean }> = {
  id: 'stm32-black-pill',
  name: 'STM32F411 Black Pill',
  category: 'brain',
  subcategory: 'RP2040, ARM & STM32',
  modelQuality: 'simplified',
  datasheetUrl: 'https://stm32-base.org/boards/STM32F411CEU6-WeAct-Black-Pill-V2.0.html',
  description: '40-pin WeAct STM32F411CEU6 ARM Cortex-M4 (100 MHz, 512KB Flash, USB-C, FPU).',
  pinoutNote: 'Datasheet Ref: WeAct Black Pill V2/V3 (40 pins, 3.3V core). Many digital pins are 5V tolerant except ADC/OSC pins.',
  tags: ['stm32', 'black pill', 'stm32f411', 'arm', 'cortex-m4', 'usb-c'],
  width: W,
  height: H,
  defaultProps: { c13High: true },
  propertySchema: [{ key: 'c13High', label: 'PC13 Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'WeAct STM32F411CEU6 Black Pill',
    partNumber: 'STM32F411CEU6',
    valueLabel: '3.3V / 100MHz / 40 Pins',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 5.5,
  }),
  getElectricalElements: ({ instance, pinNetMap, isRunning }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: '5V',
      vcc33Pin: '3V3',
      gndPins: ['GND1', 'GND2'],
      activeGpioPin: 'C13',
      gpioActive: isRunning && Boolean(instance.props.c13High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3', 'Black Pill'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'STM32 Black Pill',
      instanceId: instance.instanceId,
      pins: PINS,
      connectedPins,
      runtime,
      logicVoltage: 3.3,
      fiveVoltTolerantPins: FT_PINS,
      maxPinCurrentMa: 20,
    })],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={W}
      height={H}
      title="BLACK PILL"
      subtitle="STM32F411 100MHz"
      accent="#f59e0b"
      bodyFill="#0f172a"
      icLabel="STM32F4"
      isRunning={isRunning}
    />
  ),
};

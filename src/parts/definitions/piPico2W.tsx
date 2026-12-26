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
  { id: 'GP0', name: 'GP0 (UART0 TX)', type: 'digital' },
  { id: 'GP1', name: 'GP1 (UART0 RX)', type: 'digital' },
  { id: 'GND1', name: 'GND', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GP2', name: 'GP2 (I2C1 SDA)', type: 'digital' },
  { id: 'GP3', name: 'GP3 (I2C1 SCL)', type: 'digital' },
  { id: 'GP4', name: 'GP4 (PWM)', type: 'pwm' },
  { id: 'GP5', name: 'GP5 (PWM)', type: 'pwm' },
  { id: 'GND2', name: 'GND', shortLabel: 'GND', type: 'ground', optional: true },
  { id: 'GP6', name: 'GP6 (PWM)', type: 'pwm' },
  { id: 'GP7', name: 'GP7 (PWM)', type: 'pwm' },
  { id: 'GP8', name: 'GP8 (UART1 TX)', type: 'digital' },
  { id: 'GP9', name: 'GP9 (UART1 RX)', type: 'digital' },
  { id: 'GND3', name: 'GND', shortLabel: 'GND', type: 'ground', optional: true },
  { id: 'GP10', name: 'GP10 (SPI1 SCK)', type: 'digital' },
  { id: 'GP11', name: 'GP11 (SPI1 TX)', type: 'digital' },
  { id: 'GP12', name: 'GP12 (SPI1 RX)', type: 'digital' },
  { id: 'GP13', name: 'GP13 (PWM)', type: 'pwm' },
  { id: 'GND4', name: 'GND', shortLabel: 'GND', type: 'ground', optional: true },
  { id: 'GP14', name: 'GP14 (PWM)', type: 'pwm' },
  { id: 'GP15', name: 'GP15 (PWM)', type: 'pwm' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'GP16', name: 'GP16 (SPI0 RX)', type: 'digital' },
  { id: 'GP17', name: 'GP17 (SPI0 CSn)', type: 'digital' },
  { id: 'GND5', name: 'GND', shortLabel: 'GND', type: 'ground', optional: true },
  { id: 'GP18', name: 'GP18 (SPI0 SCK)', type: 'digital' },
  { id: 'GP19', name: 'GP19 (SPI0 TX)', type: 'digital' },
  { id: 'GP20', name: 'GP20 (PWM)', type: 'pwm' },
  { id: 'GP21', name: 'GP21 (PWM)', type: 'pwm' },
  { id: 'GND6', name: 'GND', shortLabel: 'GND', type: 'ground', optional: true },
  { id: 'GP22', name: 'GP22 (PWM)', type: 'pwm' },
  { id: 'RUN', name: 'RUN (Reset)', type: 'digital' },
  { id: 'GP26', name: 'GP26 (ADC0)', type: 'analog' },
  { id: 'GP27', name: 'GP27 (ADC1)', type: 'analog' },
  { id: 'AGND', name: 'AGND (ADC Ref GND)', type: 'ground', optional: true },
  { id: 'GP28', name: 'GP28 (ADC2)', type: 'analog' },
  { id: 'ADC_VREF', name: 'ADC_VREF', shortLabel: 'VREF', type: 'power', maxV: 3.6 },
  { id: '3V3_OUT', name: '3V3 Out', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
  { id: '3V3_EN', name: '3V3_EN', shortLabel: 'EN', type: 'digital' },
  { id: 'GND7', name: 'GND', shortLabel: 'GND', type: 'ground', optional: true },
  { id: 'VSYS', name: 'VSYS (1.8–5.5V)', type: 'power', maxV: 5.5 },
  { id: 'VBUS', name: 'VBUS (+5V)', type: 'power', maxV: 5.5 },
];

const W = 148;
const H = 338;
const PINS = buildDualRowPins(LEFT, RIGHT, W, 22, 16, 3.3, 12);

export const piPico2WPart: PartDefinition<{ gp15High: boolean }> = {
  id: 'pi-pico-2w',
  name: 'Raspberry Pi Pico 2 W',
  category: 'brain',
  subcategory: 'RP2040, ARM & STM32',
  modelQuality: 'simplified',
  datasheetUrl: 'https://datasheets.raspberrypi.com/picow/pico-2-w-datasheet.pdf',
  description: 'RP2350A dual Cortex-M33/Hazard3 + CYW43439 Wi-Fi 4 & BLE 5.2 on 40-pin 3.3V header.',
  pinoutNote: 'Datasheet Ref: Pico 2 W (40 pins, 3.3V only). GP23–25 & GP29 reserved internally for wireless.',
  tags: ['raspberry pi', 'pico 2 w', 'rp2350', 'wifi', 'ble', '3.3v'],
  width: W,
  height: H,
  defaultProps: { gp15High: true },
  propertySchema: [{ key: 'gp15High', label: 'GP15 Drive HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Raspberry Pi Pico 2 W (RP2350 + CYW43439)',
    partNumber: 'SC1633',
    valueLabel: '3.3V / 150MHz / WiFi+BLE',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 7.0,
  }),
  getElectricalElements: ({ instance, pinNetMap, isRunning }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'VBUS',
      vcc33Pin: '3V3_OUT',
      gndPins: ['GND1', 'GND2', 'GND3', 'GND4', 'GND5', 'GND6', 'GND7'],
      activeGpioPin: 'GP15',
      gpioActive: isRunning && Boolean(instance.props.gp15High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3_OUT', 'Pico 2 W'),
  checkerRules: [({ instance, connectedPins, runtime }) =>
    runMcuLogicChecker({
      boardName: 'Pi Pico 2 W',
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
      title="PICO 2 W"
      subtitle="RP2350 + WiFi"
      accent="#22c55e"
      bodyFill="#14532d"
      icLabel="CYW43439"
      isRunning={isRunning}
    />
  ),
};

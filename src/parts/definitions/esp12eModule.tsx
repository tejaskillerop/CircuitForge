import { PartDefinition } from '../types';
import {
  buildSimplifiedMcuElements,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyBoardBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'rst', name: 'RST Reset (Active LOW, Pin 1)', shortLabel: 'RST', type: 'digital', maxV: 3.6 },
    { id: 'adc', name: 'ADC / TOUT (0–1.0V MAX!, Pin 2)', shortLabel: 'ADC', type: 'analog', maxV: 1.0 },
    { id: 'en', name: 'EN / CH_PD Enable (Pull HIGH, Pin 3)', shortLabel: 'EN', type: 'digital', maxV: 3.6 },
    { id: 'io16', name: 'GPIO16 / XPD_DCDC Wake (Pin 4)', shortLabel: '16', type: 'digital', maxV: 3.6 },
    { id: 'io14', name: 'GPIO14 / HSPI_CLK (Pin 5)', shortLabel: '14', type: 'digital', maxV: 3.6 },
    { id: 'io12', name: 'GPIO12 / HSPI_MISO (Pin 6)', shortLabel: '12', type: 'digital', maxV: 3.6 },
    { id: 'io13', name: 'GPIO13 / HSPI_MOSI (Pin 7)', shortLabel: '13', type: 'digital', maxV: 3.6 },
    { id: 'vcc', name: 'VCC 3.3V (3.0V–3.6V, Pin 8)', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'gnd', name: 'GND Ground (Pin 9)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'io15', name: 'GPIO15 Strap LOW to Boot (Pin 10)', shortLabel: '15', type: 'digital', maxV: 3.6 },
    { id: 'io2', name: 'GPIO2 Strap HIGH + LED (Pin 11)', shortLabel: '2', type: 'digital', maxV: 3.6 },
    { id: 'io0', name: 'GPIO0 Flash Strap (Pin 12)', shortLabel: '0', type: 'digital', maxV: 3.6 },
    { id: 'io4', name: 'GPIO4 SDA I2C (Pin 13)', shortLabel: '4', type: 'digital', maxV: 3.6 },
    { id: 'io5', name: 'GPIO5 SCL I2C (Pin 14)', shortLabel: '5', type: 'digital', maxV: 3.6 },
    { id: 'rxd0', name: 'RXD0 / GPIO3 UART In (Pin 15)', shortLabel: 'RX', type: 'digital', maxV: 3.6 },
    { id: 'txd0', name: 'TXD0 / GPIO1 UART Out (Pin 16)', shortLabel: 'TX', type: 'output', maxV: 3.6 },
  ] as SimplePinSpec[],
  134,
  24,
  18,
  3.6
);

export const esp12eModulePart: PartDefinition<{ gpio2Volts: number }> = {
  id: 'esp12e-module',
  name: 'ESP-12E / ESP-12F Bare Wi-Fi Module',
  category: 'brain',
  subcategory: 'Wireless MCUs',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.espressif.com/sites/default/files/documentation/0a-esp8266ex_datasheet_en.pdf',
  description: 'Bare Ai-Thinker ESP8266EX 16-pin castellated Wi-Fi module (3.3V only, 0–1.0V ADC, strapping pins!).',
  pinoutNote: 'Datasheet Ref: Ai-Thinker ESP-12F 16-pin (RST..VCC left 1–8; GND..TXD0 right 9–16).',
  tags: ['esp-12e', 'esp-12f', 'esp8266', 'wifi', 'module', '3.3v'],
  width: 134,
  height: 176,
  defaultProps: { gpio2Volts: 3.3 },
  propertySchema: [{ key: 'gpio2Volts', label: 'Simulated GPIO2 Output (V)', type: 'number', min: 0, max: 3.3, step: 3.3 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Ai-Thinker ESP-12F ESP8266EX Module', partNumber: 'ESP-12F', valueLabel: '3.3V Wi-Fi 802.11n', category: 'Wireless', approxCostUsd: 2.1 }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc33Pin: 'vcc',
      gndPins: ['gnd'],
      activeGpioPin: 'io2',
      gpioActive: Number(instance.props.gpio2Volts ?? 3.3) > 1.5,
      logicVoltage: 3.3,
    }),
  checkerRules: [
    ({ instance, pinNetMap, connectedPins, runtime }) => [
      ...checkSupplyBounds({ name: 'ESP-12E', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 3.6 }),
      ...runMcuLogicChecker({
        boardName: 'ESP-12E',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        adcMaxVoltage: 1.0,
        strappingPins: new Set(['io15', 'io2', 'io0']),
      }),
    ],
  ],
  getLiveReading: (runtime) => mcuLiveReading(runtime, 'vcc', 'ESP-12F'),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={134} height={176} title="ESP-12F" subtitle="ESP8266EX" bodyFill="#1f2937" accent="#f59e0b" icLabel="ESP-12F" isRunning={isRunning} />
  ),
};

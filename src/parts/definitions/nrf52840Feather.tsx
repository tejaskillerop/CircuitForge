import { PartDefinition } from '../types';
import {
  buildDualRowPins,
  buildSimplifiedMcuElements,
  mcuLiveReading,
  runMcuLogicChecker,
  SimplePinSpec,
} from '../helpers/stage8Helpers';
import { GrittyBoardBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'rst', name: 'RESET Active LOW', shortLabel: 'RST', type: 'digital', maxV: 3.6 },
    { id: 'v3_3', name: '3V3 3.3V Regulator Output', shortLabel: '3V3', type: 'power', maxV: 3.6, optional: false },
    { id: 'aref', name: 'AREF Analog Ref (P0.31)', shortLabel: 'ARF', type: 'analog', maxV: 3.6 },
    { id: 'gnd', name: 'GND Common Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'a0', name: 'A0 / P0.04 Analog 0', shortLabel: 'A0', type: 'analog', maxV: 3.6 },
    { id: 'a1', name: 'A1 / P0.05 Analog 1', shortLabel: 'A1', type: 'analog', maxV: 3.6 },
    { id: 'a2', name: 'A2 / P0.30 Analog 2', shortLabel: 'A2', type: 'analog', maxV: 3.6 },
    { id: 'a3', name: 'A3 / P0.28 Analog 3', shortLabel: 'A3', type: 'analog', maxV: 3.6 },
    { id: 'a4', name: 'A4 / P0.02 Analog 4', shortLabel: 'A4', type: 'analog', maxV: 3.6 },
    { id: 'a5', name: 'A5 / P0.03 Analog 5', shortLabel: 'A5', type: 'analog', maxV: 3.6 },
    { id: 'sck', name: 'SCK SPI Clock (P0.14)', shortLabel: 'SCK', type: 'digital', maxV: 3.6 },
    { id: 'mosi', name: 'MOSI SPI Out (P0.13)', shortLabel: 'MO', type: 'digital', maxV: 3.6 },
    { id: 'miso', name: 'MISO SPI In (P0.15)', shortLabel: 'MI', type: 'digital', maxV: 3.6 },
    { id: 'rx', name: 'RXD Serial In (P0.24)', shortLabel: 'RX', type: 'digital', maxV: 3.6 },
    { id: 'tx', name: 'TXD Serial Out (P0.25)', shortLabel: 'TX', type: 'digital', maxV: 3.6 },
    { id: 'd2', name: 'D2 / P0.10 (NFC2 Shared)', shortLabel: 'D2', type: 'digital', maxV: 3.6 },
  ] as SimplePinSpec[],
  [
    { id: 'vbat', name: 'VBAT LiPo Supply (3.7V)', shortLabel: 'BAT', type: 'power', maxV: 4.5 },
    { id: 'en', name: 'EN Regulator Enable', shortLabel: 'EN', type: 'digital', maxV: 5.5 },
    { id: 'vbus', name: 'VBUS USB +5V Power', shortLabel: 'USB', type: 'power', maxV: 5.5 },
    { id: 'd13', name: 'D13 Red LED (P1.15)', shortLabel: 'D13', type: 'digital', maxV: 3.6 },
    { id: 'd12', name: 'D12 GPIO (P1.08)', shortLabel: 'D12', type: 'digital', maxV: 3.6 },
    { id: 'd11', name: 'D11 GPIO (P0.06)', shortLabel: 'D11', type: 'digital', maxV: 3.6 },
    { id: 'd10', name: 'D10 GPIO (P0.27)', shortLabel: 'D10', type: 'digital', maxV: 3.6 },
    { id: 'd9', name: 'D9 GPIO (P0.26)', shortLabel: 'D9', type: 'digital', maxV: 3.6 },
    { id: 'd6', name: 'D6 GPIO (P0.07)', shortLabel: 'D6', type: 'digital', maxV: 3.6 },
    { id: 'd5', name: 'D5 GPIO (P1.09)', shortLabel: 'D5', type: 'digital', maxV: 3.6 },
    { id: 'scl', name: 'SCL I2C Clock (P0.11)', shortLabel: 'SCL', type: 'digital', maxV: 3.6 },
    { id: 'sda', name: 'SDA I2C Data (P0.12)', shortLabel: 'SDA', type: 'digital', maxV: 3.6 },
  ] as SimplePinSpec[],
  174,
  20,
  16,
  3.6
);

export const nrf52840FeatherPart: PartDefinition<{ activePinVoltage: number }> = {
  id: 'nrf52840-feather',
  name: 'Feather nRF52840 Express (BLE 5.0)',
  category: 'brain',
  subcategory: 'Wireless MCUs',
  modelQuality: 'simplified',
  datasheetUrl: 'https://learn.adafruit.com/introducing-the-adafruit-nrf52840-feather/pinouts',
  description: 'Nordic nRF52840 Cortex-M4F Feather board with BLE 5.0, USB, LiPo charger & 3.3V logic (simplified).',
  pinoutNote: 'Datasheet Ref: Adafruit Feather 28-pin (16 left RST..D2, 12 right VBAT..SDA). 3.3V strictly!',
  tags: ['nrf52840', 'feather', 'ble', 'bluetooth', 'adafruit', 'nordic', '3.3v'],
  width: 174,
  height: 292,
  defaultProps: { activePinVoltage: 3.3 },
  propertySchema: [{ key: 'activePinVoltage', label: 'Simulated D13 Output (V)', type: 'number', min: 0, max: 3.3, step: 3.3 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Adafruit Feather nRF52840 Express', partNumber: 'ADA-4062', valueLabel: 'BLE 5.0 • 3.3V Cortex-M4', category: 'Microcontrollers', approxCostUsd: 24.95 }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'vbus',
      vcc33Pin: 'v3_3',
      gndPins: ['gnd'],
      activeGpioPin: 'd13',
      gpioActive: Number(instance.props.activePinVoltage ?? 3.3) > 1.5,
      logicVoltage: 3.3,
    }),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Feather nRF52840',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
      }),
  ],
  getLiveReading: (runtime) => mcuLiveReading(runtime, 'v3_3', 'nRF52840'),
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody width={174} height={292} title="nRF52840" subtitle="FEATHER BLE" bodyFill="#111827" accent="#3b82f6" hasUsb icLabel="nRF52840" isRunning={isRunning} />
  ),
};

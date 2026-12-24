import { PartDefinition } from '../types';
import {
  buildSimplifiedMcuElements,
  GrittyBoardBody,
  mcuLiveReading,
  runMcuLogicChecker,
} from '../helpers/stage8Helpers';
import { piPicoPart } from './piPico';

const WIDTH = piPicoPart.width;
const HEIGHT = piPicoPart.height;
const PINS = piPicoPart.pins;

export const piPicoWPart: PartDefinition = {
  id: 'pi-pico-w',
  name: 'Raspberry Pi Pico W',
  category: 'brain',
  description: 'RP2040 + CYW43439 Wi-Fi/BLE 40-pin board with 26 GPIOs, 3×12-bit ADC, and 3.3V logic.',
  pinoutNote:
    'Official Raspberry Pi Pico W 40-pin DIP-40 layout (Pins 1–20 left, 21–40 right). All GPIOs are strictly 3.3V (NOT 5V tolerant); onboard LED is controlled by CYW43439 WL_GPIO0. Simplified model: Wi-Fi/BLE radio not emulated.',
  tags: ['pico w', 'rp2040', 'wifi', 'ble', '3.3v', 'raspberry', 'micropython'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { gp15High: true },
  propertySchema: [{ key: 'gp15High', label: 'GP15 Output HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'Raspberry Pi Pico W (RP2040 + CYW43439)',
    partNumber: 'SC0918',
    valueLabel: '3.3V Logic / VSYS 1.8–5.5V',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 6,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      vcc5Pin: 'VBUS',
      vcc33Pin: '3V3_OUT',
      gndPins: ['GND1', 'GND2', 'GND3', 'GND4', 'GND5', 'GND6', 'GND7', 'AGND'],
      activeGpioPin: 'GP15',
      gpioActive: Boolean(instance.props.gp15High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, '3V3_OUT', '3V3'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) =>
      runMcuLogicChecker({
        boardName: 'Pi Pico W',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        adcMaxVoltage: 3.3,
        maxPinCurrentMa: 12,
      }),
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="Pico W"
      subtitle="RP2040 + Wi-Fi"
      accent="#38bdf8"
      bodyFill="#1c2734"
      icLabel="CYW43"
      isRunning={isRunning}
    />
  ),
};

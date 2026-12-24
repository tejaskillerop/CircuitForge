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
  { id: 'GND', name: 'Pin 1: GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  { id: 'GPIO2', name: 'Pin 2: GPIO2 (Strapping)', shortLabel: 'IO2', type: 'digital' },
  { id: 'GPIO0', name: 'Pin 3: GPIO0 (Flash Strapping)', shortLabel: 'IO0', type: 'digital' },
  { id: 'RX', name: 'Pin 4: U0RXD (GPIO3)', shortLabel: 'RX', type: 'digital' },
];

const RIGHT: SimplePinSpec[] = [
  { id: 'TX', name: 'Pin 5: U0TXD (GPIO1)', shortLabel: 'TX', type: 'digital' },
  { id: 'CH_PD', name: 'Pin 6: CH_PD / EN (Pull HIGH)', shortLabel: 'EN', type: 'digital' },
  { id: 'RST', name: 'Pin 7: RST (Active LOW)', shortLabel: 'RST', type: 'digital' },
  { id: 'VCC', name: 'Pin 8: VCC (3.3V ONLY!)', shortLabel: '3V3', type: 'power', maxV: 3.6, maxMa: 300, optional: false },
];

const WIDTH = 128;
const HEIGHT = 120;
const PINS = buildDualRowPins(LEFT, RIGHT, WIDTH, 44, 18, 3.6, 12);

export const esp01Part: PartDefinition = {
  id: 'esp-01',
  name: 'ESP8266 ESP-01',
  category: 'brain',
  description: 'Minimal 8-pin (2×4) ESP8266 Wi-Fi serial/GPIO module. Strictly 3.3V VCC & I/O!',
  pinoutNote:
    'AI-Thinker ESP-01S 2×4 header (8 pins): GND, GPIO2, GPIO0, RX, TX, CH_PD(EN), RST, VCC (3.3V ONLY — 5V destroys the chip). Simplified model: AT/Wi-Fi stack not emulated.',
  tags: ['esp-01', 'esp8266', 'wifi', '3.3v', 'uart', '8-pin'],
  width: WIDTH,
  height: HEIGHT,
  defaultProps: { gpio2High: true },
  propertySchema: [{ key: 'gpio2High', label: 'GPIO2 HIGH (3.3V)', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'ESP8266 ESP-01S Wi-Fi Module (2×4 Header)',
    partNumber: 'ESP-01S',
    valueLabel: '3.3V ONLY (~250mA peak)',
    category: 'Microcontrollers & Boards',
    approxCostUsd: 2.2,
  }),
  getElectricalElements: ({ instance, pinNetMap }) =>
    buildSimplifiedMcuElements({
      instanceId: instance.instanceId,
      pinNetMap,
      gndPins: ['GND'],
      activeGpioPin: 'GPIO2',
      gpioActive: Boolean(instance.props.gpio2High),
      logicVoltage: 3.3,
    }),
  getLiveReading: (runtime) => mcuLiveReading(runtime, 'VCC', 'VCC'),
  checkerRules: [
    ({ instance, connectedPins, runtime }) => {
      const diags = runMcuLogicChecker({
        boardName: 'ESP-01',
        instanceId: instance.instanceId,
        pins: PINS,
        connectedPins,
        runtime,
        logicVoltage: 3.3,
        strappingPins: new Set(['GPIO0', 'GPIO2']),
        maxPinCurrentMa: 12,
      });
      const vcc = runtime.pinVoltages.VCC ?? 0;
      if (connectedPins.VCC && vcc > 3.65) {
        diags.push({
          id: `esp01_vcc_${instance.instanceId}`,
          severity: 'error',
          title: 'ESP-01 Over-Voltage on VCC!',
          message: `VCC is receiving ${vcc.toFixed(2)}V — ESP-01 has no onboard 5V regulator and will burn above 3.6V.`,
          fixHint: 'Power ESP-01 from a dedicated 3.3V regulator (AMS1117-3.3, not Arduino 3.3V pin).',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'VCC' }],
          wireIds: [],
        });
      }
      return diags;
    },
  ],
  renderSvg: ({ isRunning }) => (
    <GrittyBoardBody
      width={WIDTH}
      height={HEIGHT}
      title="ESP-01S"
      subtitle="8P • 3.3V ONLY"
      accent="#facc15"
      hasUsb={false}
      isRunning={isRunning}
    />
  ),
};

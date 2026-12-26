import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'out0', name: 'OUT0 Sink Ch 0 (Pin 1)', shortLabel: 'O0', type: 'output' },
    { id: 'out1', name: 'OUT1 Sink Ch 1 (Pin 2)', shortLabel: 'O1', type: 'output' },
    { id: 'out2', name: 'OUT2 Sink Ch 2 (Pin 3)', shortLabel: 'O2', type: 'output' },
    { id: 'out3', name: 'OUT3 Sink Ch 3 (Pin 4)', shortLabel: 'O3', type: 'output' },
    { id: 'out4', name: 'OUT4 Sink Ch 4 (Pin 5)', shortLabel: 'O4', type: 'output' },
    { id: 'out5', name: 'OUT5 Sink Ch 5 (Pin 6)', shortLabel: 'O5', type: 'output' },
    { id: 'out6', name: 'OUT6 Sink Ch 6 (Pin 7)', shortLabel: 'O6', type: 'output' },
    { id: 'out7', name: 'OUT7 Sink Ch 7 (Pin 8)', shortLabel: 'O7', type: 'output' },
    { id: 'gnd', name: 'GND Ground (Pin 9)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'blank', name: 'BLANK Blank/Reset Counter (Pin 10)', shortLabel: 'BLK', type: 'digital' },
    { id: 'xlat', name: 'XLAT Latch Data (Pin 11)', shortLabel: 'XLT', type: 'digital' },
    { id: 'sclk', name: 'SCLK Shift Clock (Pin 12)', shortLabel: 'CLK', type: 'digital' },
    { id: 'sin', name: 'SIN Serial Data In (Pin 13)', shortLabel: 'SIN', type: 'digital' },
    { id: 'vprg', name: 'VPRG DC/GS Prog Select (Pin 14)', shortLabel: 'PRG', type: 'digital' },
  ] as SimplePinSpec[],
  [
    { id: 'out8', name: 'OUT8 Sink Ch 8 (Pin 15)', shortLabel: 'O8', type: 'output' },
    { id: 'out9', name: 'OUT9 Sink Ch 9 (Pin 16)', shortLabel: 'O9', type: 'output' },
    { id: 'out10', name: 'OUT10 Sink Ch 10 (Pin 17)', shortLabel: 'O10', type: 'output' },
    { id: 'out11', name: 'OUT11 Sink Ch 11 (Pin 18)', shortLabel: 'O11', type: 'output' },
    { id: 'out12', name: 'OUT12 Sink Ch 12 (Pin 19)', shortLabel: 'O12', type: 'output' },
    { id: 'out13', name: 'OUT13 Sink Ch 13 (Pin 20)', shortLabel: 'O13', type: 'output' },
    { id: 'out14', name: 'OUT14 Sink Ch 14 (Pin 21)', shortLabel: 'O14', type: 'output' },
    { id: 'out15', name: 'OUT15 Sink Ch 15 (Pin 22)', shortLabel: 'O15', type: 'output' },
    { id: 'xerr', name: 'XERR Error Flag Output (Pin 23)', shortLabel: 'ERR', type: 'output' },
    { id: 'sout', name: 'SOUT Daisy-Chain Serial Out (Pin 24)', shortLabel: 'SO', type: 'output' },
    { id: 'gsclk', name: 'GSCLK Grayscale PWM Clock (Pin 25)', shortLabel: 'GCK', type: 'digital' },
    { id: 'dcprg', name: 'DCPRG Dot Correction Prog (Pin 26)', shortLabel: 'DCP', type: 'digital' },
    { id: 'iref', name: 'IREF Current Set Resistor Pin (Pin 27)', shortLabel: 'IRF', type: 'analog' },
    { id: 'vcc', name: 'VCC Supply 3.0V–5.5V (Pin 28)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
  ] as SimplePinSpec[],
  96,
  16,
  14
);

export const tlc5940Part: PartDefinition = {
  id: 'tlc5940',
  name: 'TLC5940 16-Ch 12-Bit PWM LED Driver',
  category: 'ic',
  subcategory: 'Drivers & Expanders',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/tlc5940.pdf',
  description: 'TI 16-channel constant-current sink 12-bit grayscale PWM LED/servo driver (PDIP-28, simplified).',
  pinoutNote: 'Datasheet Ref: TI TLC5940NT DIP-28 exact pins 1..28.',
  tags: ['tlc5940', 'pwm', 'led-driver', '16-ch', 'ti', 'dip28'],
  width: 96,
  height: 214,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI TLC5940NT 16-Ch PWM Driver', partNumber: 'TLC5940NT', valueLabel: '16-Ch • 12-Bit DIP-28', category: 'Drivers', approxCostUsd: 3.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tlc5940_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'TLC5940', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime) => ({ label: `VCC ${(runtime.pinVoltages.vcc ?? 0).toFixed(1)}V • 16× PWM` }),
  renderSvg: () => <GrittyDipIcBody width={96} height={214} title="TLC5940" subtitle="16CH PWM" />,
};

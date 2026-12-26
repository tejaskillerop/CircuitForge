import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'clk', name: 'CLK (Serial Clock)', shortLabel: 'CLK', type: 'digital' },
    { id: 'dio', name: 'DIO (Serial Data I/O)', shortLabel: 'DIO', type: 'digital' },
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  { side: 'left', fixedCoord: 0, startOffset: 14, pitch: 12.5 }
);

export const tm1637FourDigitPart: PartDefinition<{ readout: string }> = {
  id: 'tm1637-4digit',
  name: 'TM1637 4-Digit Display',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.makerguides.com/wp-content/uploads/2019/08/TM1637-Datasheet.pdf',
  description: '4-digit 7-segment LED clock display driven over 2-wire CLK/DIO synchronous protocol.',
  pinoutNote: 'Datasheet Ref: Titan Micro TM1637 (4 pins: CLK, DIO, VCC, GND). Non-I2C 2-wire bus; simplified numeric preview.',
  tags: ['tm1637', '7-segment', '4-digit', 'clock', 'display'],
  width: 148,
  height: 68,
  defaultProps: { readout: '12:45' },
  propertySchema: [{ key: 'readout', label: 'Clock Readout', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: 'TM1637 4-Digit 7-Segment LED Module',
    partNumber: 'TM1637-MOD',
    valueLabel: '3.3–5V • 2-Wire',
    category: 'Displays',
    approxCostUsd: 1.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tm1637_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 120, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: 'TM1637 4-Digit', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.1, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return (
      <IllustratedDisplayBody
        width={148}
        height={68}
        title="TM1637 7-SEG"
        pcbColor="#1e40af"
        screenBg="#090d16"
        screenFg="#ef4444"
        lines={[String(instance.props.readout || '12:45').slice(0, 6)]}
        isRunning={isRunning && v >= 3.0}
      />
    );
  },
};

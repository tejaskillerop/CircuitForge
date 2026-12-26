import { MnaElement, PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'i0', name: 'I0 Analog/Digital Ch 0 (Pin 1)', shortLabel: 'I0', type: 'passive' },
    { id: 'i1', name: 'I1 Analog/Digital Ch 1 (Pin 2)', shortLabel: 'I1', type: 'passive' },
    { id: 'i2', name: 'I2 Analog/Digital Ch 2 (Pin 3)', shortLabel: 'I2', type: 'passive' },
    { id: 'i3', name: 'I3 Analog/Digital Ch 3 (Pin 4)', shortLabel: 'I3', type: 'passive' },
    { id: 'i4', name: 'I4 Analog/Digital Ch 4 (Pin 5)', shortLabel: 'I4', type: 'passive' },
    { id: 'i5', name: 'I5 Analog/Digital Ch 5 (Pin 6)', shortLabel: 'I5', type: 'passive' },
    { id: 'i6', name: 'I6 Analog/Digital Ch 6 (Pin 7)', shortLabel: 'I6', type: 'passive' },
    { id: 'i7', name: 'I7 Analog/Digital Ch 7 (Pin 8)', shortLabel: 'I7', type: 'passive' },
    { id: 's3', name: 'S3 Select Bit 3 (Pin 9)', shortLabel: 'S3', type: 'digital' },
    { id: 's2', name: 'S2 Select Bit 2 (Pin 10)', shortLabel: 'S2', type: 'digital' },
    { id: 's1', name: 'S1 Select Bit 1 (Pin 11)', shortLabel: 'S1', type: 'digital' },
    { id: 'gnd', name: 'GND Ground (Pin 12)', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 's0', name: 'S0 Select Bit 0 (Pin 13)', shortLabel: 'S0', type: 'digital' },
    { id: 'com', name: 'COM Common I/O Pin (Pin 14)', shortLabel: 'COM', type: 'passive', optional: false },
    { id: 'en', name: 'EN Active-Low Enable (Pin 15)', shortLabel: 'EN', type: 'digital' },
    { id: 'i15', name: 'I15 Analog/Digital Ch 15 (Pin 16)', shortLabel: 'I15', type: 'passive' },
    { id: 'i14', name: 'I14 Analog/Digital Ch 14 (Pin 17)', shortLabel: 'I14', type: 'passive' },
    { id: 'i13', name: 'I13 Analog/Digital Ch 13 (Pin 18)', shortLabel: 'I13', type: 'passive' },
    { id: 'i12', name: 'I12 Analog/Digital Ch 12 (Pin 19)', shortLabel: 'I12', type: 'passive' },
    { id: 'i11', name: 'I11 Analog/Digital Ch 11 (Pin 20)', shortLabel: 'I11', type: 'passive' },
    { id: 'i10', name: 'I10 Analog/Digital Ch 10 (Pin 21)', shortLabel: 'I10', type: 'passive' },
    { id: 'i9', name: 'I9 Analog/Digital Ch 9 (Pin 22)', shortLabel: 'I9', type: 'passive' },
    { id: 'i8', name: 'I8 Analog/Digital Ch 8 (Pin 23)', shortLabel: 'I8', type: 'passive' },
    { id: 'vcc', name: 'VCC Supply 2.0V–6.0V (Pin 24)', shortLabel: 'VCC', type: 'power', maxV: 6, optional: false },
  ] as SimplePinSpec[],
  96,
  16,
  15
);

export const ic74hc4067Part: PartDefinition<{ selectedChannel: number }> = {
  id: 'ic-74hc4067',
  name: 'CD74HC4067 16-Ch Analog Multiplexer',
  category: 'ic',
  subcategory: 'CMOS & Logic ICs',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/cd74hc4067.pdf',
  description: 'TI 16:1 bidirectional CMOS analog/digital multiplexer with real 70Ω channel switch solved in MNA.',
  pinoutNote: 'Datasheet Ref: TI CD74HC4067 24-pin (I0..I7, S3..S1, GND left; S0, COM, EN, I15..I8, VCC right).',
  tags: ['74hc4067', 'cd74hc4067', 'mux', 'multiplexer', '16-ch', 'analog', 'ti'],
  width: 96,
  height: 196,
  defaultProps: { selectedChannel: 0 },
  propertySchema: [{ key: 'selectedChannel', label: 'Selected Channel (0–15)', type: 'number', min: 0, max: 15, step: 1 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'CD74HC4067 16-Ch Analog Multiplexer', partNumber: 'CD74HC4067SM', valueLabel: '2–6V • 16:1 MUX', category: 'ICs & Logic', approxCostUsd: 1.4 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const ch = Math.max(0, Math.min(15, Math.round(Number(instance.props.selectedChannel ?? 0))));
    const chPin = `i${ch}`;
    const out: MnaElement[] = [
      { kind: 'resistor', id: `hc4067_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 9000, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    if (pinNetMap[chPin] && pinNetMap.com) {
      out.push({
        kind: 'resistor',
        id: `hc4067_sw_${instance.instanceId}`,
        nodeA: pinNetMap[chPin],
        nodeB: pinNetMap.com,
        resistance: 70,
        pinAId: chPin,
        pinBId: 'com',
      });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: '74HC4067', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2, maxV: 6 })],
  getLiveReading: (runtime, props) => ({ label: `Ch I${props.selectedChannel ?? 0} → COM ${(runtime.pinVoltages.com ?? 0).toFixed(2)}V` }),
  renderSvg: (_ctx) => <GrittyDipIcBody width={96} height={196} title="74HC4067" subtitle="16:1 MUX" accent="#22c55e" />,
};

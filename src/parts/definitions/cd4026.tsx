import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'clk', name: 'CLK Clock Input (Pin 1)', shortLabel: 'CLK', type: 'digital' },
    { id: 'inh', name: 'INH Clock Inhibit (Pin 2)', shortLabel: 'INH', type: 'digital' },
    { id: 'dei', name: 'DEI Display Enable In (Pin 3)', shortLabel: 'DEI', type: 'digital' },
    { id: 'deo', name: 'DEO Display Enable Out (Pin 4)', shortLabel: 'DEO', type: 'output' },
    { id: 'cout', name: 'COUT Carry Out /10 (Pin 5)', shortLabel: 'CRY', type: 'output' },
    { id: 'c_ung', name: 'UNGATED C Output (Pin 6)', shortLabel: 'CG', type: 'output' },
    { id: 'seg_d', name: 'SEG D Output (Pin 7)', shortLabel: 'D', type: 'output' },
    { id: 'vss', name: 'VSS Ground 0V (Pin 8)', shortLabel: 'VSS', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'seg_c', name: 'SEG C Output (Pin 9)', shortLabel: 'C', type: 'output' },
    { id: 'seg_b', name: 'SEG B Output (Pin 10)', shortLabel: 'B', type: 'output' },
    { id: 'seg_a', name: 'SEG A Output (Pin 11)', shortLabel: 'A', type: 'output' },
    { id: 'seg_g', name: 'SEG G Output (Pin 12)', shortLabel: 'G', type: 'output' },
    { id: 'seg_f', name: 'SEG F Output (Pin 13)', shortLabel: 'F', type: 'output' },
    { id: 'seg_e', name: 'SEG E Output (Pin 14)', shortLabel: 'E', type: 'output' },
    { id: 'rst', name: 'RST Reset Active-High (Pin 15)', shortLabel: 'RST', type: 'digital' },
    { id: 'vdd', name: 'VDD Supply 3V–15V (Pin 16)', shortLabel: 'VDD', type: 'power', maxV: 15, optional: false },
  ] as SimplePinSpec[],
  86,
  18,
  16
);

export const cd4026Part: PartDefinition = {
  id: 'cd4026',
  name: 'CD4026 Decade Counter / 7-Seg Driver',
  category: 'ic',
  subcategory: 'CMOS & Logic ICs',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/cd4026b.pdf',
  description: 'CMOS 5-stage Johnson decade counter + direct 7-segment display decoder (DIP-16, simplified).',
  pinoutNote: 'Datasheet Ref: TI CD4026B DIP-16 counter-clockwise pins 1..16.',
  tags: ['cd4026', 'cmos', 'counter', '7-segment', 'decade', 'ti'],
  width: 86,
  height: 148,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'CD4026BE Decade 7-Seg Counter IC', partNumber: 'CD4026BE', valueLabel: '3–15V CMOS DIP-16', category: 'ICs & Logic', approxCostUsd: 0.75 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `cd4026_q_${instance.instanceId}`, nodeA: pinNetMap.vdd, nodeB: pinNetMap.vss, resistance: 9500, pinAId: 'vdd', pinBId: 'vss' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'CD4026', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vdd', gndPin: 'vss', minV: 3, maxV: 15 })],
  getLiveReading: (runtime) => ({ label: `VDD ${(runtime.pinVoltages.vdd ?? 0).toFixed(1)}V • CLK ${(runtime.pinVoltages.clk ?? 0).toFixed(1)}V` }),
  renderSvg: () => <GrittyDipIcBody width={86} height={148} title="CD4026" subtitle="DECADE 7SEG" accent="#22d3ee" />,
};

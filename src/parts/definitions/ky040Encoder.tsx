import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: '+ (3.3V–5V Pull-ups)', shortLabel: '+', type: 'power', maxV: 5.5, optional: false },
    { id: 'sw', name: 'SW Push Switch (Low on Press)', shortLabel: 'SW', type: 'digital' },
    { id: 'dt', name: 'DT Quadrature B', shortLabel: 'DT', type: 'digital' },
    { id: 'clk', name: 'CLK Quadrature A', shortLabel: 'CLK', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'left', fixedCoord: 0, startOffset: 16, pitch: 15 }
);

export const ky040EncoderPart: PartDefinition<{ stepDetent: number; buttonDown: boolean }> = {
  id: 'ky040-encoder',
  name: 'KY-040 Rotary Encoder Module',
  category: 'input',
  subcategory: 'Switches & Controls',
  modelQuality: 'full',
  datasheetUrl: 'https://www.handsontec.com/dataspecs/module/KY-040%20Rotary%20Encoder.pdf',
  description: 'EC11 quadrature rotary encoder breakout with onboard 10kΩ pull-ups and momentary SW push button.',
  pinoutNote: 'Datasheet Ref: KY-040 (GND, VCC, SW, DT, CLK). Pull-ups & quadrature step solved directly in MNA.',
  tags: ['ky-040', 'encoder', 'rotary', 'quadrature', 'knob', 'ec11'],
  width: 118,
  height: 92,
  defaultProps: { stepDetent: 0, buttonDown: false },
  propertySchema: [
    { key: 'stepDetent', label: 'Detent Position (0–20)', type: 'number', min: 0, max: 20 },
    { key: 'buttonDown', label: 'Knob Switch Pressed', type: 'boolean' },
  ],
  pins: PINS,
  bomSpec: () => ({ partName: 'KY-040 EC11 Rotary Encoder Module', partNumber: 'KY-040', valueLabel: '20 PPR • Quadrature + SW', category: 'Controls', approxCostUsd: 1.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const phase = Number(instance.props.stepDetent ?? 0) % 4;
    const clkLow = phase === 1 || phase === 2;
    const dtLow = phase === 2 || phase === 3;
    const els = [
      { kind: 'resistor' as const, id: `ky_pu1_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.clk, resistance: 10_000, pinAId: 'vcc', pinBId: 'clk' },
      { kind: 'resistor' as const, id: `ky_pu2_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.dt, resistance: 10_000, pinAId: 'vcc', pinBId: 'dt' },
    ];
    if (clkLow) els.push({ kind: 'resistor', id: `ky_clkl_${instance.instanceId}`, nodeA: pinNetMap.clk, nodeB: pinNetMap.gnd, resistance: 5, pinAId: 'clk', pinBId: 'gnd' });
    if (dtLow) els.push({ kind: 'resistor', id: `ky_dtl_${instance.instanceId}`, nodeA: pinNetMap.dt, nodeB: pinNetMap.gnd, resistance: 5, pinAId: 'dt', pinBId: 'gnd' });
    if (instance.props.buttonDown) els.push({ kind: 'resistor', id: `ky_sw_${instance.instanceId}`, nodeA: pinNetMap.sw, nodeB: pinNetMap.gnd, resistance: 5, pinAId: 'sw', pinBId: 'gnd' });
    return els;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'KY-040 Encoder', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.0, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning }) => <IllustratedModuleBody width={118} height={92} title="KY-040" subtitle={`STEP ${instance.props.stepDetent}`} pcbColor="#18181b" chipShape="can" isRunning={isRunning} />,
};

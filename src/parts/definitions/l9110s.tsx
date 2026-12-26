import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'b1a', name: 'B-1A Channel B In A', shortLabel: 'B1A', type: 'digital' },
      { id: 'b1b', name: 'B-1B Channel B In B', shortLabel: 'B1B', type: 'digital' },
      { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'vcc', name: 'VCC (2.5V–12V Motor Supply)', shortLabel: 'VCC', type: 'power', maxV: 12, optional: false },
      { id: 'a1a', name: 'A-1A Channel A In A', shortLabel: 'A1A', type: 'digital' },
      { id: 'a1b', name: 'A-1B Channel A In B', shortLabel: 'A1B', type: 'digital' },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 96, startOffset: 24, pitch: 20 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'out_a1', name: 'MOTOR A + Output', shortLabel: 'OA+', type: 'output' },
      { id: 'out_a2', name: 'MOTOR A - Output', shortLabel: 'OA-', type: 'output' },
      { id: 'out_b1', name: 'MOTOR B + Output', shortLabel: 'OB+', type: 'output' },
      { id: 'out_b2', name: 'MOTOR B - Output', shortLabel: 'OB-', type: 'output' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 42, pitch: 22 }
  ),
];

export const l9110sPart: PartDefinition = {
  id: 'l9110s',
  name: 'L9110S Dual H-Bridge Motor Driver',
  category: 'ic',
  subcategory: 'Motor Drivers',
  modelQuality: 'full',
  datasheetUrl: 'https://www.handsontec.com/dataspecs/module/L9110S-Motor%20Driver.pdf',
  description: 'Compact 2.5V–12V dual H-bridge driver (800mA continuous per channel) for DC motors & 4-wire steppers.',
  pinoutNote: '10-pin breakout: B-1A, B-1B, GND, VCC, A-1A, A-1B bottom; OUT A+, A-, B+, B- top.',
  tags: ['l9110s', 'h-bridge', 'motor', 'driver', 'dual', 'dc'],
  width: 148,
  height: 96,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'L9110S Dual Motor Driver Board', partNumber: 'MOD-L9110S', valueLabel: '2.5–12V • 800mA×2', category: 'Motor Drivers', approxCostUsd: 1.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out = [
      { kind: 'resistor' as const, id: `l9110s_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'L9110S', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2.5, maxV: 12 })],
  getLiveReading: (runtime) => {
    const vcc = runtime.pinVoltages.vcc ?? 0;
    return { label: vcc >= 2.5 ? `H-Bridge Ready (${vcc.toFixed(1)}V)` : 'Unpowered' };
  },
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={148} height={96} title="L9110S" subtitle="Dual H-Bridge" pcbColor="#7f1d1d" chipLabel="L9110S ×2" hasScrewTerminal isRunning={isRunning} />
  ),
};

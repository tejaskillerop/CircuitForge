import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'vm', name: 'VM (6.5V–45V Motor Supply)', shortLabel: 'VM', type: 'power', maxV: 45, optional: false },
      { id: 'in1', name: 'IN1 Logic Control A', shortLabel: 'IN1', type: 'digital' },
      { id: 'in2', name: 'IN2 Logic Control B', shortLabel: 'IN2', type: 'digital' },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 92, startOffset: 28, pitch: 24 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'out1', name: 'OUT1 Motor Terminal +', shortLabel: 'M+', type: 'output' },
      { id: 'out2', name: 'OUT2 Motor Terminal -', shortLabel: 'M-', type: 'output' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 50, pitch: 30 }
  ),
];

export const drv8871Part: PartDefinition<{ ilimAmps: number }> = {
  id: 'drv8871',
  name: 'DRV8871 3.6A Brushed DC Motor Driver',
  category: 'ic',
  subcategory: 'Motor Drivers',
  modelQuality: 'full',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/drv8871.pdf',
  description: 'TI 6.5V–45V high-power single H-bridge driver with 3.6A peak current limiting.',
  pinoutNote: 'Datasheet Ref: TI DRV8871 Breakout (GND, VM, IN1, IN2 bottom; OUT1, OUT2 top).',
  tags: ['drv8871', 'motor', 'h-bridge', '3.6a', 'ti', 'driver'],
  width: 128,
  height: 92,
  defaultProps: { ilimAmps: 2.0 },
  propertySchema: [{ key: 'ilimAmps', label: 'Current Limit (A)', type: 'number', min: 0.5, max: 3.6, step: 0.25 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'TI DRV8871 3.6A DC Motor Driver', partNumber: 'MOD-DRV8871', valueLabel: '6.5–45V • 3.6A', category: 'Motor Drivers', approxCostUsd: 6.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `drv8871_q_${instance.instanceId}`, nodeA: pinNetMap.vm, nodeB: pinNetMap.gnd, resistance: 2800, pinAId: 'vm', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'DRV8871', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vm', minV: 6.5, maxV: 45 })],
  getLiveReading: (runtime) => ({ label: (runtime.pinVoltages.vm ?? 0) >= 6.5 ? `Active (${(runtime.pinVoltages.vm ?? 0).toFixed(1)}V)` : 'Under-Voltage' }),
  renderSvg: ({ isRunning, instance }) => (
    <IllustratedModuleBody width={128} height={92} title="DRV8871" subtitle={`Imax ${Number(instance.props.ilimAmps ?? 2).toFixed(1)}A`} pcbColor="#1e3a8a" chipLabel="DRV8871" hasScrewTerminal isRunning={isRunning} />
  ),
};

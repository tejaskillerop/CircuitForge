import { PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'gnd1', name: 'GND Logic Ground', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vio', name: 'VIO Logic Supply (3.3V–5V)', shortLabel: 'VIO', type: 'power', maxV: 5.5, optional: false },
    { id: 'm1b', name: 'M1B Stepper Coil 1B', shortLabel: 'M1B', type: 'output' },
    { id: 'm1a', name: 'M1A Stepper Coil 1A', shortLabel: 'M1A', type: 'output' },
    { id: 'm2a', name: 'M2A Stepper Coil 2A', shortLabel: 'M2A', type: 'output' },
    { id: 'm2b', name: 'M2B Stepper Coil 2B', shortLabel: 'M2B', type: 'output' },
    { id: 'gnd2', name: 'GND Motor Power Ground', shortLabel: 'GND', type: 'ground' },
    { id: 'vm', name: 'VMOT Motor Supply (4.75V–29V)', shortLabel: 'VM', type: 'power', maxV: 29, optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'dir', name: 'DIR Step Direction', shortLabel: 'DIR', type: 'digital' },
    { id: 'step', name: 'STEP Step Pulse Input', shortLabel: 'STP', type: 'digital' },
    { id: 'uart', name: 'PDN_UART Single-Wire Config', shortLabel: 'URT', type: 'digital' },
    { id: 'index', name: 'INDEX Microstep Pulse Out', shortLabel: 'IDX', type: 'output' },
    { id: 'diag', name: 'DIAG StallGuard Output', shortLabel: 'DIG', type: 'output' },
    { id: 'ms2', name: 'MS2 Microstep Bit 2', shortLabel: 'MS2', type: 'digital' },
    { id: 'ms1', name: 'MS1 Microstep Bit 1', shortLabel: 'MS1', type: 'digital' },
    { id: 'en', name: 'ENN Active-Low Enable', shortLabel: 'EN', type: 'digital' },
  ] as SimplePinSpec[],
  124,
  18,
  16
);

export const tmc2209Part: PartDefinition<{ microsteps: number }> = {
  id: 'tmc2209',
  name: 'TMC2209 SilentStepStick Driver',
  category: 'ic',
  subcategory: 'Motor Drivers',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.analog.com/media/en/technical-documentation/data-sheets/tmc2209_datasheet_rev1.09.pdf',
  description: 'Trinamic 2A StealthChop2 silent stepper motor driver carrier with StallGuard4 & UART (simplified).',
  pinoutNote: 'Datasheet Ref: StepStick 16-pin layout (GND, VIO, M1B..VM left; DIR, STEP, UART..EN right). UART registers simplified.',
  tags: ['tmc2209', 'stepper', 'silent', 'driver', '3d-printer', 'uart'],
  width: 124,
  height: 148,
  defaultProps: { microsteps: 16 },
  propertySchema: [{ key: 'microsteps', label: 'Microstepping', type: 'number', min: 8, max: 256, step: 8 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'TMC2209 V1.3 Silent Stepper Driver', partNumber: 'MOD-TMC2209', valueLabel: '4.75–29V • 2A RMS', category: 'Motor Drivers', approxCostUsd: 4.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `tmc2209_vio_${instance.instanceId}`, nodeA: pinNetMap.vio, nodeB: pinNetMap.gnd1, resistance: 2200, pinAId: 'vio', pinBId: 'gnd1' },
    { kind: 'resistor', id: `tmc2209_vm_${instance.instanceId}`, nodeA: pinNetMap.vm, nodeB: pinNetMap.gnd2, resistance: 4500, pinAId: 'vm', pinBId: 'gnd2' },
  ],
  checkerRules: [
    ({ instance, pinNetMap, runtime }) => [
      ...checkSupplyBounds({ name: 'TMC2209 VIO', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vio', gndPin: 'gnd1', minV: 3.0, maxV: 5.5 }),
      ...checkSupplyBounds({ name: 'TMC2209 VM', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'vm', gndPin: 'gnd2', minV: 4.75, maxV: 29 }),
    ],
  ],
  getLiveReading: (runtime, props) => ({ label: `1/${props.microsteps ?? 16} Step • VM ${(runtime.pinVoltages.vm ?? 0).toFixed(1)}V` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={124} height={148} title="TMC2209" subtitle="StealthChop2" pcbColor="#1f2937" chipLabel="TMC2209" chipShape="mesh" accent="#f59e0b" isRunning={isRunning} />
  ),
};

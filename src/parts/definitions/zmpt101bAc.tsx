import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'vcc', name: 'VCC Logic (5V DC)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
      { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'out', name: 'OUT Scaled Wave (VCC/2 Bias)', shortLabel: 'OUT', type: 'analog' },
      { id: 'gnd2', name: 'GND Signal Return', shortLabel: 'GD2', type: 'ground' },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 94, startOffset: 20, pitch: 22 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'ac_in1', name: 'L / IN1 Low-Volt Sandbox (<=24V!)', shortLabel: 'IN1', type: 'passive' },
      { id: 'ac_in2', name: 'N / IN2 Low-Volt Sandbox (<=24V!)', shortLabel: 'IN2', type: 'passive' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 42, pitch: 30 }
  ),
];

export const zmpt101bAcPart: PartDefinition<{ testVrms: number }> = {
  id: 'zmpt101b-ac',
  name: 'ZMPT101B Transformer Voltage Sensor (LV Lab)',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.electroschematics.com/zmpt101b-ac-voltage-sensor/',
  description: 'ZMPT101B transformer voltage sensor module. STRICTLY LOW-VOLTAGE (<24V) SANDBOX MODEL — NEVER wire live mains!',
  pinoutNote: 'Datasheet Ref: ZMPT101B (VCC, GND, OUT, GND2 bottom; IN1, IN2 top). LOW-VOLTAGE SANDBOX ONLY.',
  tags: ['zmpt101b', 'voltage', 'transformer', 'sensor', 'low-voltage-only', 'ac'],
  width: 124,
  height: 94,
  defaultProps: { testVrms: 12 },
  propertySchema: [{ key: 'testVrms', label: 'Low-Volt Bench Test (0–24V RMS)', type: 'number', min: 0, max: 24, step: 1 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'ZMPT101B Voltage Transformer Sensor (LV Lab)', partNumber: 'MOD-ZMPT101B', valueLabel: 'LV Lab Sandbox <=24V', category: 'Sensors', approxCostUsd: 2.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [
      { kind: 'resistor', id: `zmpt_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1100, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    if (pinNetMap.out && pinNetMap.gnd) {
      const v = Math.min(24, Math.max(0, Number(instance.props.testVrms ?? 12)));
      const aout = 2.5 + (v / 24) * 1.4;
      out.push({ kind: 'voltage_source', id: `zmpt_o_${instance.instanceId}`, posNode: pinNetMap.out, negNode: pinNetMap.gnd, voltage: aout, seriesResistance: 150, posPinId: 'out', negPinId: 'gnd' });
    }
    return out;
  },
  checkerRules: [
    ({ instance, pinNetMap, runtime }) => {
      const warnings = checkSupplyBounds({ name: 'ZMPT101B', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 });
      const hv = Math.abs((runtime.pinVoltages.ac_in1 ?? 0) - (runtime.pinVoltages.ac_in2 ?? 0));
      if (hv > 24) {
        warnings.push({
          id: `zmpt_hv_${instance.instanceId}`,
          severity: 'error',
          title: `SAFETY LIMIT: Exceeds 24V Low-Voltage Sandbox (${hv.toFixed(1)}V)`,
          message: 'Mains voltages are blocked for student safety. Keep test excitation <= 24V.',
          fixHint: 'Reduce bench source below 24V.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'ac_in1' }],
          wireIds: [],
        });
      }
      return warnings;
    },
  ],
  getLiveReading: (runtime, props) => ({ label: `LV ${props.testVrms ?? 12}V • OUT ${(runtime.pinVoltages.out ?? 2.5).toFixed(2)}V`, status: 'warning' }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={124} height={94} title="ZMPT101B" subtitle={`LV Test ${instance.props.testVrms ?? 12}V`} pcbColor="#1d4ed8" chipLabel="LV XFMR" badgeText="LV LAB" ledColor="#f59e0b" hasScrewTerminal isRunning={isRunning} />
  ),
};

import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'vcc', name: 'VCC Logic Supply (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
      { id: 'gnd', name: 'GND Logic Ground', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'zc', name: 'ZC Zero-Cross Interrupt Output', shortLabel: 'ZC', type: 'output' },
      { id: 'pwm', name: 'PWM/PSM Phase Trigger Input', shortLabel: 'PWM', type: 'digital' },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 96, startOffset: 24, pitch: 24 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'ac_in1', name: 'AC_IN1 Low-Volt Sandbox Supply 1', shortLabel: 'AC1', type: 'passive' },
      { id: 'ac_in2', name: 'AC_IN2 Low-Volt Sandbox Supply 2', shortLabel: 'AC2', type: 'passive' },
      { id: 'load1', name: 'LOAD1 Dimmed Output 1', shortLabel: 'LD1', type: 'output' },
      { id: 'load2', name: 'LOAD2 Dimmed Output 2', shortLabel: 'LD2', type: 'output' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 24, pitch: 24 }
  ),
];

export const triacDimmerPart: PartDefinition<{ dutyPct: number }> = {
  id: 'triac-dimmer',
  name: 'TRIAC Dimmer (Low-Voltage Educational Only)',
  category: 'output',
  subcategory: 'Relays & Dimming',
  modelQuality: 'simplified',
  datasheetUrl: 'https://github.com/RobotDynOfficial/RBDDimmer',
  description: 'Opto-isolated phase-angle TRIAC dimmer board. STRICTLY LOW-VOLTAGE (<24V) SANDBOX MODEL — NEVER wire mains 110V/240V!',
  pinoutNote: 'Datasheet Ref: RobotDyn AC Dimmer (VCC, GND, ZC, PWM bottom; AC_IN1/2, LOAD1/2 top). LOW-VOLTAGE LAB SIMULATION ONLY.',
  tags: ['triac', 'dimmer', 'moc3021', 'zero-cross', 'phase-angle', 'low-voltage-only'],
  width: 128,
  height: 96,
  defaultProps: { dutyPct: 50 },
  propertySchema: [{ key: 'dutyPct', label: 'Phase Conduction (%)', type: 'number', min: 0, max: 100, step: 5 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'Opto-Isolated TRIAC Dimmer (Low-Volt Lab)', partNumber: 'MOD-DIMMER-LV', valueLabel: '<24V Lab Sandbox Only!', category: 'Actuators', approxCostUsd: 4.2 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [
      { kind: 'resistor', id: `triac_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 1200, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    if (pinNetMap.ac_in2 && pinNetMap.load2) {
      out.push({ kind: 'resistor', id: `triac_n_${instance.instanceId}`, nodeA: pinNetMap.ac_in2, nodeB: pinNetMap.load2, resistance: 0.05, pinAId: 'ac_in2', pinBId: 'load2' });
    }
    if (pinNetMap.ac_in1 && pinNetMap.load1) {
      const duty = Math.max(0, Math.min(100, Number(instance.props.dutyPct ?? 50)));
      const rEff = duty <= 2 ? 1e7 : 2 + (100 - duty) * 2.5;
      out.push({ kind: 'resistor', id: `triac_tr_${instance.instanceId}`, nodeA: pinNetMap.ac_in1, nodeB: pinNetMap.load1, resistance: rEff, pinAId: 'ac_in1', pinBId: 'load1' });
    }
    return out;
  },
  checkerRules: [
    ({ instance, pinNetMap, runtime }) => {
      const warnings = checkSupplyBounds({ name: 'TRIAC Dimmer Logic', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 });
      const loadV = Math.abs((runtime.pinVoltages.ac_in1 ?? 0) - (runtime.pinVoltages.ac_in2 ?? 0));
      if (loadV > 24) {
        warnings.push({
          id: `triac_hv_${instance.instanceId}`,
          severity: 'error',
          title: `SAFETY LIMIT: TRIAC Load Voltage Too High (${loadV.toFixed(1)}V)`,
          message: 'CircuitForge enforces <= 24V safety limits. NEVER build mains 110V/240V AC circuits without isolated bench hardware!',
          fixHint: 'Use a <= 12V–24V low-voltage lab transformer or DC test load.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'ac_in1' }],
          wireIds: [],
        });
      }
      return warnings;
    },
  ],
  getLiveReading: (_r, props) => ({ label: `LV Lab ${props.dutyPct ?? 50}% (Max 24V)`, status: 'warning' }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={128} height={96} title="TRIAC <24V" subtitle={`Phase ${instance.props.dutyPct ?? 50}%`} pcbColor="#7f1d1d" chipLabel="MOC3021" badgeText="LV LAB" ledColor="#f59e0b" hasScrewTerminal isRunning={isRunning} />
  ),
};

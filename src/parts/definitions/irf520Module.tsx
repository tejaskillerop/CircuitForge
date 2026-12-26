import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'sig', name: 'SIG Gate PWM Input (3.3V–5V)', shortLabel: 'SIG', type: 'digital' },
      { id: 'vcc', name: 'VCC Logic Indicator Supply', shortLabel: 'VCC', type: 'power', maxV: 5.5 },
      { id: 'gnd_ctrl', name: 'GND Control Reference', shortLabel: 'GND', type: 'ground', optional: false },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 92, startOffset: 24, pitch: 24 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'vin', name: 'VIN DC Load Supply + (0–24V)', shortLabel: 'VIN', type: 'power', maxV: 24, optional: false },
      { id: 'gnd_pwr', name: 'GND DC Power Negative', shortLabel: 'PGD', type: 'ground' },
      { id: 'v_plus', name: 'V+ Switched Load Positive', shortLabel: 'V+', type: 'output' },
      { id: 'v_minus', name: 'V- Switched Load Negative', shortLabel: 'V-', type: 'output' },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 18, pitch: 24 }
  ),
];

export const irf520ModulePart: PartDefinition<{ gateOn: boolean }> = {
  id: 'irf520-module',
  name: 'IRF520 MOSFET Driver Module (24V 5A)',
  category: 'output',
  subcategory: 'Relays & Dimming',
  modelQuality: 'full',
  datasheetUrl: 'https://www.handsontec.com/dataspecs/module/IRF520-MOSFET.pdf',
  description: 'Screw-terminal N-channel IRF520 MOSFET switch module bridging VIN→V+ and gating V- to GND via PWM.',
  pinoutNote: 'Datasheet Ref: IRF520 Breakout (SIG, VCC, GND bottom; VIN, GND, V+, V- screw terminals top).',
  tags: ['irf520', 'mosfet', 'module', 'driver', 'pwm', '24v', '5a'],
  width: 124,
  height: 92,
  defaultProps: { gateOn: true },
  propertySchema: [{ key: 'gateOn', label: 'Gate Switch Override', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'IRF520 MOSFET Switch Driver Module', partNumber: 'MOD-IRF520', valueLabel: '0–24V • 5A DC PWM', category: 'Drivers', approxCostUsd: 1.5 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.gnd_ctrl && pinNetMap.gnd_pwr) {
      out.push({ kind: 'resistor', id: `irf520_gnd_${instance.instanceId}`, nodeA: pinNetMap.gnd_ctrl, nodeB: pinNetMap.gnd_pwr, resistance: 0.02, pinAId: 'gnd_ctrl', pinBId: 'gnd_pwr' });
    }
    if (pinNetMap.vin && pinNetMap.v_plus) {
      out.push({ kind: 'resistor', id: `irf520_vp_${instance.instanceId}`, nodeA: pinNetMap.vin, nodeB: pinNetMap.v_plus, resistance: 0.02, pinAId: 'vin', pinBId: 'v_plus' });
    }
    if (pinNetMap.v_minus && pinNetMap.gnd_pwr) {
      out.push({ kind: 'resistor', id: `irf520_sw_${instance.instanceId}`, nodeA: pinNetMap.v_minus, nodeB: pinNetMap.gnd_pwr, resistance: instance.props.gateOn ? 0.27 : 1e8, pinAId: 'v_minus', pinBId: 'gnd_pwr' });
    }
    if (pinNetMap.sig && pinNetMap.gnd_ctrl) {
      out.push({ kind: 'resistor', id: `irf520_rg_${instance.instanceId}`, nodeA: pinNetMap.sig, nodeB: pinNetMap.gnd_ctrl, resistance: 1000, pinAId: 'sig', pinBId: 'gnd_ctrl' });
    }
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime, props) => ({ label: `${props.gateOn ? 'GATE ON' : 'OFF'} • SIG ${(runtime.pinVoltages.sig ?? 0).toFixed(1)}V` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={124} height={92} title="IRF520" subtitle={instance.props.gateOn ? 'FET ON' : 'FET OFF'} pcbColor="#1f2937" chipLabel="TO-220" hasScrewTerminal isRunning={isRunning} />
  ),
};

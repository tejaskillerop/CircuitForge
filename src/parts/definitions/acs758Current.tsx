import { MnaElement, PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = [
  ...buildSingleRowPins(
    [
      { id: 'vcc', name: 'VCC +5V Supply (4.5V–5.5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
      { id: 'gnd', name: 'GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
      { id: 'vout', name: 'VOUT Analog (2.5V ± 40mV/A)', shortLabel: 'OUT', type: 'analog' },
    ] as SimplePinSpec[],
    { side: 'bottom', fixedCoord: 92, startOffset: 24, pitch: 24 }
  ),
  ...buildSingleRowPins(
    [
      { id: 'ip_pos', name: 'IP+ High-Current Copper Terminal +', shortLabel: 'IP+', type: 'passive', optional: false },
      { id: 'ip_neg', name: 'IP- High-Current Copper Terminal -', shortLabel: 'IP-', type: 'passive', optional: false },
    ] as SimplePinSpec[],
    { side: 'top', fixedCoord: 0, startOffset: 40, pitch: 34 }
  ),
];

export const acs758CurrentPart: PartDefinition<{ simulatedAmps: number }> = {
  id: 'acs758-current',
  name: 'ACS758 50A Bi-Directional Hall Current Sensor',
  category: 'input',
  subcategory: 'Force, Bio & Current',
  modelQuality: 'full',
  datasheetUrl: 'https://www.allegromicro.com/-/media/files/datasheets/acs758-datasheet.pdf',
  description: 'Allegro ACS758LCB-050B 50A linear Hall current sensor (40mV/A, 0.1mΩ busbar in MNA).',
  pinoutNote: 'Datasheet Ref: ACS758LCB-050B (VCC, GND, VOUT bottom; copper IP+, IP- top).',
  tags: ['acs758', 'current', '50a', 'hall', 'allegro', 'battery', 'shunt'],
  width: 118,
  height: 92,
  defaultProps: { simulatedAmps: 10 },
  propertySchema: [{ key: 'simulatedAmps', label: 'Calibrated Test Current (A)', type: 'number', min: -50, max: 50, step: 1 }],
  pins: PINS,
  bomSpec: () => ({ partName: 'ACS758LCB-050B 50A Hall Current Module', partNumber: 'MOD-ACS758', valueLabel: '±50A • 40mV/A 5V', category: 'Sensors', approxCostUsd: 6.8 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [
      { kind: 'resistor', id: `acs758_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 500, pinAId: 'vcc', pinBId: 'gnd' },
    ];
    if (pinNetMap.ip_pos && pinNetMap.ip_neg) {
      out.push({ kind: 'resistor', id: `acs758_bar_${instance.instanceId}`, nodeA: pinNetMap.ip_pos, nodeB: pinNetMap.ip_neg, resistance: 0.001, pinAId: 'ip_pos', pinBId: 'ip_neg' });
    }
    if (pinNetMap.vout && pinNetMap.gnd) {
      const amps = Math.max(-50, Math.min(50, Number(instance.props.simulatedAmps ?? 10)));
      const vOut = Math.max(0.2, Math.min(4.8, 2.5 + amps * 0.04));
      out.push({ kind: 'voltage_source', id: `acs758_vo_${instance.instanceId}`, posNode: pinNetMap.vout, negNode: pinNetMap.gnd, voltage: vOut, seriesResistance: 120, posPinId: 'vout', negPinId: 'gnd' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'ACS758', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  getLiveReading: (runtime, props) => ({ label: `${props.simulatedAmps ?? 10}A • OUT ${(runtime.pinVoltages.vout ?? 2.5).toFixed(2)}V` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={118} height={92} title="ACS758" subtitle={`±50A (${instance.props.simulatedAmps ?? 10}A)`} pcbColor="#b91c1c" chipLabel="HALL 50A" hasScrewTerminal isRunning={isRunning} />
  ),
};

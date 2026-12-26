import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'in_pos', name: 'IN+ DC Input (5V–18V)', shortLabel: 'IN+', type: 'power', maxV: 18, optional: false },
    { id: 'in_neg', name: 'IN- Input Ground', shortLabel: 'IN-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'bat_pos', name: 'BAT+ Cell Output (4.2V/8.4V)', shortLabel: 'BAT+', type: 'output', maxV: 8.5 },
    { id: 'bat_neg', name: 'BAT- Cell Negative', shortLabel: 'BAT-', type: 'ground' },
  ] as SimplePinSpec[],
  124,
  30,
  28
);

export const tp5100Part: PartDefinition<{ cells: number }> = {
  id: 'tp5100',
  name: 'TP5100 1S/2S 2A Li-Ion Charger',
  category: 'power',
  subcategory: 'Chargers & BMS',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.tinytronics.nl/en/power/chargers/tp5100-1s-2s-li-ion-battery-charger-2a',
  description: 'Switch-mode 2A 1S (4.2V) or 2S (8.4V) lithium-ion charger module (simplified float model).',
  pinoutNote: 'TP5100 4-pad module (IN+, IN- left; BAT+, BAT- right). 2S requires >= 10V IN+.',
  tags: ['tp5100', 'charger', 'li-ion', '2s', '8.4v', '4.2v', '2a'],
  width: 124,
  height: 88,
  defaultProps: { cells: 1 },
  propertySchema: [{ key: 'cells', label: 'Cell Mode (1=4.2V, 2=8.4V)', type: 'number', min: 1, max: 2, step: 1 }],
  pins: PINS,
  bomSpec: (p) => ({ partName: 'TP5100 1S/2S 2A Li-Ion Charger', partNumber: 'MOD-TP5100', valueLabel: `${p.cells === 2 ? '8.4V 2S' : '4.2V 1S'} • 2A`, category: 'Power', approxCostUsd: 1.9 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.in_neg && pinNetMap.bat_neg) {
      out.push({ kind: 'resistor', id: `tp5100_g_${instance.instanceId}`, nodeA: pinNetMap.in_neg, nodeB: pinNetMap.bat_neg, resistance: 0.02, pinAId: 'in_neg', pinBId: 'bat_neg' });
    }
    if (pinNetMap.in_pos && pinNetMap.in_neg) {
      out.push({ kind: 'resistor', id: `tp5100_q_${instance.instanceId}`, nodeA: pinNetMap.in_pos, nodeB: pinNetMap.in_neg, resistance: 2200, pinAId: 'in_pos', pinBId: 'in_neg' });
    }
    if (pinNetMap.bat_pos && pinNetMap.bat_neg) {
      const v = instance.props.cells === 2 ? 8.4 : 4.2;
      out.push({ kind: 'voltage_source', id: `tp5100_chg_${instance.instanceId}`, posNode: pinNetMap.bat_pos, negNode: pinNetMap.bat_neg, voltage: v, seriesResistance: 0.15, posPinId: 'bat_pos', negPinId: 'bat_neg' });
    }
    return out;
  },
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'TP5100', instanceId: instance.instanceId, pinNetMap, runtime, vccPin: 'in_pos', gndPin: 'in_neg', minV: 5, maxV: 18 })],
  getLiveReading: (runtime, props) => ({ label: `Chg ${props.cells === 2 ? '2S 8.4V' : '1S 4.2V'} (${(runtime.pinVoltages.bat_pos ?? 0).toFixed(2)}V)` }),
  renderSvg: ({ instance, isRunning }) => (
    <IllustratedModuleBody width={124} height={88} title="TP5100" subtitle={instance.props.cells === 2 ? '2S 8.4V' : '1S 4.2V'} pcbColor="#1e3a8a" chipLabel="100" chipShape="inductor" ledColor="#ef4444" isRunning={isRunning} />
  ),
};

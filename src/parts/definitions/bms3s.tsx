import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'v0', name: '0V / B- Pack Ground (Cell 1 -)', shortLabel: '0V', type: 'ground', optional: false },
    { id: 'v42', name: '4.2V / B1 Balance Tap 1', shortLabel: '4V2', type: 'analog' },
    { id: 'v84', name: '8.4V / B2 Balance Tap 2', shortLabel: '8V4', type: 'analog' },
    { id: 'v126', name: '12.6V / B+ Main Pack +', shortLabel: '12V6', type: 'power', maxV: 13.5, optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'p_pos', name: 'P+ Protected Pack + Out/Charge', shortLabel: 'P+', type: 'power', maxV: 13.5 },
    { id: 'p_neg', name: 'P- Protected Pack - Out/Charge', shortLabel: 'P-', type: 'ground' },
  ] as SimplePinSpec[],
  136,
  20,
  20
);

export const bms3sPart: PartDefinition = {
  id: 'bms-3s',
  name: '3S 12.6V 20A Li-Ion BMS Board',
  category: 'power',
  subcategory: 'Chargers & BMS',
  modelQuality: 'full',
  datasheetUrl: 'https://zbotic.in/product/3s-12-6v-20a-bms-protection-board/',
  description: '3-cell series 11.1V/12.6V 20A Li-Ion BMS protection & cell-tap monitor board.',
  pinoutNote: 'Datasheet Ref: 3S 20A BMS (0V, 4.2V, 8.4V, 12.6V left; P+, P- right).',
  tags: ['bms', '3s', '12.6v', '18650', '20a', 'lithium', 'protection'],
  width: 136,
  height: 102,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '3S 12.6V 20A 18650 BMS Board', partNumber: 'BMS-3S-20A', valueLabel: '3S 12.6V 20A', category: 'Power', approxCostUsd: 2.2 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.v126 && pinNetMap.p_pos) {
      out.push({ kind: 'resistor', id: `bms3_p_${instance.instanceId}`, nodeA: pinNetMap.v126, nodeB: pinNetMap.p_pos, resistance: 0.015, pinAId: 'v126', pinBId: 'p_pos' });
    }
    if (pinNetMap.v0 && pinNetMap.p_neg) {
      out.push({ kind: 'resistor', id: `bms3_n_${instance.instanceId}`, nodeA: pinNetMap.v0, nodeB: pinNetMap.p_neg, resistance: 0.025, pinAId: 'v0', pinBId: 'p_neg' });
    }
    if (pinNetMap.v126 && pinNetMap.v0) {
      out.push({ kind: 'resistor', id: `bms3_q_${instance.instanceId}`, nodeA: pinNetMap.v126, nodeB: pinNetMap.v0, resistance: 45000, pinAId: 'v126', pinBId: 'v0' });
    }
    return out;
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `Pack ${((runtime.pinVoltages.v126 ?? 0) - (runtime.pinVoltages.v0 ?? 0)).toFixed(2)}V` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={136} height={102} title="3S 20A BMS" subtitle="12.6V Balance" pcbColor="#15803d" chipLabel="S8254A" isRunning={isRunning} />
  ),
};

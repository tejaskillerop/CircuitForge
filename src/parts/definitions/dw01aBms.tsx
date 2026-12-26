import { MnaElement, PartDefinition } from '../types';
import { buildDualRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildDualRowPins(
  [
    { id: 'b_pos', name: 'B+ Raw Cell Positive (2.4V–4.25V)', shortLabel: 'B+', type: 'power', maxV: 4.5, optional: false },
    { id: 'b_neg', name: 'B- Raw Cell Negative', shortLabel: 'B-', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'p_pos', name: 'P+ Protected Pack Positive', shortLabel: 'P+', type: 'power', maxV: 4.5 },
    { id: 'p_neg', name: 'P- Protected Pack Negative (FET Switched)', shortLabel: 'P-', type: 'ground' },
  ] as SimplePinSpec[],
  122,
  28,
  26
);

export const dw01aBmsPart: PartDefinition = {
  id: 'dw01a-bms',
  name: 'DW01A + FS8205A 1S Li-Ion Protection BMS',
  category: 'power',
  subcategory: 'Chargers & BMS',
  modelQuality: 'full',
  datasheetUrl: 'https://datasheetspdf.com/pdf/790452/FortuneSemiconductor/DW01/1',
  description: 'Single-cell 3.7V lithium protection circuit guarding against overcharge (>4.3V), over-discharge (<2.4V) & short circuit.',
  pinoutNote: 'Datasheet Ref: DW01A + 8205A 4-pad layout (B+, B- cell side; P+, P- load/charger side). Never bridge B- to P-!',
  tags: ['dw01a', 'bms', 'protection', '1s', '18650', 'fs8205a', 'lipo'],
  width: 122,
  height: 82,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: '1S 3.7V 3A Li-Ion BMS (DW01A+8205A)', partNumber: 'BMS-1S-DW01', valueLabel: '1S 2.4–4.25V 3A', category: 'Power', approxCostUsd: 0.45 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    const out: MnaElement[] = [];
    if (pinNetMap.b_pos && pinNetMap.p_pos) {
      out.push({ kind: 'resistor', id: `dw01_p_${instance.instanceId}`, nodeA: pinNetMap.b_pos, nodeB: pinNetMap.p_pos, resistance: 0.02, pinAId: 'b_pos', pinBId: 'p_pos' });
    }
    if (pinNetMap.b_neg && pinNetMap.p_neg) {
      out.push({ kind: 'resistor', id: `dw01_n_${instance.instanceId}`, nodeA: pinNetMap.b_neg, nodeB: pinNetMap.p_neg, resistance: 0.06, pinAId: 'b_neg', pinBId: 'p_neg' });
    }
    if (pinNetMap.b_pos && pinNetMap.b_neg) {
      out.push({ kind: 'resistor', id: `dw01_q_${instance.instanceId}`, nodeA: pinNetMap.b_pos, nodeB: pinNetMap.b_neg, resistance: 120000, pinAId: 'b_pos', pinBId: 'b_neg' });
    }
    return out;
  },
  checkerRules: [
    ({ instance, runtime }) => {
      const vCell = (runtime.pinVoltages.b_pos ?? 0) - (runtime.pinVoltages.b_neg ?? 0);
      if (vCell > 4.4) {
        return [{
          id: `dw01_ov_${instance.instanceId}`,
          severity: 'warning',
          title: `DW01A Overcharge Cutoff (${vCell.toFixed(2)}V)`,
          message: `Cell voltage ${vCell.toFixed(2)}V exceeds 4.30V DW01A threshold — FETs open charge path.`,
          fixHint: 'Charge through a regulated 4.2V CC/CV charger like TP4056.',
          partInstanceIds: [instance.instanceId],
          pinRefs: [{ partInstanceId: instance.instanceId, pinId: 'b_pos' }],
          wireIds: [],
        }];
      }
      return [];
    },
  ],
  getLiveReading: (runtime) => ({ label: `Cell ${((runtime.pinVoltages.b_pos ?? 0) - (runtime.pinVoltages.b_neg ?? 0)).toFixed(2)}V` }),
  renderSvg: ({ isRunning }) => (
    <IllustratedModuleBody width={122} height={82} title="DW01A BMS" subtitle="1S Protect" pcbColor="#166534" chipLabel="8205A" isRunning={isRunning} />
  ),
};

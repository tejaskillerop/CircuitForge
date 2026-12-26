import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 't1', name: 'Terminal 1', shortLabel: 'T1', type: 'passive' },
    { id: 't2', name: 'Terminal 2', shortLabel: 'T2', type: 'passive' },
    { id: 't3', name: 'Terminal 3', shortLabel: 'T3', type: 'passive' },
    { id: 't4', name: 'Terminal 4', shortLabel: 'T4', type: 'passive' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 78, startOffset: 20, pitch: 22 }
);

export const screwTerminal4pPart: PartDefinition = {
  id: 'screw-terminal-4p',
  name: 'KF301 4-Pin PCB Screw Terminal Block',
  category: 'passive',
  subcategory: 'Lab & Prototyping',
  modelQuality: 'full',
  datasheetUrl: 'https://datasheet.lcsc.com/lcsc/1912111437_Ningbo-Kangnex-Elec-KF301-2P_C8465.pdf',
  description: '5.08mm pitch 4-way green screw terminal block for stepper motor cables, I2C trunks & power buses.',
  pinoutNote: 'Datasheet Ref: KF301-4P 5.08mm 4-Position Screw Terminal.',
  tags: ['terminal', 'screw-terminal', '4-pin', 'connector', 'kf301', 'bus'],
  width: 108,
  height: 78,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'KF301-4P 5.08mm Screw Terminal Block', partNumber: 'KF301-4P', valueLabel: '4-Pos 300V 10A', category: 'Connectors', approxCostUsd: 0.55 }),
  getElectricalElements: () => [],
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `T1 ${(runtime.pinVoltages.t1 ?? 0).toFixed(1)}V • T4 ${(runtime.pinVoltages.t4 ?? 0).toFixed(1)}V` }),
  renderSvg: () => <IllustratedModuleBody width={108} height={78} title="TERM 4P" subtitle="5.08mm ×4" pcbColor="#15803d" chipLabel="KF301-4" hasScrewTerminal />,
};

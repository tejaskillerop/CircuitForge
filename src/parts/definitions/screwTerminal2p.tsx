import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { IllustratedModuleBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 't1', name: 'Terminal 1 (5.08mm Screw Clamp)', shortLabel: 'T1', type: 'passive' },
    { id: 't2', name: 'Terminal 2 (5.08mm Screw Clamp)', shortLabel: 'T2', type: 'passive' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 76, startOffset: 28, pitch: 30 }
);

export const screwTerminal2pPart: PartDefinition<{ bridged: boolean }> = {
  id: 'screw-terminal-2p',
  name: 'KF301 2-Pin PCB Screw Terminal Block',
  category: 'passive',
  subcategory: 'Lab & Prototyping',
  modelQuality: 'full',
  datasheetUrl: 'https://datasheet.lcsc.com/lcsc/1912111437_Ningbo-Kangnex-Elec-KF301-2P_C8465.pdf',
  description: '5.08mm pitch blue 2-way clamp screw terminal block (up to 10A) for clean external wire harnesses & BOM.',
  pinoutNote: 'Datasheet Ref: KF301-2P 5.08mm Screw Terminal (T1, T2).',
  tags: ['terminal', 'screw-terminal', 'kf301', 'connector', 'header', '2-pin'],
  width: 86,
  height: 76,
  defaultProps: { bridged: false },
  propertySchema: [{ key: 'bridged', label: 'Internal Jumper Bridge Closed', type: 'boolean' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'KF301-2P 5.08mm Screw Terminal Block', partNumber: 'KF301-2P', valueLabel: '300V 10A 5.08mm', category: 'Connectors', approxCostUsd: 0.35 }),
  getElectricalElements: ({ instance, pinNetMap }) => {
    if (!instance.props.bridged || !pinNetMap.t1 || !pinNetMap.t2) return [];
    return [{ kind: 'resistor', id: `st2p_${instance.instanceId}`, nodeA: pinNetMap.t1, nodeB: pinNetMap.t2, resistance: 0.01, pinAId: 't1', pinBId: 't2' }];
  },
  checkerRules: [],
  getLiveReading: (runtime) => ({ label: `ΔV ${Math.abs((runtime.pinVoltages.t1 ?? 0) - (runtime.pinVoltages.t2 ?? 0)).toFixed(2)}V` }),
  renderSvg: ({ instance }) => (
    <IllustratedModuleBody width={86} height={76} title="TERM 2P" subtitle={instance.props.bridged ? 'BRIDGED' : '5.08mm'} pcbColor="#1d4ed8" chipLabel="KF301" hasScrewTerminal />
  ),
};
